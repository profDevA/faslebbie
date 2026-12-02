import "server-only";

import { get } from "node:https";

import type { VideoSize, VideoSizes } from "./types";

/**
 * Width × height of the case-study videos, read on the server from the start
 * of each file (WebM / MP4 headers), so the page reserves every video's box
 * before the browser loads it — QA X1, Nov 25: motion bands grew while the
 * visitor scrolled (Coral KPE 877 → 1760) because `CsOverviewVideo` loads
 * nothing until it is in view (`preload="none"`) and an empty <video> is
 * 150 px tall. Sanity keeps no dimensions for file assets, so the file's own
 * metadata is the source; swapping a video in Studio needs nothing else.
 *
 * Sanity file URLs carry the file's sha1, so a URL never changes: a size is
 * cached in memory for the life of the server. A probe that fails or is slow
 * leaves that video unreserved (the old behaviour) until a later visit.
 *
 * The same bytes say whether the file has a sound track (Fas, Dec 1: "whenever
 * we upload video, the user should have the option" to unmute): an MP4 `trak`
 * whose `mdia/hdlr` is `soun`, a WebM TrackEntry of type 2 (audio). Then the
 * size carries a third value, `true`, and `CsOverviewVideo` shows its sound
 * button. A header that doesn't say counts as no sound (no button). In a long
 * MP4 the video `trak` (its frame tables) can fill the first 16 KB, so the
 * audio `trak` behind it is read with one more 2 KB request at the offset the
 * box sizes give (Memory Tubes Overview: byte 111,745 of a 259 KB moov).
 */

const SANITY_VIDEO_URL =
  /^https:\/\/cdn\.sanity\.io\/files\/[^?#]+\.(?:webm|mp4|m4v|mov)(?:\?.*)?$/i;
/** WebM keeps its Tracks in the first few KB, a "fast start" MP4 its moov
 *  (all 97 case-study videos on Nov 25 were read from their first 8 KB). */
const HEAD_BYTES = 16 * 1024;
/** Generous: a probe runs on after the page is sent, so a slow one costs nothing. */
const PROBE_TIMEOUT_MS = 15000;
/** The page waits at most this long; slower probes finish for the next visit. */
const PAGE_BUDGET_MS = 1500;
/** MP4 boxes past the head looked at for an audio track: up to this many
 *  reads of this many bytes each (a `trak`'s `hdlr` sits in its first ~300). */
const MP4_MORE_BOXES = 4;
const MP4_BOX_PEEK_BYTES = 2048;

const sizes = new Map<string, Promise<VideoSize | null>>();

/** Every Sanity video URL in `value` (a study's sections) → its size. */
export async function getVideoSizes(value: unknown): Promise<VideoSizes> {
  const urls = new Set<string>();
  collectVideoUrls(value, urls);
  if (!urls.size) return {};
  const out: VideoSizes = {};
  const jobs = [...urls].map((url) =>
    probe(url).then((size) => {
      if (size) out[url] = size;
    }),
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.all(jobs),
    new Promise((resolve) => {
      timer = setTimeout(resolve, PAGE_BUDGET_MS);
    }),
  ]);
  clearTimeout(timer);
  return { ...out };
}

function collectVideoUrls(value: unknown, urls: Set<string>) {
  if (typeof value === "string") {
    if (SANITY_VIDEO_URL.test(value)) urls.add(value);
  } else if (Array.isArray(value)) {
    for (const v of value) collectVideoUrls(v, urls);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collectVideoUrls(v, urls);
  }
}

function probe(url: string): Promise<VideoSize | null> {
  let job = sizes.get(url);
  if (!job) {
    job = readSize(url).catch(() => {
      sizes.delete(url); // network trouble: try again on a later visit
      return null;
    });
    sizes.set(url, job);
  }
  return job;
}

async function readSize(url: string): Promise<VideoSize | null> {
  const b = await readBytes(url, 0, HEAD_BYTES);
  const webm = b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
  const info = webm ? webmInfo(b) : mp4Info(b);
  const { size } = info;
  if (!size || size[0] <= 0 || size[1] <= 0) return null;
  let sound = info.sound;
  if (!sound && info.moovNext && info.moovEnd) {
    sound = await mp4SoundPastHead(url, info.moovNext, info.moovEnd).catch(() => {
      sizes.delete(url); // network trouble: the size stands; sound is read again next visit
      return false;
    });
  }
  return sound ? [size[0], size[1], true] : size;
}

/** Picture size of the first video track, and whether any track is audio.
 *  MP4 only: `moovNext` = where the first `moov` child past the bytes read
 *  starts, `moovEnd` = where the `moov` ends (file offsets). */
type HeadInfo = {
  size: VideoSize | null;
  sound: boolean;
  moovNext?: number;
  moovEnd?: number;
};

/** The `moov` children from `from` to `moovEnd`, each read on its own (its
 *  first MP4_BOX_PEEK_BYTES): true at the first `trak` whose handler is `soun`. */
async function mp4SoundPastHead(url: string, from: number, moovEnd: number) {
  let at = from;
  for (let n = 0; n < MP4_MORE_BOXES && at + 8 <= moovEnd; n++) {
    const b = await readBytes(url, at, MP4_BOX_PEEK_BYTES);
    if (b.length < 8) return false;
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let size = dv.getUint32(0);
    let header = 8;
    if (size === 1) {
      if (b.length < 16) return false;
      size = dv.getUint32(8) * 2 ** 32 + dv.getUint32(12);
      header = 16;
    } else if (size === 0) size = moovEnd - at;
    if (size < header) return false;
    const type = String.fromCharCode(b[4], b[5], b[6], b[7]);
    if (type === "trak" && mp4Info(b).sound) return true;
    at += size;
  }
  return false;
}

/** `length` bytes of the file from `start`. Plain `node:https`, not Next's
 *  `fetch`: through `fetch`, a probe still running when the page had rendered
 *  never reached the cache (Galderma's two KPE files stayed unsized on every
 *  visit in dev, Nov 25), and Next doesn't keep 206 responses in its fetch
 *  cache anyway. */
function readBytes(url: string, start: number, length: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let n = 0;
    const done = () =>
      resolve(new Uint8Array(Buffer.concat(chunks)).subarray(0, length));
    const req = get(
      url,
      { headers: { Range: `bytes=${start}-${start + length - 1}` }, timeout: PROBE_TIMEOUT_MS },
      (res) => {
        // 200 = the server ignored Range and sends the file from byte 0: fine
        // for the head, wrong bytes for any other offset.
        if (res.statusCode !== 206 && !(res.statusCode === 200 && start === 0)) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        res.on("data", (chunk: Buffer) => {
          chunks.push(chunk);
          n += chunk.length;
          // A server that ignores Range sends the whole file: stop at the head.
          if (n >= length) {
            done();
            req.destroy();
          }
        });
        res.on("end", done);
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}

// ── WebM / Matroska (EBML) ───────────────────────────────────────────────────

/** EBML variable-length integer at `i`. IDs keep their length marker. */
function readVint(b: Uint8Array, i: number, keepMarker: boolean) {
  const first = b[i];
  if (first === undefined || first === 0) return null;
  let len = 1;
  while (len <= 8 && !(first & (0x80 >> (len - 1)))) len++;
  if (len > 8 || i + len > b.length) return null;
  let value = keepMarker ? first : first & (0xff >> len);
  let allOnes = value === 0xff >> len;
  for (let k = 1; k < len; k++) {
    value = value * 256 + b[i + k];
    if (b[i + k] !== 0xff) allOnes = false;
  }
  return { value, len, unknownSize: !keepMarker && allOnes };
}

function readUint(b: Uint8Array, i: number, n: number) {
  let v = 0;
  for (let k = 0; k < n && i + k < b.length; k++) v = v * 256 + b[i + k];
  return v;
}

const EBML_SEGMENT = 0x18538067;
const EBML_TRACKS = 0x1654ae6b;
const EBML_TRACK_ENTRY = 0xae;
const EBML_VIDEO = 0xe0;
const EBML_CLUSTER = 0x1f43b675;
const EBML_PIXEL_W = 0xb0;
const EBML_PIXEL_H = 0xba;
const EBML_DISPLAY_W = 0x54b0;
const EBML_DISPLAY_H = 0x54ba;
const EBML_TRACK_TYPE = 0x83;
const EBML_CODEC_ID = 0x86;
/** TrackType 2 = audio (Matroska spec). */
const EBML_TRACK_AUDIO = 2;
const EBML_DESCEND = new Set([EBML_SEGMENT, EBML_TRACKS, EBML_TRACK_ENTRY, EBML_VIDEO]);

function webmInfo(b: Uint8Array): HeadInfo {
  let size: VideoSize | null = null;
  let sound = false;
  let px = { w: 0, h: 0, dw: 0, dh: 0 };
  /** false = stop: the frames have started or an element can't be skipped. */
  const walk = (start: number, end: number, parent: number): boolean => {
    let i = start;
    while (i < end && i < b.length) {
      const id = readVint(b, i, true);
      const len = id && readVint(b, i + id.len, false);
      if (!id || !len) return false;
      const body = i + id.len + len.len;
      // Clusters (the frames) come after Tracks: nothing more to find.
      if (id.value === EBML_CLUSTER) return false;
      if (EBML_DESCEND.has(id.value)) {
        const bodyEnd = len.unknownSize ? end : Math.min(end, body + len.value);
        if (id.value === EBML_VIDEO) px = { w: 0, h: 0, dw: 0, dh: 0 };
        const more = walk(body, bodyEnd, id.value);
        // The first video track sets the size; the browser draws the display
        // size when the file sets one.
        if (id.value === EBML_VIDEO && !size && px.w && px.h) {
          size = px.dw && px.dh ? [px.dw, px.dh] : [px.w, px.h];
        }
        if (!more) return false;
      } else if (id.value === EBML_PIXEL_W) px.w = readUint(b, body, len.value);
      else if (id.value === EBML_PIXEL_H) px.h = readUint(b, body, len.value);
      else if (id.value === EBML_DISPLAY_W) px.dw = readUint(b, body, len.value);
      else if (id.value === EBML_DISPLAY_H) px.dh = readUint(b, body, len.value);
      else if (parent === EBML_TRACK_ENTRY) {
        if (id.value === EBML_TRACK_TYPE && readUint(b, body, len.value) === EBML_TRACK_AUDIO) {
          sound = true;
        } else if (id.value === EBML_CODEC_ID && b[body] === 0x41 && b[body + 1] === 0x5f) {
          sound = true; // CodecID "A_…" (A_OPUS, A_VORBIS, A_AAC)
        }
      }
      if (len.unknownSize) return false;
      i = body + len.value;
    }
    return true;
  };
  walk(0, b.length, 0);
  return { size, sound };
}

// ── MP4 / QuickTime ──────────────────────────────────────────────────────────

/** First track header (`moov` → `trak` → `tkhd`) with a picture size; sound
 *  when a track's media handler (`trak` → `mdia` → `hdlr`) is `soun`. */
function mp4Info(b: Uint8Array): HeadInfo {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let found: VideoSize | null = null;
  let sound = false;
  let moovEnd = 0;
  let moovNext = 0;
  const walk = (start: number, end: number, parent = "") => {
    let i = start;
    while (i + 8 <= end) {
      let size = dv.getUint32(i);
      const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
      let header = 8;
      if (size === 1) {
        if (i + 16 > end) return;
        size = dv.getUint32(i + 8) * 2 ** 32 + dv.getUint32(i + 12);
        header = 16;
      } else if (size === 0) size = end - i;
      if (size < header) return;
      if (type === "moov" && !moovEnd) moovEnd = i + size;
      if (type === "moov" || type === "trak" || type === "mdia") {
        walk(i + header, Math.min(end, i + size), type);
      } else if (type === "hdlr") {
        // version + flags 4, pre_defined 4 (QuickTime: component type), then
        // the handler type: "vide", "soun", "tmcd"…
        const h = i + header + 8;
        if (h + 4 <= end && String.fromCharCode(b[h], b[h + 1], b[h + 2], b[h + 3]) === "soun") {
          sound = true;
        }
      } else if (!found && type === "tkhd") {
        // version + flags 4, times + track id (v0 20 / v1 32), reserved 8,
        // layer / group / volume / reserved 8, matrix 36, width + height (16.16).
        const v = b[i + header];
        const matrix = i + header + 4 + (v === 1 ? 32 : 20) + 16;
        const wh = matrix + 36;
        if (wh + 8 <= b.length) {
          const w = Math.round(dv.getUint32(wh) / 65536);
          const h = Math.round(dv.getUint32(wh + 4) / 65536);
          // A 90° / 270° rotation matrix (a = 0) swaps the drawn sides.
          const rotated = dv.getInt32(matrix) === 0 && dv.getInt32(matrix + 4) !== 0;
          if (w > 0 && h > 0) found = rotated ? [h, w] : [w, h];
        }
      } else if (type === "mdat") {
        return; // "moov at the end" file: its header isn't in the first bytes
      }
      i += size;
    }
    // The moov goes on past the bytes read: its next child starts at `i`.
    if (parent === "moov" && !moovNext && i + 8 <= moovEnd) moovNext = i;
  };
  walk(0, b.length);
  return { size: found, sound, moovNext, moovEnd };
}

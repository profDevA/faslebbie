/** Topics for the .blogs + .publications filter (Fas's Dec 6 QA, N9: "it will
 *  filter from design, extractives and research"). Studio offers exactly
 *  these on each blog post and publication row; the filter shows them in
 *  this order. */
export const BLOG_CATEGORIES = ["Design", "Extractives", "Research"] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

/** Stored values → known topics only, in the filter's order. */
export function blogCategoriesFrom(values: readonly unknown[] | null | undefined): BlogCategory[] {
  const set = new Set(values ?? []);
  return BLOG_CATEGORIES.filter((c) => set.has(c));
}

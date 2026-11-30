import { useEffect, useState } from "react";
import { useClient, type Tool } from "sanity";
// @sanity/icons v5: each icon from its own subpath (the root entry no longer exports them).
import { BarChartIcon } from "@sanity/icons/BarChart";
import { LaunchIcon } from "@sanity/icons/Launch";
import { Box, Button, Card, Flex, Spinner, Text } from "@sanity/ui";

import { apiVersion } from "../../src/sanity/env";

/**
 * Studio "Analytics" tab: Fas asked on the Nov 29 call to see visitor
 * analytics "connected with Sanity". The GA4 property was set up Nov 30
 * ("Fas Lebbie › faslebbie.com"). The report itself is a Data Studio /
 * Looker Studio embed whose URL is pasted in Site Settings → Analytics, so
 * swapping the report needs no code change.
 */
const GA4 = { accountId: "417583700", propertyId: "566132202" } as const;

const GA_BASE = `https://analytics.google.com/analytics/web/#/a${GA4.accountId}p${GA4.propertyId}`;
const GA_HOME_URL = `${GA_BASE}/reports/intelligenthome`;
const GA_REALTIME_URL = `${GA_BASE}/realtime/overview`;

/** The same report outside the embed: `/embed/` dropped on either host. */
function openReportUrl(embedUrl: string): string {
  return embedUrl.replace(
    /^(https:\/\/(?:datastudio|lookerstudio)\.google\.com)\/embed\//,
    "$1/",
  );
}

function reportAppName(embedUrl: string): string {
  return embedUrl.startsWith("https://datastudio.") ? "Data Studio" : "Looker Studio";
}

function LinkButton({ href, text }: { href: string; text: string }) {
  return (
    <Button
      as="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      mode="ghost"
      fontSize={1}
      padding={2}
      iconRight={LaunchIcon}
      text={text}
    />
  );
}

function AnalyticsTool() {
  const client = useClient({ apiVersion });
  const [reportUrl, setReportUrl] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    client
      .fetch<string | null>(
        `*[_id == "siteSettings"][0].analyticsReportUrl`,
        {},
        { perspective: "published" },
      )
      .then((v) => {
        if (live) setReportUrl(v?.trim() || null);
      })
      .catch(() => {
        if (live) setReportUrl(null);
      });
    return () => {
      live = false;
    };
  }, [client]);

  return (
    <Flex direction="column" height="fill">
      <Card borderBottom paddingX={4} paddingY={3}>
        <Flex align="center" gap={3} wrap="wrap">
          <Box flex={1}>
            <Text size={1} muted>
              Data from Google Analytics (faslebbie.com). You must be signed into a Google
              account with access to the report.
            </Text>
          </Box>
          <Flex gap={2} wrap="wrap">
            <LinkButton href={GA_HOME_URL} text="Open Google Analytics" />
            <LinkButton href={GA_REALTIME_URL} text="Realtime" />
            {reportUrl ? (
              <LinkButton
                href={openReportUrl(reportUrl)}
                text={`Open report in ${reportAppName(reportUrl)}`}
              />
            ) : null}
          </Flex>
        </Flex>
      </Card>

      <Box flex={1} style={{ minHeight: 0 }}>
        {reportUrl === undefined ? (
          <Flex align="center" justify="center" height="fill">
            <Spinner muted />
          </Flex>
        ) : reportUrl ? (
          <iframe
            title="Analytics report"
            src={reportUrl}
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            style={{ display: "block", width: "100%", height: "100%", border: 0 }}
          />
        ) : (
          <Card padding={5}>
            <Text size={2} muted>
              No report connected yet. Paste the Data Studio / Looker Studio embed URL in Site
              Settings → Analytics report. Until then, use the Google Analytics links above.
            </Text>
          </Card>
        )}
      </Box>
    </Flex>
  );
}

export const analyticsTool: Tool = {
  name: "analytics",
  title: "Analytics",
  icon: BarChartIcon,
  component: AnalyticsTool,
};

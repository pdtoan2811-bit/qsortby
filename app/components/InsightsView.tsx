import { useState } from "react";
import {
  Page,
  Card,
  Tabs,
  BlockStack,
  InlineStack,
  InlineGrid,
  Text,
  Badge,
  Box,
  Icon,
  ProgressBar,
  DataTable,
  Tooltip,
} from "@shopify/polaris";
import { MagicIcon } from "@shopify/polaris-icons";

import {
  EMOTIONS,
  EMOTION_SUMMARY,
  HEATMAP,
  HEATMAP_DAYS,
  HEATMAP_HOURS,
  JOURNEY_STAGES,
  JOURNEY_PATHS,
  type EmotionTone,
} from "../mock/data";

export default function InsightsView({ basePath = "/app" }: { basePath?: string }) {
  const [tab, setTab] = useState(0);

  const tabs = [
    { id: "emotions", content: "Customer Emotions" },
    { id: "heatmap", content: "Customer Heatmap" },
    { id: "journey", content: "Customer Journey" },
  ];

  return (
    <Page title="Insights" fullWidth>
      <Card padding="0">
        <Tabs tabs={tabs} selected={tab} onSelect={setTab} />
        <Box padding="400">
          {tab === 0 && <EmotionsTab />}
          {tab === 1 && <HeatmapTab />}
          {tab === 2 && <JourneyTab />}
        </Box>
      </Card>
    </Page>
  );
}

function emotionBadgeTone(tone: EmotionTone): "success" | "warning" | undefined {
  if (tone === "positive") return "success";
  if (tone === "negative") return "warning";
  return undefined;
}

function progressTone(tone: EmotionTone): "primary" | "success" | "critical" | "highlight" {
  if (tone === "positive") return "success";
  if (tone === "negative") return "critical";
  return "primary";
}

/* ---------- Customer Emotions ---------- */

function EmotionsTab() {
  const maxShare = Math.max(...EMOTIONS.map((e) => e.share));

  return (
    <BlockStack gap="500">
      {/* AI summary card */}
      <Card>
        <BlockStack gap="300">
          <InlineStack gap="200" blockAlign="center">
            <Icon source={MagicIcon} tone="magic" />
            <Text as="h2" variant="headingMd">
              AI summary
            </Text>
            <Badge tone="magic">Emotional AI</Badge>
          </InlineStack>
          <Text as="p" variant="bodyMd">
            {EMOTION_SUMMARY.headline}
          </Text>
          <InlineGrid columns={{ xs: 2, sm: 4 }} gap="400">
            <SummaryStat label="Sessions classified" value={EMOTION_SUMMARY.sessionsClassified} />
            <SummaryStat label="Dominant emotion" value={EMOTION_SUMMARY.dominant} />
            <SummaryStat label="Positive" value={EMOTION_SUMMARY.positiveShare} tone="success" />
            <SummaryStat label="Negative" value={EMOTION_SUMMARY.negativeShare} tone="critical" />
          </InlineGrid>
        </BlockStack>
      </Card>

      {/* 12 emotional states */}
      <Card>
        <BlockStack gap="400">
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h3" variant="headingMd">
              Emotional states
            </Text>
            <Text as="span" variant="bodySm" tone="subdued">
              Share of classified sessions · vs previous 30 days
            </Text>
          </InlineStack>
          <InlineGrid columns={{ xs: 1, sm: 2, md: 3 }} gap="400">
            {EMOTIONS.map((e) => (
              <BlockStack key={e.id} gap="150">
                <InlineStack align="space-between" blockAlign="center">
                  <InlineStack gap="200" blockAlign="center">
                    <Badge tone={emotionBadgeTone(e.tone)} size="small">
                      {e.label}
                    </Badge>
                    <Text as="span" variant="bodySm" tone="subdued">
                      {e.share}%
                    </Text>
                  </InlineStack>
                  <Text
                    as="span"
                    variant="bodySm"
                    tone={e.delta.startsWith("+") ? "success" : e.delta.startsWith("-") ? "critical" : "subdued"}
                  >
                    {e.delta}
                  </Text>
                </InlineStack>
                <ProgressBar
                  progress={Math.round((e.share / maxShare) * 100)}
                  size="small"
                  tone={progressTone(e.tone)}
                />
              </BlockStack>
            ))}
          </InlineGrid>
        </BlockStack>
      </Card>
    </BlockStack>
  );
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success" | "critical";
}) {
  return (
    <BlockStack gap="050">
      <Text as="span" variant="bodySm" tone="subdued">
        {label}
      </Text>
      <Text as="p" variant="headingLg" tone={tone}>
        {value}
      </Text>
    </BlockStack>
  );
}

/* ---------- Customer Heatmap ---------- */

function HeatmapTab() {
  return (
    <BlockStack gap="400">
      <BlockStack gap="100">
        <Text as="h3" variant="headingMd">
          Activity heatmap
        </Text>
        <Text as="p" variant="bodySm" tone="subdued">
          When shoppers are active on your storefront, by weekday and time of day. Darker cells mean
          more sessions — use it to time scheduled sorts and campaigns.
        </Text>
      </BlockStack>

      <Card>
        <BlockStack gap="300">
          {/* Column labels */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `48px repeat(${HEATMAP_HOURS.length}, 1fr)`,
              gap: "4px",
              alignItems: "center",
            }}
          >
            <span />
            {HEATMAP_HOURS.map((h) => (
              <Text key={h} as="span" variant="bodySm" tone="subdued" alignment="center">
                {h}
              </Text>
            ))}
            {/* Rows */}
            {HEATMAP.map((row, r) => (
              <HeatmapRow key={HEATMAP_DAYS[r]} day={HEATMAP_DAYS[r]} row={row} />
            ))}
          </div>

          {/* Legend */}
          <InlineStack gap="200" blockAlign="center">
            <Text as="span" variant="bodySm" tone="subdued">
              Less
            </Text>
            {[15, 35, 55, 75, 95].map((v) => (
              <div
                key={v}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 4,
                  background: "var(--p-color-bg-fill-brand)",
                  opacity: 0.15 + (v / 100) * 0.85,
                }}
              />
            ))}
            <Text as="span" variant="bodySm" tone="subdued">
              More
            </Text>
          </InlineStack>
        </BlockStack>
      </Card>
    </BlockStack>
  );
}

function HeatmapRow({ day, row }: { day: string; row: number[] }) {
  return (
    <>
      <Text as="span" variant="bodySm" tone="subdued">
        {day}
      </Text>
      {row.map((v, i) => (
        <Tooltip key={i} content={`${day} ${HEATMAP_HOURS[i]} · ${v}% of peak`}>
          <div
            style={{
              height: 28,
              borderRadius: 4,
              background: "var(--p-color-bg-fill-brand)",
              opacity: 0.12 + (v / 100) * 0.88,
            }}
          />
        </Tooltip>
      ))}
    </>
  );
}

/* ---------- Customer Journey ---------- */

function journeyBadgeTone(tone: EmotionTone): "success" | "warning" | undefined {
  if (tone === "positive") return "success";
  if (tone === "negative") return "warning";
  return undefined;
}

function JourneyTab() {
  const top = JOURNEY_STAGES[0].sessions;
  const pathRows = JOURNEY_PATHS.map((p) => [p.path, p.sessions, p.share]);

  return (
    <BlockStack gap="500">
      <BlockStack gap="100">
        <Text as="h3" variant="headingMd">
          Conversion journey
        </Text>
        <Text as="p" variant="bodySm" tone="subdued">
          How sessions flow from landing to purchase, and the dominant emotion at each step.
        </Text>
      </BlockStack>

      {/* Funnel */}
      <Card>
        <BlockStack gap="400">
          {JOURNEY_STAGES.map((s, i) => {
            const pct = Math.round((s.sessions / top) * 100);
            const prev = i === 0 ? null : JOURNEY_STAGES[i - 1].sessions;
            const dropoff = prev ? Math.round(((prev - s.sessions) / prev) * 100) : 0;
            return (
              <BlockStack key={s.id} gap="150">
                <InlineStack align="space-between" blockAlign="center">
                  <InlineStack gap="200" blockAlign="center">
                    <Text as="span" variant="bodyMd" fontWeight="medium">
                      {s.label}
                    </Text>
                    <Badge tone={journeyBadgeTone(s.emotionTone)} size="small">
                      {s.emotion}
                    </Badge>
                  </InlineStack>
                  <InlineStack gap="300" blockAlign="center">
                    <Text as="span" variant="bodyMd" numeric>
                      {s.sessions.toLocaleString()}
                    </Text>
                    {i > 0 && (
                      <Box minWidth="64px">
                        <Text as="span" variant="bodySm" tone="critical" alignment="end">
                          −{dropoff}%
                        </Text>
                      </Box>
                    )}
                  </InlineStack>
                </InlineStack>
                <ProgressBar progress={pct} size="small" tone="primary" />
              </BlockStack>
            );
          })}
        </BlockStack>
      </Card>

      {/* Top paths */}
      <Card padding="0">
        <Box padding="400" paddingBlockEnd="200">
          <Text as="h3" variant="headingMd">
            Most common paths
          </Text>
        </Box>
        <DataTable
          columnContentTypes={["text", "numeric", "numeric"]}
          headings={["Path", "Sessions", "Share"]}
          rows={pathRows}
        />
      </Card>
    </BlockStack>
  );
}

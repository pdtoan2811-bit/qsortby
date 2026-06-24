import { useMemo, useState } from "react";
import {
  Page,
  Card,
  Tabs,
  BlockStack,
  InlineStack,
  InlineGrid,
  Text,
  Badge,
  Link,
  DataTable,
  Box,
} from "@shopify/polaris";

import {
  EVENTS,
  EVENT_LABELS,
  METRICS,
  COLLECTIONS,
  COLLECTION_TRENDS,
  signalLabel,
  type CollectionRow,
} from "../mock/data";
import CustomerEventsTab from "./CustomerEventsTab";
import Sparkline from "./Sparkline";
import DateRangePicker, { type DateRange } from "./DateRangePicker";

export default function AnalyticsView({ basePath = "/app" }: { basePath?: string }) {
  const [tab, setTab] = useState(0);

  const tabs = [
    { id: "overview", content: "Overview" },
    { id: "customer-events", content: "Customer events" },
    { id: "event-log", content: "Event log" },
  ];

  return (
    <Page title="Analytics" fullWidth>
      <Card padding="0">
        <Tabs tabs={tabs} selected={tab} onSelect={setTab} />
        <Box padding="400">
          {tab === 0 && <OverviewTab basePath={basePath} />}
          {tab === 1 && <CustomerEventsTab />}
          {tab === 2 && <EventLogTab />}
        </Box>
      </Card>
    </Page>
  );
}

/* ---------- Overview ---------- */

function upliftTone(uplift: string): "success" | "critical" | undefined {
  if (uplift.startsWith("+") && !uplift.startsWith("+0.0")) return "success";
  if (uplift.startsWith("-")) return "critical";
  return undefined;
}

/** Numeric value for a collection at a given sortable column index. */
function sortValue(c: CollectionRow, index: number): number | string {
  const t = COLLECTION_TRENDS[c.id];
  switch (index) {
    case 0:
      return c.title.toLowerCase();
    case 1:
      return c.activeRule ? signalLabel(c.activeRule).toLowerCase() : "";
    case 2:
      return parseFloat(c.ctr); // "5.2%"
    case 4:
      return parseFloat(c.views30d) * 1000; // "18.4k"
    case 5:
      return parseFloat(t.revenue.replace("$", "")) * 1000; // "$18.2k"
    case 6:
      return parseFloat(t.uplift); // "+1.6pt" / "-0.4pt" / "0.0pt"
    default:
      return 0;
  }
}

function OverviewTab({ basePath }: { basePath: string }) {
  const [range, setRange] = useState<DateRange>({ label: "Last 30 days", preset: "30d" });
  const [sortIndex, setSortIndex] = useState(6);
  const [sortDir, setSortDir] = useState<"ascending" | "descending">("descending");

  const sorted = useMemo(() => {
    const dir = sortDir === "ascending" ? 1 : -1;
    return [...COLLECTIONS].sort((a, b) => {
      const av = sortValue(a, sortIndex);
      const bv = sortValue(b, sortIndex);
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }, [sortIndex, sortDir]);

  const rows = sorted.map((c) => {
    const t = COLLECTION_TRENDS[c.id];
    const tone = upliftTone(t.uplift);
    return [
      <Link key={c.id} url={`${basePath}/collections/${c.id}`} removeUnderline>
        {c.title}
      </Link>,
      c.activeRule ? signalLabel(c.activeRule) : "—",
      c.ctr,
      <Box key={`${c.id}-spark`} minWidth="96px">
        <Sparkline data={t.ctrTrend} />
      </Box>,
      c.views30d,
      t.revenue,
      <Badge key={`${c.id}-up`} tone={tone}>
        {t.uplift}
      </Badge>,
    ];
  });

  return (
    <BlockStack gap="500">
      <InlineStack align="space-between" blockAlign="center">
        <Text as="h2" variant="headingMd">
          Performance
        </Text>
        <DateRangePicker value={range} onChange={setRange} />
      </InlineStack>

      <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="400">
        {METRICS.map((m) => (
          <Card key={m.label}>
            <BlockStack gap="100">
              <Text as="span" variant="bodySm" tone="subdued">
                {m.label}
              </Text>
              <Text as="p" variant="headingLg">
                {m.value}
              </Text>
              <Text as="span" variant="bodySm" tone="success">
                {m.delta}
              </Text>
            </BlockStack>
          </Card>
        ))}
      </InlineGrid>

      {/* Per-collection performance with an embedded CTR trendline. Sortable. */}
      <Card padding="0">
        <Box padding="400" paddingBlockEnd="200">
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h3" variant="headingMd">
              Performance by collection
            </Text>
            <Text as="span" variant="bodySm" tone="subdued">
              {range.label} · click a column to sort
            </Text>
          </InlineStack>
        </Box>
        <DataTable
          columnContentTypes={["text", "text", "numeric", "text", "numeric", "numeric", "text"]}
          headings={[
            "Collection",
            "Signal",
            "CTR (30d)",
            "CTR trend",
            "Views (30d)",
            "Revenue",
            "Uplift",
          ]}
          rows={rows}
          sortable={[true, true, true, false, true, true, true]}
          defaultSortDirection="descending"
          initialSortColumnIndex={sortIndex}
          onSort={(index, direction) => {
            setSortIndex(index);
            setSortDir(direction === "ascending" ? "ascending" : "descending");
          }}
          hoverable
        />
      </Card>
    </BlockStack>
  );
}

/* ---------- Event log (the live feed) ---------- */

function EventLogTab() {
  const eventRows = EVENTS.map((e) => [e.time, EVENT_LABELS[e.type], e.product, e.collection]);
  return (
    <BlockStack gap="300">
      <InlineStack align="space-between" blockAlign="center">
        <Text as="h3" variant="headingMd">
          Live Shopify events
        </Text>
        <Badge tone="info">Streaming</Badge>
      </InlineStack>
      <Text as="p" variant="bodySm" tone="subdued">
        Raw storefront events as they arrive — the signals that feed your smart sorts.
      </Text>
      <DataTable
        columnContentTypes={["text", "text", "text", "text"]}
        headings={["Time", "Event", "Product", "Collection"]}
        rows={eventRows}
      />
    </BlockStack>
  );
}

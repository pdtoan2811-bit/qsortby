import { useState } from "react";
import { useNavigate } from "@remix-run/react";
import {
  Page,
  Card,
  IndexTable,
  Badge,
  Text,
  Box,
  Tabs,
  Banner,
  BlockStack,
  InlineStack,
  Icon,
  Modal,
} from "@shopify/polaris";
import { PersonIcon, MagicIcon, CollectionIcon, EditIcon } from "@shopify/polaris-icons";

import { SEGMENT_RULES } from "../mock/data";

const START_OPTIONS = [
  {
    start: "ai",
    icon: MagicIcon,
    title: "Describe it to AI",
    body: "Tell us your shoppers in plain words and let AI draft the groups. Easiest way to start.",
  },
  {
    start: "preset",
    icon: CollectionIcon,
    title: "Start from a preset",
    body: "Pick a ready-made setup (new store, returning-customer focus…) and tweak it.",
  },
  {
    start: "blank",
    icon: EditIcon,
    title: "Build from scratch",
    body: "Add shopper groups and ranking by hand. Best if you know exactly what you want.",
  },
] as const;

const TABS = [
  { id: "all", content: "All" },
  { id: "published", content: "Published" },
  { id: "draft", content: "Draft" },
];

export default function SegmentRulesView({ basePath = "/app" }: { basePath?: string }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [chooserOpen, setChooserOpen] = useState(false);

  const startNew = (start: string) => {
    setChooserOpen(false);
    navigate(`${basePath}/segment-rules/new?start=${start}`);
  };

  const filtered = SEGMENT_RULES.filter((r) => {
    if (tab === 1) return r.status === "Published";
    if (tab === 2) return r.status === "Draft";
    return true;
  });

  const anyPublished = SEGMENT_RULES.some((r) => r.status === "Published");

  const rows = filtered.map((rule, index) => (
    <IndexTable.Row
      id={rule.id}
      key={rule.id}
      position={index}
      onClick={() => navigate(`${basePath}/segment-rules/${rule.id}`)}
    >
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="semibold" as="span">
          {rule.name}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={rule.status === "Published" ? "success" : undefined}>{rule.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <InlineStack gap="100" blockAlign="center" wrap={false}>
          <Box>
            <Icon source={PersonIcon} tone="subdued" />
          </Box>
          <Text as="span" tone="subdued">
            {rule.segments.length} {rule.segments.length === 1 ? "group" : "groups"}
          </Text>
        </InlineStack>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text as="span" tone="subdued">
          {rule.updated}
        </Text>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  return (
    <Page
      title="Segment Rules"
      subtitle="Show each shopper the products most likely to convert them."
      primaryAction={{
        content: "Create segment rule",
        onAction: () => setChooserOpen(true),
      }}
    >
      <BlockStack gap="400">
        {!anyPublished && (
          <Banner tone="warning" title="No segment rule is published yet">
            <p>
              Your storefront is using built-in default ranking. Publish a segment rule below to start
              personalizing what each shopper sees.
            </p>
          </Banner>
        )}

        <Card padding="0">
          <Tabs tabs={TABS} selected={tab} onSelect={setTab} />
          <IndexTable
            resourceName={{ singular: "segment rule", plural: "segment rules" }}
            itemCount={filtered.length}
            selectable={false}
            emptyState={
              <Box padding="800">
                <BlockStack gap="200" inlineAlign="center">
                  <Text as="p" variant="headingSm">
                    No segment rules here yet
                  </Text>
                  <Text as="p" tone="subdued">
                    Create one and let AI draft the shopper groups for you.
                  </Text>
                </BlockStack>
              </Box>
            }
            headings={[
              { title: "Name" },
              { title: "Status" },
              { title: "Shopper groups" },
              { title: "Last updated" },
            ]}
          >
            {rows}
          </IndexTable>
        </Card>
      </BlockStack>

      <Modal
        open={chooserOpen}
        onClose={() => setChooserOpen(false)}
        title="How do you want to start?"
      >
        <Modal.Section>
          <BlockStack gap="300">
            {START_OPTIONS.map((opt) => (
              <button
                key={opt.start}
                type="button"
                onClick={() => startNew(opt.start)}
                style={{
                  all: "unset",
                  cursor: "pointer",
                  display: "block",
                  borderRadius: "var(--p-border-radius-300)",
                }}
              >
                <Box
                  padding="400"
                  borderColor="border"
                  borderWidth="025"
                  borderRadius="300"
                  background="bg-surface"
                >
                  <InlineStack gap="300" blockAlign="center" wrap={false}>
                    <Box>
                      <Icon source={opt.icon} tone="magic" />
                    </Box>
                    <BlockStack gap="050">
                      <Text as="h3" variant="headingSm">
                        {opt.title}
                      </Text>
                      <Text as="p" tone="subdued" variant="bodySm">
                        {opt.body}
                      </Text>
                    </BlockStack>
                  </InlineStack>
                </Box>
              </button>
            ))}
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Page>
  );
}

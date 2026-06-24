import { useState } from "react";
import {
  Page,
  Layout,
  Card,
  BlockStack,
  Text,
  Select,
  Checkbox,
  TextField,
  Badge,
  InlineStack,
  Button,
  Divider,
  ProgressBar,
  Box,
} from "@shopify/polaris";

const LOCALES = [
  { label: "English (US)", value: "en" },
  { label: "Français", value: "fr" },
  { label: "Deutsch", value: "de" },
  { label: "Español", value: "es" },
  { label: "日本語", value: "ja" },
];

export default function SettingsView({ basePath = "/app" }: { basePath?: string }) {
  const plan = "Starter";
  const [locale, setLocale] = useState("en");
  const [timezone, setTimezone] = useState("UTC");
  const [tracking, setTracking] = useState(true);
  const [autopilot, setAutopilot] = useState(false);
  const [digest, setDigest] = useState(true);
  const [pinnedDuration, setPinnedDuration] = useState("24");
  const [emotionalAi, setEmotionalAi] = useState(false);

  return (
    <Page title="Settings">
      <Layout>
        <Layout.AnnotatedSection
          title="General"
          description="Store-wide defaults for how the app behaves."
        >
          <Card>
            <BlockStack gap="400">
              <Select
                label="Timezone"
                options={["UTC", "America/New_York", "Europe/London", "Asia/Tokyo"]}
                value={timezone}
                onChange={setTimezone}
                helpText="Scheduled sorts run relative to this timezone."
              />
              <TextField
                label="Default pin duration (hours)"
                type="number"
                value={pinnedDuration}
                onChange={setPinnedDuration}
                autoComplete="off"
              />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Language"
          description="Display language for the app interface. (Localization is mocked in this skeleton.)"
        >
          <Card>
            <BlockStack gap="300">
              <Select label="Display language" options={LOCALES} value={locale} onChange={setLocale} />
              <InlineStack gap="200" blockAlign="center">
                <Badge tone="attention">Preview</Badge>
                <Text as="span" variant="bodySm" tone="subdued">
                  Translations are placeholders — wire up i18n before launch for Built for Shopify.
                </Text>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Event tracking"
          description="Control how storefront events feed the sort engine."
        >
          <Card>
            <BlockStack gap="300">
              <Checkbox
                label="Enable Shopify event logging (web pixel)"
                helpText="Captures product views, clicks, add-to-cart and orders to compute CTR and best sellers."
                checked={tracking}
                onChange={setTracking}
              />
              <Checkbox
                label="Autopilot — let the app suggest the best signal per collection"
                helpText="We recommend a sort signal based on each collection's event history."
                checked={autopilot}
                onChange={setAutopilot}
              />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Emotional AI"
          description="Classify each visitor session into an emotional state to power the Insights pages."
        >
          <Card>
            <BlockStack gap="300">
              <InlineStack gap="200" blockAlign="center">
                <Text as="h3" variant="headingMd">
                  Emotional AI
                </Text>
                <Badge tone={emotionalAi ? "success" : undefined}>
                  {emotionalAi ? "Enabled" : "Disabled"}
                </Badge>
              </InlineStack>
              <Text as="p" variant="bodyMd" tone="subdued">
                Classifies each visitor session into 1 of 12 emotional states (excited, anxious,
                content, …) and powers the Insights → Customer Emotions / Heatmap / Journey pages plus
                the AI summary card. Off by default — flip on to start collecting emotional signal.
                Costs ~$0.001 per session via gpt-4o-mini, capped at 1000 calls/day per shop.
              </Text>
              <InlineStack>
                <Button onClick={() => setEmotionalAi((v) => !v)} variant={emotionalAi ? undefined : "primary"}>
                  {emotionalAi ? "Disable Emotional AI" : "Enable Emotional AI"}
                </Button>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Product metadata"
          description="The For You ranking needs taxonomy and lifecycle metafields on each product."
        >
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="h3" variant="headingMd">
                  Product metadata
                </Text>
                <Badge tone="attention">0% tagged</Badge>
              </InlineStack>
              <Text as="p" variant="bodyMd" tone="subdued">
                The For You ranking needs product metadata on each item. Click "Set up metafields" and
                QSortby creates the metafields for your taxonomy dimensions (configure them in Settings
                → Product taxonomy) plus the lifecycle fields (live date, replenishable, reorder window,
                size, intensity) under namespace <code>custom</code> in your Shopify admin. Then fill
                them per product.
              </Text>
              <BlockStack gap="200">
                <CoverageRow label="Category coverage" count="0/17" />
                <CoverageRow label="Attributes coverage" count="0/17" />
                <CoverageRow label="Lifecycle coverage" count="0/17" />
              </BlockStack>
              <InlineStack>
                <Button>Set up metafields in Shopify</Button>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Excluded products"
          description="Products dropped from every ranked feed and any collection the app manages."
        >
          <Card>
            <BlockStack gap="300">
              <Text as="h3" variant="headingMd">
                Excluded products
              </Text>
              <Text as="p" variant="bodyMd" tone="subdued">
                Products picked here are dropped from every ranked feed (For You, Best Sellers) and from
                any collection the app manages automatically. Use this for items the theme renders blank
                — e.g. protection plans, mystery gifts, hidden-tagged products — so they never leave
                empty cells in the storefront grid.
              </Text>
              <InlineStack gap="200">
                <Button>Select products</Button>
                <Button variant="primary">Save changes</Button>
              </InlineStack>
              <Text as="span" variant="bodySm" tone="subdued">
                No products excluded
              </Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Web Pixel"
          description="Re-register the QSortby Web Pixel in this shop's Customer Events sandbox."
        >
          <Card>
            <BlockStack gap="300">
              <InlineStack gap="200" blockAlign="center">
                <Text as="h3" variant="headingMd">
                  Web Pixel
                </Text>
                <Badge tone="success">Registered</Badge>
              </InlineStack>
              <Text as="p" variant="bodyMd" tone="subdued">
                Re-registers the QSortby Web Pixel in this shop's Customer Events sandbox. Run this if
                checkout / post-purchase events stopped flowing — usually after the pixel was deleted
                from Shopify admin → Settings → Customer events.
              </Text>
              <InlineStack>
                <Button>Re-register Web Pixel</Button>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Notifications"
          description="Stay informed about automated sorting activity."
        >
          <Card>
            <BlockStack gap="300">
              <Checkbox label="Weekly performance digest email" checked={digest} onChange={setDigest} />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title="Plan" description="Manage your subscription and billing.">
          <Card>
            <BlockStack gap="300">
              <InlineStack align="space-between" blockAlign="center">
                <BlockStack gap="050">
                  <Text as="span" variant="bodyMd" fontWeight="semibold">
                    Current plan
                  </Text>
                  <Text as="span" variant="bodySm" tone="subdued">
                    {plan} · 7-day free trial available on paid plans
                  </Text>
                </BlockStack>
                <Badge>{plan}</Badge>
              </InlineStack>
              <Divider />
              <InlineStack>
                <Button url={`${basePath}/plans`}>Manage plan</Button>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}

/** A labelled progress bar + count, used for the metafield coverage rows. */
function CoverageRow({ label, count }: { label: string; count: string }) {
  return (
    <InlineStack gap="300" blockAlign="center" wrap={false}>
      <Box minWidth="150px">
        <Text as="span" variant="bodyMd">
          {label}
        </Text>
      </Box>
      <Box width="100%">
        <ProgressBar progress={0} size="small" tone="primary" />
      </Box>
      <Box minWidth="40px">
        <Text as="span" variant="bodySm" tone="subdued" alignment="end">
          {count}
        </Text>
      </Box>
    </InlineStack>
  );
}

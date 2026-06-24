import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  InlineGrid,
  InlineStack,
  Badge,
  Box,
  Banner,
  ProgressBar,
  Icon,
  ResourceList,
  ResourceItem,
} from "@shopify/polaris";
import { CheckCircleIcon, CircleUpIcon } from "@shopify/polaris-icons";

import { METRICS, ONBOARDING_STEPS, RULES, signalLabel } from "../mock/data";
import { RuleStatusBadge } from "./statusBadge";

/** Shared Dashboard body. `basePath` is "/app" (embedded) or "/preview" (local). */
export default function DashboardView({ basePath = "/app" }: { basePath?: string }) {
  const metrics = METRICS;
  const steps = ONBOARDING_STEPS;
  const rules = RULES.slice(0, 4);
  const completed = steps.filter((s) => s.done).length;
  const progress = Math.round((completed / steps.length) * 100);

  return (
    <Page title="Dashboard">
      <BlockStack gap="500">
        <Banner
          title="You're 60% set up"
          tone="info"
          action={{ content: "Resume setup", url: `${basePath}/onboarding` }}
        >
          <p>Finish onboarding to unlock real-time, automated collection sorting.</p>
        </Banner>

        <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="400">
          {metrics.map((m) => (
            <Card key={m.label}>
              <BlockStack gap="200">
                <Text as="span" variant="bodySm" tone="subdued">
                  {m.label}
                </Text>
                <Text as="p" variant="headingXl">
                  {m.value}
                </Text>
                <InlineStack align="start">
                  <Badge tone="success" icon={CircleUpIcon}>
                    {m.delta}
                  </Badge>
                </InlineStack>
              </BlockStack>
            </Card>
          ))}
        </InlineGrid>

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="h2" variant="headingMd">
                    Getting started
                  </Text>
                  <Badge tone="attention">{`${completed} of ${steps.length} complete`}</Badge>
                </InlineStack>
                <ProgressBar progress={progress} tone="primary" size="small" />
                <BlockStack gap="300">
                  {steps.map((step) => (
                    <InlineStack key={step.id} gap="300" blockAlign="start" wrap={false}>
                      <Box minWidth="20px">
                        <Icon
                          source={step.done ? CheckCircleIcon : CircleUpIcon}
                          tone={step.done ? "success" : "subdued"}
                        />
                      </Box>
                      <BlockStack gap="050">
                        <Text as="span" variant="bodyMd" fontWeight="semibold">
                          {step.title}
                        </Text>
                        <Text as="span" variant="bodySm" tone="subdued">
                          {step.description}
                        </Text>
                      </BlockStack>
                    </InlineStack>
                  ))}
                </BlockStack>
                <InlineStack gap="200">
                  <Button variant="primary" url={`${basePath}/onboarding`}>
                    Continue setup
                  </Button>
                  <Button url={`${basePath}/segment-rules`}>Create a segment rule</Button>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <BlockStack gap="400">
              <Card padding="0">
                <Box padding="400" paddingBlockEnd="200">
                  <Text as="h2" variant="headingMd">
                    Active rules
                  </Text>
                </Box>
                <ResourceList
                  resourceName={{ singular: "rule", plural: "rules" }}
                  items={rules}
                  renderItem={(rule) => (
                    <ResourceItem
                      id={rule.id}
                      url={`${basePath}/segment-rules/${rule.id}`}
                      accessibilityLabel={`View ${rule.name}`}
                    >
                      <InlineStack align="space-between" blockAlign="center">
                        <BlockStack gap="050">
                          <Text as="span" variant="bodyMd" fontWeight="semibold">
                            {rule.name}
                          </Text>
                          <Text as="span" variant="bodySm" tone="subdued">
                            {signalLabel(rule.signal)} · {rule.schedule}
                          </Text>
                        </BlockStack>
                        <RuleStatusBadge status={rule.status} />
                      </InlineStack>
                    </ResourceItem>
                  )}
                />
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}

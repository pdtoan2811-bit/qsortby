import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "@remix-run/react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
  useSortable,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Page,
  Layout,
  Card,
  BlockStack,
  InlineStack,
  Text,
  TextField,
  Select,
  Button,
  Badge,
  Banner,
  Box,
  Icon,
  Tooltip,
  Spinner,
  Collapsible,
  ProgressBar,
  Thumbnail,
} from "@shopify/polaris";
import {
  MagicIcon,
  PlusIcon,
  DeleteIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  DragHandleIcon,
  LockIcon,
  ImageIcon,
  InfoIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@shopify/polaris-icons";

import {
  getSegmentRule,
  blankSegment,
  fallbackSegment,
  CONDITION_FIELDS,
  CONDITION_OPS,
  CONDITION_TEMPLATES,
  RANKING_SIGNALS,
  SEGMENT_PRESETS,
  rankingSignalLabel,
  suggestSegmentName,
  suggestRuleName,
  autoWeightsByOrder,
  normalizedPercents,
  estimateAudienceShares,
  sampleRankedProducts,
  type Segment,
  type Condition,
  type ConditionField,
  type ConditionOp,
  type RankingSignalKey,
} from "../mock/data";

let _uid = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${_uid++}`;

function cloneSegments(segments: Segment[]): Segment[] {
  return segments.map((s) => ({
    ...s,
    id: uid("seg"),
    conditions: s.conditions.map((c) => ({ ...c })),
    signals: s.signals.map((w) => ({ ...w })),
  }));
}

function withFallback(segments: Segment[]): Segment[] {
  const named = segments.filter((s) => !s.isFallback && s.conditions.length > 0);
  const existing = segments.find((s) => s.isFallback) ?? segments.find((s) => s.conditions.length === 0);
  const fb: Segment = existing
    ? { ...existing, isFallback: true, conditions: [] }
    : fallbackSegment(uid("seg"));
  return [...named, fb];
}

function importanceFor(seg: Segment): { signal: RankingSignalKey; pct: number }[] {
  if (seg.customWeights) {
    const pcts = normalizedPercents(seg.signals);
    return seg.signals.map((s, i) => ({ signal: s.signal, pct: pcts[i] })).sort((a, b) => b.pct - a.pct);
  }
  const pcts = autoWeightsByOrder(seg.signals.length);
  return seg.signals.map((s, i) => ({ signal: s.signal, pct: pcts[i] }));
}

const OP_PHRASE: Record<ConditionOp, string> = {
  gte: "at least",
  lte: "at most",
  gt: "more than",
  lt: "fewer than",
  eq: "exactly",
};

function describeConditions(conditions: Condition[]): string {
  return conditions
    .map((c) => {
      const field = CONDITION_FIELDS.find((f) => f.value === c.field);
      const unit = field?.unit ?? "";
      return `${OP_PHRASE[c.op]} ${unit}${c.value} ${field?.noun ?? c.field}`;
    })
    .join(" and ");
}

/** Short "ranks by X, Y" caption for a collapsed row. */
function ranksByCaption(seg: Segment): string {
  const top = importanceFor(seg)
    .slice(0, 2)
    .map((s) => rankingSignalLabel(s.signal));
  return top.length ? `Ranks by ${top.join(", ")}` : "Default order";
}

function plainLine(seg: Segment): string {
  const who = seg.isFallback ? "Anyone not matched above" : `Shoppers with ${describeConditions(seg.conditions)}`;
  const top = importanceFor(seg)
    .slice(0, 2)
    .map((s) => rankingSignalLabel(s.signal));
  const how = top.length === 0 ? "the default order" : top.length === 1 ? `${top[0]} first` : `${top[0]} first, then ${top[1]}`;
  return `${who} → ${how}.`;
}

function conditionImplies(stricter: Condition[], weaker: Condition[]): boolean {
  return weaker.every((w) =>
    stricter.some((s) => {
      if (s.field !== w.field) return false;
      if (w.op === "gte" && (s.op === "gte" || s.op === "gt")) return s.value >= w.value;
      if (w.op === "lte" && (s.op === "lte" || s.op === "lt")) return s.value <= w.value;
      return s.op === w.op && s.value === w.value;
    }),
  );
}

function findUnreachable(segments: Segment[]): string[] {
  const named = segments.filter((s) => !s.isFallback);
  const out: string[] = [];
  for (let j = 0; j < named.length; j++) {
    for (let i = 0; i < j; i++) {
      if (named[i].conditions.length && conditionImplies(named[j].conditions, named[i].conditions)) {
        out.push(named[j].name);
        break;
      }
    }
  }
  return out;
}

/* small fixed-size info tooltip — avoids Polaris Icon's auto-margin spread */
function InfoTip({ content }: { content: string }) {
  return (
    <Tooltip content={content}>
      <span style={{ display: "inline-flex", width: 16, height: 16 }}>
        <Icon source={InfoIcon} tone="subdued" />
      </span>
    </Tooltip>
  );
}

function StepBadge({ n, accent = true }: { n: React.ReactNode; accent?: boolean }) {
  return (
    <div
      aria-hidden
      style={{
        width: 24,
        height: 24,
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flex: "0 0 auto",
        fontSize: 12,
        fontWeight: 600,
        background: accent ? "var(--p-color-bg-fill-brand)" : "var(--p-color-bg-fill-tertiary)",
        color: accent ? "#fff" : "var(--p-color-text)",
      }}
    >
      {n}
    </div>
  );
}

export default function SegmentEditorView({
  id,
  basePath = "/app",
}: {
  id: string;
  basePath?: string;
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const start = params.get("start") ?? "ai";
  const isNew = id === "new";
  const saved = isNew ? null : getSegmentRule(id);

  const initialSegments = useMemo(() => {
    if (!isNew) return withFallback(cloneSegments(saved?.segments ?? SEGMENT_PRESETS[1].segments));
    if (start === "preset") return withFallback(cloneSegments(SEGMENT_PRESETS[1].segments));
    if (start === "blank") return withFallback([blankSegment(uid("seg"))]);
    return withFallback([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [name, setName] = useState(isNew ? (start === "preset" ? "Established store" : "") : saved?.name ?? "Segment rule");
  const [segments, setSegments] = useState<Segment[]>(initialSegments);
  const [published, setPublished] = useState(saved?.status === "Published");

  // Expand one group at a time. New blank/preset opens the first; otherwise review mode.
  const firstNamed = initialSegments.find((s) => !s.isFallback)?.id ?? null;
  const [expandedId, setExpandedId] = useState<string | null>(
    isNew && (start === "blank" || start === "preset") ? firstNamed : null,
  );

  const [heroDismissed, setHeroDismissed] = useState(start !== "ai");
  const [aiOpen, setAiOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState(false);

  const named = segments.filter((s) => !s.isFallback);
  const fallback = segments.find((s) => s.isFallback)!;
  const showHero = isNew && start === "ai" && !heroDismissed && named.length === 0;
  const shares = estimateAudienceShares(segments);

  // Autosave indicator
  const [savedLabel, setSavedLabel] = useState(isNew ? "Draft" : "Saved");
  const firstRender = useRef(true);
  const snapshot = JSON.stringify({ name, segments, published });
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSavedLabel("Saving…");
    const t = setTimeout(() => setSavedLabel("Saved"), 600);
    return () => clearTimeout(t);
  }, [snapshot]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const patchSegment = (sid: string, patch: Partial<Segment>) =>
    setSegments((prev) => prev.map((s) => (s.id === sid ? { ...s, ...patch } : s)));

  const addGroup = () => {
    const seg = blankSegment(uid("seg"));
    setSegments((prev) => withFallback([...prev.filter((s) => !s.isFallback), seg]));
    setExpandedId(seg.id);
  };
  const removeGroup = (sid: string) => {
    setSegments((prev) => withFallback(prev.filter((s) => s.id !== sid)));
    setExpandedId((cur) => (cur === sid ? null : cur));
  };
  const moveGroup = (index: number, dir: -1 | 1) =>
    setSegments((prev) => {
      const list = prev.filter((s) => !s.isFallback);
      const target = index + dir;
      if (target < 0 || target >= list.length) return prev;
      return withFallback(arrayMove(list, index, target));
    });
  const onGroupDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setSegments((prev) => {
      const list = prev.filter((s) => !s.isFallback);
      const oldIndex = list.findIndex((s) => s.id === active.id);
      const newIndex = list.findIndex((s) => s.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return prev;
      return withFallback(arrayMove(list, oldIndex, newIndex));
    });
  };

  const refinePrompt = () => {
    setRefining(true);
    setTimeout(() => {
      const base = prompt.trim() || "Personalize my storefront for different shoppers.";
      setPrompt(
        `${base}\n\nReward returning customers with products from the categories they buy most. ` +
          `Show first-time visitors my best sellers and newest arrivals.`,
      );
      setRefining(false);
    }, 700);
  };
  const generate = () => {
    setGenerating(true);
    setTimeout(() => {
      const text = prompt.toLowerCase();
      const preset =
        text.includes("new") && text.includes("store")
          ? SEGMENT_PRESETS[0]
          : text.includes("loyal") || text.includes("repeat")
            ? SEGMENT_PRESETS[2]
            : text.includes("discover") || text.includes("browse")
              ? SEGMENT_PRESETS[3]
              : SEGMENT_PRESETS[1];
      const next = withFallback(cloneSegments(preset.segments));
      setSegments(next);
      if (!name.trim()) setName(preset.name.replace(/\s*\(.*\)/, ""));
      setGenerating(false);
      setHeroDismissed(true);
      setAiOpen(false);
      setExpandedId(null); // land in review mode so they read the result first
    }, 1000);
  };

  const unreachable = findUnreachable(segments);
  const title = isNew ? "Create segment rule" : name || "Segment rule";

  return (
    <Page
      backAction={{ content: "Segment Rules", url: `${basePath}/segment-rules` }}
      title={title}
      subtitle={savedLabel === "Saving…" ? "Saving…" : `${published ? "Published" : "Draft"} · ${savedLabel}`}
      secondaryActions={
        isNew ? [] : [{ content: "Delete", destructive: true, onAction: () => navigate(`${basePath}/segment-rules`) }]
      }
    >
      <Layout>
        {/* ---------------- main ---------------- */}
        <Layout.Section>
          <BlockStack gap="400">
            <Card>
              <TextField
                label="Rule name"
                value={name}
                onChange={setName}
                autoComplete="off"
                placeholder={named.length ? suggestRuleName(segments) : "e.g. Returning vs. new shoppers"}
                connectedRight={
                  <Button icon={MagicIcon} onClick={() => setName(suggestRuleName(segments))} disabled={named.length === 0}>
                    Suggest
                  </Button>
                }
              />
            </Card>

            {showHero ? (
              <Card>
                <BlockStack gap="300">
                  <InlineStack gap="150" blockAlign="center" wrap={false}>
                    <Box>
                      <Icon source={MagicIcon} tone="magic" />
                    </Box>
                    <Text as="h2" variant="headingMd">
                      Describe your shoppers — AI builds the groups
                    </Text>
                  </InlineStack>
                  <AiPanel
                    prompt={prompt}
                    setPrompt={setPrompt}
                    onRefine={refinePrompt}
                    onGenerate={generate}
                    refining={refining}
                    generating={generating}
                  />
                  <InlineStack align="center">
                    <Button variant="plain" onClick={() => setHeroDismissed(true)}>
                      or build it manually
                    </Button>
                  </InlineStack>
                </BlockStack>
              </Card>
            ) : (
              /* slim AI bar */
              <Card padding="300">
                <BlockStack gap="300">
                  <InlineStack align="space-between" blockAlign="center" wrap={false}>
                    <InlineStack gap="150" blockAlign="center" wrap={false}>
                      <Box>
                        <Icon source={MagicIcon} tone="magic" />
                      </Box>
                      <Text as="span" variant="bodyMd" fontWeight="semibold">
                        Adjust with AI
                      </Text>
                    </InlineStack>
                    <Button variant="plain" onClick={() => setAiOpen((v) => !v)} ariaExpanded={aiOpen} ariaControls="ai-panel">
                      {aiOpen ? "Close" : "Open"}
                    </Button>
                  </InlineStack>
                  <Collapsible id="ai-panel" open={aiOpen}>
                    <AiPanel
                      prompt={prompt}
                      setPrompt={setPrompt}
                      onRefine={refinePrompt}
                      onGenerate={generate}
                      refining={refining}
                      generating={generating}
                    />
                  </Collapsible>
                </BlockStack>
              </Card>
            )}

            {unreachable.length > 0 && (
              <Banner tone="warning" title="Some groups may never be reached">
                <p>
                  {unreachable.map((n) => `“${n}”`).join(", ")} {unreachable.length === 1 ? "sits" : "sit"} below a broader
                  group. Move {unreachable.length === 1 ? "it" : "them"} up or narrow the group above.
                </p>
              </Banner>
            )}

            {/* numbered group spine */}
            <Card padding="0">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onGroupDragEnd}>
                <SortableContext items={named.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                  {named.map((seg, index) => (
                    <GroupRow
                      key={seg.id}
                      seg={seg}
                      index={index}
                      total={named.length}
                      reach={shares[index]}
                      expanded={expandedId === seg.id}
                      onToggle={() => setExpandedId((cur) => (cur === seg.id ? null : seg.id))}
                      sensors={sensors}
                      onChange={(patch) => patchSegment(seg.id, patch)}
                      onRemove={() => removeGroup(seg.id)}
                      onMove={(dir) => moveGroup(index, dir)}
                    />
                  ))}
                </SortableContext>
              </DndContext>

              <FallbackRow
                seg={fallback}
                reach={shares[segments.indexOf(fallback)]}
                expanded={expandedId === fallback.id}
                onToggle={() => setExpandedId((cur) => (cur === fallback.id ? null : fallback.id))}
                sensors={sensors}
                onChange={(patch) => patchSegment(fallback.id, patch)}
              />
            </Card>

            <Box>
              <Button icon={PlusIcon} onClick={addGroup}>
                Add a shopper group
              </Button>
            </Box>
          </BlockStack>
        </Layout.Section>

        {/* ---------------- sidebar ---------------- */}
        <Layout.Section variant="oneThird">
          <BlockStack gap="400">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Publish
                </Text>
                <Button
                  variant={published ? undefined : "primary"}
                  fullWidth
                  disabled={named.length === 0}
                  onClick={() => setPublished((v) => !v)}
                >
                  {published ? "Unpublish" : "Publish rule"}
                </Button>
                {!published && (
                  <Text as="p" tone="subdued" variant="bodySm" alignment="center">
                    Not live yet — drafts autosave.
                  </Text>
                )}
              </BlockStack>
            </Card>

            <LivePreview segments={segments} shares={shares} />

            {/* In plain words — only in review mode (nothing expanded) */}
            {expandedId === null && named.length > 0 && <Overview segments={segments} />}
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

/* -------------------------------------------------------------------------- */
/* AI panel                                                                   */
/* -------------------------------------------------------------------------- */

function AiPanel({
  prompt,
  setPrompt,
  onRefine,
  onGenerate,
  refining,
  generating,
}: {
  prompt: string;
  setPrompt: (v: string) => void;
  onRefine: () => void;
  onGenerate: () => void;
  refining: boolean;
  generating: boolean;
}) {
  return (
    <BlockStack gap="300">
      <TextField
        label="Describe your shoppers"
        labelHidden
        value={prompt}
        onChange={setPrompt}
        autoComplete="off"
        multiline={3}
        placeholder="e.g. Reward repeat buyers with categories they love. Show new visitors my best sellers."
        disabled={generating}
      />
      <InlineStack gap="200" align="space-between" blockAlign="center">
        <Button icon={MagicIcon} onClick={onRefine} disabled={refining || generating}>
          {refining ? "Refining…" : "Refine writing"}
        </Button>
        <Button variant="primary" icon={MagicIcon} onClick={onGenerate} loading={generating} disabled={!prompt.trim() || generating}>
          Generate
        </Button>
      </InlineStack>
      {generating && (
        <InlineStack gap="200" blockAlign="center">
          <Spinner size="small" />
          <Text as="span" tone="subdued" variant="bodySm">
            Drafting groups…
          </Text>
        </InlineStack>
      )}
    </BlockStack>
  );
}

/* -------------------------------------------------------------------------- */
/* Group row (collapsed summary + expandable editor)                          */
/* -------------------------------------------------------------------------- */

function GroupRow({
  seg,
  index,
  total,
  reach,
  expanded,
  onToggle,
  sensors,
  onChange,
  onRemove,
  onMove,
}: {
  seg: Segment;
  index: number;
  total: number;
  reach: number;
  expanded: boolean;
  onToggle: () => void;
  sensors: ReturnType<typeof useSensors>;
  onChange: (patch: Partial<Segment>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const sortable = useSortable({ id: seg.id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
    position: "relative",
    zIndex: sortable.isDragging ? 2 : 0,
    background: sortable.isDragging ? "var(--p-color-bg-surface-selected)" : undefined,
    borderBottom: "1px solid var(--p-color-border)",
  };

  return (
    <div ref={sortable.setNodeRef} style={style}>
      {/* header row */}
      <Box padding="300">
        <InlineStack align="space-between" blockAlign="center" wrap={false} gap="300">
          <InlineStack gap="200" blockAlign="center" wrap={false}>
            <span
              {...sortable.attributes}
              {...sortable.listeners}
              style={{ cursor: "grab", display: "inline-flex", touchAction: "none" }}
              aria-label="Reorder group"
            >
              <Icon source={DragHandleIcon} tone="subdued" />
            </span>
            <StepBadge n={index + 1} />
            <BlockStack gap="0">
              <Text as="h3" variant="headingMd">
                {seg.name || "Untitled group"}
              </Text>
              <Text as="span" variant="bodySm" tone="subdued">
                {ranksByCaption(seg)}
              </Text>
            </BlockStack>
          </InlineStack>
          <InlineStack gap="300" blockAlign="center" wrap={false}>
            <BlockStack gap="0" inlineAlign="end">
              <Text as="span" variant="headingMd">
                ~{reach}%
              </Text>
              <Text as="span" variant="bodySm" tone="subdued">
                reach
              </Text>
            </BlockStack>
            <Button
              variant="tertiary"
              icon={expanded ? ChevronUpIcon : ChevronDownIcon}
              accessibilityLabel={expanded ? "Collapse" : "Edit"}
              onClick={onToggle}
            />
          </InlineStack>
        </InlineStack>
      </Box>

      {/* editor body */}
      <Collapsible id={`grp-${seg.id}`} open={expanded}>
        <Box padding="400" background="bg-surface-secondary">
          <BlockStack gap="400">
            <TextField
              label="Group name"
              value={seg.name}
              onChange={(v) => onChange({ name: v })}
              autoComplete="off"
              connectedRight={
                <Button icon={MagicIcon} onClick={() => onChange({ name: suggestSegmentName(seg.conditions) })}>
                  Suggest
                </Button>
              }
            />
            <AudienceEditor seg={seg} onChange={onChange} />
            <RankingEditor seg={seg} sensors={sensors} onChange={onChange} />
            <InlineStack align="space-between" blockAlign="center">
              <InlineStack gap="100">
                <Button icon={ArrowUpIcon} variant="tertiary" disabled={index === 0} accessibilityLabel="Move up" onClick={() => onMove(-1)} />
                <Button icon={ArrowDownIcon} variant="tertiary" disabled={index === total - 1} accessibilityLabel="Move down" onClick={() => onMove(1)} />
              </InlineStack>
              <Button icon={DeleteIcon} variant="tertiary" tone="critical" onClick={onRemove}>
                Remove group
              </Button>
            </InlineStack>
          </BlockStack>
        </Box>
      </Collapsible>
    </div>
  );
}

function FallbackRow({
  seg,
  reach,
  expanded,
  onToggle,
  sensors,
  onChange,
}: {
  seg: Segment;
  reach: number;
  expanded: boolean;
  onToggle: () => void;
  sensors: ReturnType<typeof useSensors>;
  onChange: (patch: Partial<Segment>) => void;
}) {
  return (
    <div>
      <Box padding="300">
        <InlineStack align="space-between" blockAlign="center" wrap={false} gap="300">
          <InlineStack gap="200" blockAlign="center" wrap={false}>
            <span style={{ display: "inline-flex", width: 20 }} />
            <StepBadge n={<Icon source={LockIcon} tone="subdued" />} accent={false} />
            <BlockStack gap="0">
              <InlineStack gap="150" blockAlign="center">
                <Text as="h3" variant="headingMd">
                  Everyone else
                </Text>
                <Badge tone="info">Catch-all</Badge>
              </InlineStack>
              <Text as="span" variant="bodySm" tone="subdued">
                {ranksByCaption(seg)}
              </Text>
            </BlockStack>
          </InlineStack>
          <InlineStack gap="300" blockAlign="center" wrap={false}>
            <BlockStack gap="0" inlineAlign="end">
              <Text as="span" variant="headingMd">
                ~{reach}%
              </Text>
              <Text as="span" variant="bodySm" tone="subdued">
                reach
              </Text>
            </BlockStack>
            <Button variant="tertiary" icon={expanded ? ChevronUpIcon : ChevronDownIcon} accessibilityLabel={expanded ? "Collapse" : "Edit"} onClick={onToggle} />
          </InlineStack>
        </InlineStack>
      </Box>
      <Collapsible id={`grp-${seg.id}`} open={expanded}>
        <Box padding="400" background="bg-surface-secondary">
          <BlockStack gap="300">
            <Text as="p" tone="subdued" variant="bodySm">
              Always-on group for anyone who didn't match above — so no shopper is left without a sensible order.
            </Text>
            <RankingEditor seg={seg} sensors={sensors} onChange={onChange} />
          </BlockStack>
        </Box>
      </Collapsible>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Audience editor                                                            */
/* -------------------------------------------------------------------------- */

function AudienceEditor({ seg, onChange }: { seg: Segment; onChange: (patch: Partial<Segment>) => void }) {
  const activeTemplate = CONDITION_TEMPLATES.find(
    (t) =>
      t.conditions.length === seg.conditions.length &&
      t.conditions.every((c) => seg.conditions.some((d) => d.field === c.field && d.op === c.op && d.value === c.value)),
  );

  const onTemplate = (val: string) => {
    if (val === "custom") return;
    const t = CONDITION_TEMPLATES.find((x) => x.id === val);
    if (!t) return;
    const patch: Partial<Segment> = { conditions: t.conditions.map((c) => ({ ...c })) };
    if (!seg.name.trim() || seg.name === "New shopper group") patch.name = t.label;
    onChange(patch);
  };

  const setCondition = (i: number, patch: Partial<Condition>) =>
    onChange({ conditions: seg.conditions.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) });
  const addCondition = () => onChange({ conditions: [...seg.conditions, { field: "purchase_count", op: "gte", value: 1 }] });
  const removeCondition = (i: number) => onChange({ conditions: seg.conditions.filter((_, idx) => idx !== i) });

  return (
    <BlockStack gap="200">
      <InlineStack gap="100" blockAlign="center">
        <Text as="h4" variant="headingSm">
          Audience
        </Text>
        <InfoTip content="Who lands in this group. Groups are checked top to bottom — the first match wins." />
      </InlineStack>

      <Select
        label="Start from a template"
        labelHidden
        options={[
          { label: "Start from a template…", value: "custom" },
          ...CONDITION_TEMPLATES.map((t) => ({ label: t.label, value: t.id })),
        ]}
        value={activeTemplate?.id ?? "custom"}
        onChange={onTemplate}
      />

      {seg.conditions.map((cond, i) => (
        <InlineStack key={i} gap="200" blockAlign="center" wrap={false}>
          <Box width="100%">
            <Select
              label="Attribute"
              labelHidden
              options={CONDITION_FIELDS.map((f) => ({ label: f.label, value: f.value }))}
              value={cond.field}
              onChange={(v) => setCondition(i, { field: v as ConditionField })}
            />
          </Box>
          <Box minWidth="132px">
            <Select
              label="Comparison"
              labelHidden
              options={CONDITION_OPS.map((o) => ({ label: o.label, value: o.value }))}
              value={cond.op}
              onChange={(v) => setCondition(i, { op: v as ConditionOp })}
            />
          </Box>
          <Box minWidth="72px">
            <TextField label="Value" labelHidden type="number" autoComplete="off" value={String(cond.value)} onChange={(v) => setCondition(i, { value: Number(v) || 0 })} />
          </Box>
          <Button icon={DeleteIcon} variant="tertiary" accessibilityLabel="Remove condition" onClick={() => removeCondition(i)} />
        </InlineStack>
      ))}

      <Box>
        <Button icon={PlusIcon} variant="plain" onClick={addCondition}>
          Add condition
        </Button>
      </Box>
    </BlockStack>
  );
}

/* -------------------------------------------------------------------------- */
/* Ranking editor                                                             */
/* -------------------------------------------------------------------------- */

function RankingEditor({
  seg,
  sensors,
  onChange,
}: {
  seg: Segment;
  sensors: ReturnType<typeof useSensors>;
  onChange: (patch: Partial<Segment>) => void;
}) {
  const [advanced, setAdvanced] = useState(false);
  const pcts = useMemo(
    () => (seg.customWeights ? normalizedPercents(seg.signals) : autoWeightsByOrder(seg.signals.length)),
    [seg.signals, seg.customWeights],
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const oldIndex = seg.signals.findIndex((s) => s.signal === active.id);
    const newIndex = seg.signals.findIndex((s) => s.signal === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onChange({ signals: arrayMove(seg.signals, oldIndex, newIndex) });
  };
  const setKey = (i: number, key: RankingSignalKey) =>
    onChange({ signals: seg.signals.map((s, idx) => (idx === i ? { ...s, signal: key } : s)) });
  const removeSignal = (i: number) => onChange({ signals: seg.signals.filter((_, idx) => idx !== i) });
  const addSignal = () => {
    const used = new Set(seg.signals.map((s) => s.signal));
    const next = RANKING_SIGNALS.find((s) => !used.has(s.value))?.value ?? "top_sellers";
    onChange({ signals: [...seg.signals, { signal: next, weight: 1 }] });
  };
  const setPercent = (i: number, pct: number) => {
    const base = seg.customWeights ? seg.signals.map((s) => s.weight) : autoWeightsByOrder(seg.signals.length);
    onChange({ signals: seg.signals.map((s, idx) => ({ ...s, weight: idx === i ? pct : base[idx] })), customWeights: true });
  };
  const PCT_OPTIONS = Array.from({ length: 11 }, (_, i) => ({ label: `${i * 10}%`, value: String(i * 10) }));

  return (
    <BlockStack gap="200">
      <InlineStack gap="100" blockAlign="center">
        <Text as="h4" variant="headingSm">
          Ranking
        </Text>
        <InfoTip content="Products are ordered by these signals, blended by importance. Drag — the top one matters most." />
      </InlineStack>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={seg.signals.map((s) => s.signal)} strategy={verticalListSortingStrategy}>
          <BlockStack gap="150">
            {seg.signals.map((sig, i) => (
              <SignalRow
                key={sig.signal}
                id={sig.signal}
                index={i}
                pct={pcts[i]}
                signalKey={sig.signal}
                used={seg.signals.map((s) => s.signal)}
                canRemove={seg.signals.length > 1}
                onChangeKey={(key) => setKey(i, key)}
                onRemove={() => removeSignal(i)}
              />
            ))}
          </BlockStack>
        </SortableContext>
      </DndContext>

      <InlineStack gap="300" blockAlign="center">
        <Button icon={PlusIcon} variant="plain" onClick={addSignal} disabled={seg.signals.length >= RANKING_SIGNALS.length}>
          Add signal
        </Button>
        <Button variant="plain" onClick={() => setAdvanced((v) => !v)} ariaExpanded={advanced} ariaControls={`adv-${seg.id}`}>
          {advanced ? "Hide importance %" : "Set importance %"}
        </Button>
      </InlineStack>

      <Collapsible id={`adv-${seg.id}`} open={advanced}>
        <Box background="bg-surface" padding="300" borderRadius="200" borderColor="border" borderWidth="025">
          <BlockStack gap="300">
            <Text as="p" variant="bodySm" tone="subdued">
              How much each signal counts toward ranking (totals 100%).
            </Text>
            {seg.customWeights && (
              <InlineStack align="end">
                <Button variant="plain" onClick={() => onChange({ customWeights: false })}>
                  Reset to automatic
                </Button>
              </InlineStack>
            )}
            {seg.signals.map((sig, i) => (
              <InlineStack key={sig.signal} gap="300" blockAlign="center" align="space-between" wrap={false}>
                <Text as="span" variant="bodySm">
                  {rankingSignalLabel(sig.signal)}
                </Text>
                <Box minWidth="92px">
                  <Select label="Weight" labelHidden options={PCT_OPTIONS} value={String(Math.round(pcts[i] / 10) * 10)} onChange={(v) => setPercent(i, Number(v))} />
                </Box>
              </InlineStack>
            ))}
          </BlockStack>
        </Box>
      </Collapsible>
    </BlockStack>
  );
}

function SignalRow({
  id,
  index,
  pct,
  signalKey,
  used,
  canRemove,
  onChangeKey,
  onRemove,
}: {
  id: string;
  index: number;
  pct: number;
  signalKey: RankingSignalKey;
  used: RankingSignalKey[];
  canRemove: boolean;
  onChangeKey: (key: RankingSignalKey) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const meta = RANKING_SIGNALS.find((s) => s.value === signalKey);
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    background: isDragging ? "var(--p-color-bg-surface-selected)" : "var(--p-color-bg-surface)",
    border: "1px solid var(--p-color-border)",
    borderRadius: "var(--p-border-radius-200)",
    padding: "6px 8px",
    boxShadow: isDragging ? "var(--p-shadow-300)" : undefined,
    position: "relative",
    zIndex: isDragging ? 1 : 0,
  };
  const options = RANKING_SIGNALS.filter((s) => s.value === signalKey || !used.includes(s.value)).map((s) => ({ label: s.label, value: s.value }));

  return (
    <div ref={setNodeRef} style={style}>
      <InlineStack gap="200" blockAlign="center" wrap={false}>
        <span {...attributes} {...listeners} style={{ cursor: "grab", display: "inline-flex", touchAction: "none" }} aria-label="Reorder signal">
          <Icon source={DragHandleIcon} tone="subdued" />
        </span>
        <Box width="100%">
          <Select label="Signal" labelHidden options={options} value={signalKey} onChange={(v) => onChangeKey(v as RankingSignalKey)} />
        </Box>
        {/* importance: order + relative bar + word label — no % here (only in Fine-tune) */}
        <Box width="44px">
          <ProgressBar progress={pct} size="small" tone={index === 0 ? "primary" : "highlight"} />
        </Box>
        <Box minWidth="104px">
          <Badge tone={index === 0 ? "success" : undefined} size="small">
            {index === 0 ? "Most important" : pct >= 20 ? "Boost" : "Light"}
          </Badge>
        </Box>
        <InfoTip content={meta?.help ?? ""} />
        <Button icon={DeleteIcon} variant="tertiary" accessibilityLabel="Remove signal" disabled={!canRemove} onClick={onRemove} />
      </InlineStack>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sidebar: Live preview + In plain words                                     */
/* -------------------------------------------------------------------------- */

function LivePreview({ segments, shares }: { segments: Segment[]; shares: number[] }) {
  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingMd">
          Preview
        </Text>
        <BlockStack gap="300">
          {segments.map((seg, i) => {
            const top = importanceFor(seg)[0]?.signal;
            const sample = sampleRankedProducts(top, 3);
            return (
              <BlockStack key={seg.id} gap="150">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="span" variant="bodySm" fontWeight="semibold">
                    {seg.isFallback ? "Everyone else" : seg.name}
                  </Text>
                  <Text as="span" variant="bodySm" tone="subdued">
                    ~{shares[i]}%
                  </Text>
                </InlineStack>
                <ProgressBar progress={shares[i]} size="small" />
                <BlockStack gap="050">
                  {sample.map((p, idx) => (
                    <InlineStack key={p.id} gap="150" blockAlign="center" wrap={false}>
                      <Text as="span" variant="bodySm" tone="subdued">
                        {idx + 1}.
                      </Text>
                      <Thumbnail source={ImageIcon} alt="" size="extraSmall" />
                      <Text as="span" variant="bodySm" truncate>
                        {p.title}
                      </Text>
                    </InlineStack>
                  ))}
                </BlockStack>
              </BlockStack>
            );
          })}
        </BlockStack>
      </BlockStack>
    </Card>
  );
}

function Overview({ segments }: { segments: Segment[] }) {
  return (
    <Card>
      <BlockStack gap="300">
        <InlineStack gap="150" blockAlign="center" wrap={false}>
          <Box>
            <Icon source={MagicIcon} tone="magic" />
          </Box>
          <Text as="h2" variant="headingMd">
            In plain words
          </Text>
        </InlineStack>
        <BlockStack gap="200">
          {segments.map((seg, i) => (
            <Text key={seg.id} as="p" variant="bodySm">
              <Text as="span" fontWeight="semibold">
                {i + 1}. {seg.isFallback ? "Everyone else" : seg.name}
              </Text>{" "}
              — {plainLine(seg)}
            </Text>
          ))}
        </BlockStack>
      </BlockStack>
    </Card>
  );
}

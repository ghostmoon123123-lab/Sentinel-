import { Stack, useRouter, type Href } from 'expo-router';
import { View } from 'react-native';

import { GlobalHeaderButtons } from '@/components/header-buttons';
import { RecommendationCard } from '@/components/recommendation-card';
import {
  Button,
  Card,
  Divider,
  Icon,
  IconBadge,
  ListGroup,
  ListRow,
  Meter,
  Row,
  ScoreRing,
  Screen,
  Section,
  Text,
  iconFor,
  scoreColor,
} from '@/components/ui';
import { CATEGORY_META, CATEGORY_ORDER } from '@/engine';
import type { CategoryId } from '@/engine/types';
import { useAssessment } from '@/engine/hooks';
import { postureSummary } from '@/engine/summary';
import { relativeTime } from '@/lib/dates';
import { useSentinel, useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

const CATEGORY_ROUTE: Record<CategoryId, Href> = {
  accounts: '/accounts',
  devices: '/devices',
  exposure: '/exposure',
  privacy: '/checklist/privacy',
};

function greeting(name?: string) {
  const h = new Date().getHours();
  const part = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}` : part;
}

export default function HomeScreen() {
  const router = useRouter();
  const colors = useColors();
  const a = useAssessment();
  const ws = useWorkspace();
  const name = useSentinel((s) => s.profile.name);
  const summary = postureSummary(a, ws);
  const priority = a.findings.slice(0, 3);
  const last = ws.history[ws.history.length - 1];
  const prev = ws.history[ws.history.length - 2];
  const delta = last && prev && last.score !== null && prev.score !== null ? last.score - prev.score : null;
  const empty = a.score === null;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Security', headerRight: () => <GlobalHeaderButtons /> }} />

      <Text variant="subhead" tone="textSecondary" style={{ marginBottom: space.md }}>
        {greeting(name)}
      </Text>

      {/* ── Score hero ── */}
      <Card>
        <Row gap={space.xl} align="center">
          <ScoreRing score={a.score} band={a.band} size={132} stroke={11} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Text variant="headline">{summary.headline}</Text>
            <Text variant="footnote" tone="textSecondary">
              {summary.detail}
            </Text>
            {delta !== null && delta !== 0 && (
              <Row gap={4} style={{ marginTop: 2 }}>
                <Icon name={delta > 0 ? 'up' : 'down'} size={12} color={delta > 0 ? colors.success : colors.danger} weight="bold" />
                <Text variant="caption" weight="600" style={{ color: delta > 0 ? colors.success : colors.danger }}>
                  {delta > 0 ? '+' : ''}
                  {delta} since {relativeTime(prev?.at).toLowerCase()}
                </Text>
              </Row>
            )}
          </View>
        </Row>
        <View style={{ marginTop: space.lg, gap: space.xs }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="caption" tone="textSecondary" weight="500">
              Assessment coverage
            </Text>
            <Text variant="caption" tone="textSecondary" tabular>
              {Math.round(a.coverage * 100)}%
            </Text>
          </Row>
          <Meter value={a.coverage * 100} color={colors.accent} height={4} />
        </View>
        <Divider />
        <Row style={{ marginTop: space.md, justifyContent: 'space-between' }}>
          <Button label="How it’s calculated" variant="plain" size="small" onPress={() => router.push('/settings/methodology')} style={{ paddingHorizontal: 0 }} />
          <Button label="Progress" icon="trend" variant="tinted" size="small" onPress={() => router.push('/progress')} />
        </Row>
      </Card>

      {/* ── Getting started (only when nothing is assessed) ── */}
      {empty && (
        <Section title="Start your assessment" caption="Each step adds real, explainable data to your score.">
          <ListGroup>
            <ListRow icon="iphone" iconColor={colors.accent} iconBackground={colors.accentWash} title="Check this iPhone" subtitle="Passcode and software checks run automatically" href="/devices" />
            <ListRow icon="envelope" iconColor={colors.accent} iconBackground={colors.accentWash} title="Add your primary email account" subtitle="The account that can reset all the others" href={{ pathname: '/account-form', params: { category: 'email' } }} />
            <ListRow icon="shield.alert" iconColor={colors.accent} iconBackground={colors.accentWash} title="Check an email for breaches" subtitle="Only the address is sent — never a password" href="/exposure" />
            <ListRow icon="hand" iconColor={colors.accent} iconBackground={colors.accentWash} title="Run the privacy audit" subtitle="Eight iPhone settings, about three minutes" href="/checklist/privacy" last />
          </ListGroup>
        </Section>
      )}

      {/* ── Priority actions ── */}
      {!empty && (
        <Section
          title="Priority actions"
          action={a.open.length > 0 ? { label: `All ${a.open.length}`, onPress: () => router.push('/recommendations') } : undefined}
        >
          {priority.length ? (
            priority.map((r) => <RecommendationCard key={r.id} rec={r} compact />)
          ) : (
            <Card>
              <Row gap={space.md}>
                <IconBadge name="check.circle" color={colors.success} background={colors.successWash} />
                <View style={{ flex: 1 }}>
                  <Text variant="headline">No open security issues</Text>
                  <Text variant="footnote" tone="textSecondary">
                    {a.gaps.length
                      ? `${a.gaps.length} item${a.gaps.length === 1 ? '' : 's'} still need information to complete your assessment.`
                      : 'Everything you have assessed meets SENTINEL’s recommendations.'}
                  </Text>
                </View>
              </Row>
            </Card>
          )}
        </Section>
      )}

      {/* ── Category overview ── */}
      <Section title="Overview">
        <View style={{ gap: space.sm }}>
          {CATEGORY_ORDER.map((id) => {
            const c = a.categories.find((x) => x.id === id)!;
            const meta = CATEGORY_META[id];
            const issues = a.findings.filter((f) => f.category === id).length;
            return (
              <Card key={id} onPress={() => router.push(CATEGORY_ROUTE[id])} accessibilityLabel={`${meta.label}. ${c.score === null ? 'Not assessed' : `${Math.round(c.score)} out of 100`}. ${issues} open issues.`}>
                <Row gap={space.md}>
                  <IconBadge name={iconFor(meta.icon)} color={colors.textSecondary} background={colors.fill} size={34} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text variant="subhead" weight="600">
                        {meta.label}
                      </Text>
                      <Text variant="subhead" weight="600" tabular style={{ color: scoreColor(colors, c.score === null ? null : Math.round(c.score)) }}>
                        {c.score === null ? '—' : Math.round(c.score)}
                      </Text>
                    </Row>
                    <Meter value={c.score === null ? null : c.score} />
                    <Text variant="caption" tone="textSecondary">
                      {c.total === 0
                        ? 'Not assessed yet'
                        : `${issues ? `${issues} open issue${issues === 1 ? '' : 's'} · ` : ''}${c.assessed} of ${c.total} checks answered`}
                    </Text>
                  </View>
                </Row>
              </Card>
            );
          })}
        </View>
      </Section>

      {/* ── Assistant & tools ── */}
      <Section title="Intelligence & tools">
        <Row gap={space.sm} align="stretch">
          <Card style={{ flex: 1 }} onPress={() => router.push('/assistant')} accessibilityLabel="Ask Sentinel Intelligence">
            <IconBadge name="sparkles" color={colors.accent} background={colors.accentWash} size={34} />
            <Text variant="subhead" weight="600" style={{ marginTop: space.md }}>
              Ask Sentinel
            </Text>
            <Text variant="caption" tone="textSecondary">
              Explanations grounded in your data
            </Text>
          </Card>
          <Card style={{ flex: 1 }} onPress={() => router.push('/tools')} accessibilityLabel="Security tools">
            <IconBadge name="tools" color={colors.accent} background={colors.accentWash} size={34} />
            <Text variant="subhead" weight="600" style={{ marginTop: space.md }}>
              Security tools
            </Text>
            <Text variant="caption" tone="textSecondary">
              Passphrases, links, messages, plans
            </Text>
          </Card>
        </Row>
      </Section>

      {/* ── Recent activity ── */}
      <Section title="Recent activity" action={ws.activity.length ? { label: 'Timeline', onPress: () => router.push('/progress') } : undefined}>
        {ws.activity.length ? (
          <ListGroup>
            {ws.activity.slice(0, 4).map((e, i, arr) => (
              <ListRow key={e.id} title={e.title} subtitle={[e.detail, relativeTime(e.at)].filter(Boolean).join(' · ')} last={i === arr.length - 1} />
            ))}
          </ListGroup>
        ) : (
          <Text variant="footnote" tone="textSecondary">
            Changes you make will appear here.
          </Text>
        )}
      </Section>
    </Screen>
  );
}

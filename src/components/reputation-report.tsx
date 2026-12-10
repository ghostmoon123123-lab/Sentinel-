import { View } from 'react-native';

import { Card, EvidenceBadge, Icon, Row, Section, Text } from '@/components/ui';
import { shortDate } from '@/lib/dates';
import type { ReputationReport, SignalLevel } from '@/services/domain-intel';
import { space, useColors, type Palette } from '@/theme';

function levelStyle(colors: Palette, level: SignalLevel) {
  switch (level) {
    case 'danger':
      return { color: colors.danger, icon: 'shield.alert.fill' as const, label: 'Warning sign' };
    case 'warning':
      return { color: colors.warning, icon: 'warning' as const, label: 'Caution' };
    case 'info':
      return { color: colors.info, icon: 'info' as const, label: 'Note' };
    default:
      return { color: colors.success, icon: 'check.circle' as const, label: 'Reassuring' };
  }
}

export function ReputationReportView({ report }: { report: ReputationReport }) {
  const colors = useColors();
  const tone = report.verdict.level === 'high-risk' ? colors.danger : report.verdict.level === 'caution' ? colors.warning : colors.success;
  const wash = report.verdict.level === 'high-risk' ? colors.dangerWash : report.verdict.level === 'caution' ? colors.warningWash : colors.successWash;
  return (
    <View>
      <Card tint={wash} style={{ borderColor: tone }}>
        <Row gap={space.md}>
          <Icon name={report.verdict.level === 'no-signals' ? 'shield.check.fill' : 'shield.alert.fill'} size={30} color={tone} />
          <View style={{ flex: 1 }}>
            <Text variant="headline" style={{ color: tone }}>
              {report.verdict.title}
            </Text>
            <Text variant="footnote" tone="textSecondary">
              {report.host}
              {report.domain !== report.host ? ` · registered domain ${report.domain}` : ''}
            </Text>
          </View>
        </Row>
        <Text variant="footnote" style={{ marginTop: space.md }}>
          {report.verdict.detail}
        </Text>
      </Card>

      <Section title="Signals">
        {report.signals.length ? (
          <View style={{ gap: space.sm }}>
            {report.signals.map((s) => {
              const st = levelStyle(colors, s.level);
              return (
                <Card key={s.id}>
                  <Row align="flex-start" gap={space.md}>
                    <Icon name={st.icon} size={18} color={st.color} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text variant="subhead" weight="600">
                        {s.title}
                      </Text>
                      <Text variant="footnote" tone="textSecondary">
                        {s.detail}
                      </Text>
                      <Row gap={space.xs} style={{ marginTop: 2, flexWrap: 'wrap' }}>
                        <EvidenceBadge source={s.source} />
                        <Text variant="caption" tone="textTertiary">
                          {s.provider}
                        </Text>
                      </Row>
                    </View>
                  </Row>
                </Card>
              );
            })}
          </View>
        ) : (
          <Text variant="footnote" tone="textSecondary">
            No signals were raised.
          </Text>
        )}
      </Section>

      <Section title="Checks performed">
        <Card>
          {report.checks.map((c, i) => (
            <Row key={c.name} gap={space.sm} align="flex-start" style={{ marginBottom: i < report.checks.length - 1 ? space.md : 0 }}>
              <Icon
                name={c.status === 'done' ? 'check.circle' : c.status === 'failed' ? 'close.circle' : 'minus'}
                size={16}
                color={c.status === 'done' ? colors.success : c.status === 'failed' ? colors.danger : colors.textTertiary}
                style={{ marginTop: 2 }}
              />
              <View style={{ flex: 1 }}>
                <Text variant="subhead">{c.name}</Text>
                <Text variant="caption" tone="textTertiary">
                  {c.provider}
                  {c.status !== 'done' ? ` · ${c.status === 'failed' ? 'Failed' : 'Not run'}` : ''}
                  {c.note ? ` — ${c.note}` : ''}
                </Text>
              </View>
            </Row>
          ))}
        </Card>
        <Text variant="caption" tone="textTertiary" style={{ marginTop: space.sm }}>
          Checked {shortDate(report.checkedAt)}. SENTINEL never visits the site itself, and never labels a site as “safe”.
        </Text>
      </Section>
    </View>
  );
}


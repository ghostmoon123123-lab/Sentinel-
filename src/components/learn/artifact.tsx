import { Platform, View } from 'react-native';

import { Icon, Row, Text } from '@/components/ui';
import type { Artifact } from '@/data/scenarios';
import { radius, space, useColors } from '@/theme';

/** Renders a simulated message. Links are plain text and can never be opened. */
export function ArtifactView({ artifact }: { artifact: Artifact }) {
  const colors = useColors();
  const frame = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden' as const,
  };

  switch (artifact.kind) {
    case 'sms':
    case 'dm':
      return (
        <View style={[frame, { padding: space.lg }]} accessible accessibilityLabel={`Simulated message from ${artifact.kind === 'sms' ? artifact.sender : artifact.name}: ${artifact.body}`}>
          <Row gap={space.sm} style={{ marginBottom: space.md }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.fillStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="person" size={18} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="subhead" weight="600" numberOfLines={1}>
                {artifact.kind === 'sms' ? artifact.sender : artifact.name}
              </Text>
              <Text variant="caption" tone="textTertiary">
                {artifact.kind === 'dm' ? `${artifact.app} · ` : 'Text message · '}
                {artifact.time}
              </Text>
            </View>
          </Row>
          <View style={{ alignSelf: 'flex-start', maxWidth: '92%', backgroundColor: colors.fill, borderRadius: 18, borderBottomLeftRadius: 6, paddingHorizontal: space.md, paddingVertical: space.sm + 2 }}>
            <Text variant="body" selectable>
              {artifact.body}
            </Text>
          </View>
        </View>
      );
    case 'email':
      return (
        <View style={frame} accessible accessibilityLabel={`Simulated email from ${artifact.fromName}, address ${artifact.fromAddress}. Subject: ${artifact.subject}. ${artifact.body}${artifact.linkUrl ? ` Link: ${artifact.linkText} pointing to ${artifact.linkUrl}` : ''}`}>
          <View style={{ padding: space.lg, borderBottomWidth: 1, borderBottomColor: colors.separator, gap: 2 }}>
            <Row>
              <Text variant="subhead" weight="600" style={{ flex: 1 }} numberOfLines={1}>
                {artifact.fromName}
              </Text>
              <Text variant="caption" tone="textTertiary">
                {artifact.time}
              </Text>
            </Row>
            <Text variant="caption" tone="textSecondary" selectable>
              {'<'}
              {artifact.fromAddress}
              {'>'}
            </Text>
            <Text variant="headline" style={{ marginTop: space.xs }}>
              {artifact.subject}
            </Text>
          </View>
          <View style={{ padding: space.lg, gap: space.md }}>
            <Text variant="body">{artifact.body}</Text>
            {artifact.linkText && (
              <View>
                <View style={{ alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
                  <Text variant="subhead" weight="600" tone="textInverse">
                    {artifact.linkText}
                  </Text>
                </View>
                <Row gap={4} style={{ marginTop: space.sm }}>
                  <Icon name="link" size={12} color={colors.textTertiary} />
                  <Text variant="caption" tone="textSecondary" selectable style={{ flex: 1 }}>
                    Link goes to: {artifact.linkUrl}
                  </Text>
                </Row>
              </View>
            )}
          </View>
        </View>
      );
    case 'call':
      return (
        <View style={[frame, { padding: space.lg, gap: space.md }]}>
          <Row gap={space.md}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.successWash, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="message" size={20} color={colors.success} />
            </View>
            <View>
              <Text variant="caption" tone="textSecondary">
                Incoming call · simulated
              </Text>
              <Text variant="headline">{artifact.caller}</Text>
            </View>
          </Row>
          {artifact.lines.map((l) => (
            <Text key={l} variant="body" style={{ fontStyle: 'italic' }}>
              {l}
            </Text>
          ))}
        </View>
      );
    case 'url':
      return (
        <View style={[frame, { padding: space.lg, gap: space.md }]}>
          <Text variant="footnote" tone="textSecondary">
            {artifact.context}
          </Text>
          <View style={{ backgroundColor: colors.fill, borderRadius: radius.md, padding: space.md, flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <Icon name="lock" size={14} color={colors.textSecondary} />
            <Text variant="callout" selectable style={{ flex: 1, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}>
              {artifact.url}
            </Text>
          </View>
        </View>
      );
  }
}

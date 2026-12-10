import { View } from 'react-native';

import { Row, Text } from '@/components/ui';
import { space } from '@/theme';

/** Renders **bold** spans inside a line. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} variant="body" weight="600">
            {p.slice(2, -2)}
          </Text>
        ) : (
          p.replace(/`([^`]+)`/g, '$1')
        ),
      )}
    </>
  );
}

/**
 * Minimal, safe Markdown-like renderer for assistant replies: paragraphs,
 * headings (#), bullets (-, *, •), numbered lists and **bold**. No links or
 * HTML are interpreted.
 */
export function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/);
  return (
    <View style={{ gap: space.sm }}>
      {blocks.map((block, bi) => {
        const lines = block.split('\n').filter((l) => l.trim());
        return (
          <View key={bi} style={{ gap: 4 }}>
            {lines.map((line, li) => {
              const heading = /^#{1,4}\s+(.*)$/.exec(line);
              if (heading)
                return (
                  <Text key={li} variant="headline">
                    {heading[1].replace(/\*\*/g, '')}
                  </Text>
                );
              const bullet = /^\s*(?:[-*•])\s+(.*)$/.exec(line);
              const num = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
              if (bullet || num)
                return (
                  <Row key={li} align="flex-start" gap={space.sm}>
                    <Text variant="body" tone="textSecondary" style={{ minWidth: 14 }}>
                      {num ? `${num[1]}.` : '•'}
                    </Text>
                    <Text variant="body" style={{ flex: 1 }}>
                      <Inline text={(bullet ? bullet[1] : num![2]) ?? ''} />
                    </Text>
                  </Row>
                );
              return (
                <Text key={li} variant="body">
                  <Inline text={line} />
                </Text>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

import type { Href } from 'expo-router';

import { ListGroup, ListRow, Screen, Section, type IconName } from '@/components/ui';
import { useColors } from '@/theme';

type Tool = { title: string; subtitle: string; icon: IconName; href: Href };

const GROUPS: { title: string; footer?: string; tools: Tool[] }[] = [
  {
    title: 'Passwords & sign-in',
    footer: 'Passwords you test are evaluated on this device only and are never stored or sent.',
    tools: [
      { title: 'Passphrase generator', subtitle: 'Strong, memorable passphrases from a cryptographically secure generator', icon: 'dice', href: '/tools/passphrase' },
      { title: 'Password strength', subtitle: 'Learn what makes a password guessable', icon: 'key', href: '/tools/password' },
      { title: 'Two-step planner', subtitle: 'Plan 2FA and passkeys across your accounts', icon: 'lock', href: '/tools/two-factor' },
    ],
  },
  {
    title: 'Check something suspicious',
    tools: [
      { title: 'Message analyzer', subtitle: 'Paste a text or email to see its warning signs', icon: 'message.alert', href: '/tools/phishing' },
      { title: 'Website check', subtitle: 'Reputation, registration age and look-alike signals', icon: 'globe', href: '/exposure/website' },
      { title: 'Email domain check', subtitle: 'SPF, DMARC and DNSSEC protections for a domain', icon: 'envelope.shield', href: '/tools/email-domain' },
    ],
  },
  {
    title: 'Plan & prepare',
    tools: [
      { title: 'Action plan', subtitle: 'Your personal to-do list for security', icon: 'checklist', href: '/tools/plan' },
      { title: 'Email security checklist', subtitle: 'Protect the account that resets all the others', icon: 'envelope', href: '/checklist/email-security' },
      { title: 'Privacy settings audit', subtitle: 'iPhone and account privacy settings', icon: 'hand', href: '/checklist/privacy' },
      { title: 'Incident preparation', subtitle: 'Be ready before something goes wrong', icon: 'cross.case', href: '/checklist/incident' },
      { title: 'Digital footprint', subtitle: 'Reduce what is public about you', icon: 'person.search', href: '/checklist/footprint' },
    ],
  },
];

export default function ToolsScreen() {
  const colors = useColors();
  return (
    <Screen>
      {GROUPS.map((g) => (
        <Section key={g.title} title={g.title}>
          <ListGroup footer={g.footer}>
            {g.tools.map((t, i) => (
              <ListRow key={t.title} title={t.title} subtitle={t.subtitle} icon={t.icon} iconColor={colors.accent} iconBackground={colors.accentWash} href={t.href} last={i === g.tools.length - 1} />
            ))}
          </ListGroup>
        </Section>
      ))}
    </Screen>
  );
}

import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { useColors } from '@/theme';

/**
 * Semantic icon registry. iOS renders SF Symbols; Android and web render the
 * matching Material Symbol so development previews remain readable.
 */
const ICONS = {
  home: { ios: 'house', md: 'home' },
  'home.fill': { ios: 'house.fill', md: 'home' },
  shield: { ios: 'shield.lefthalf.filled', md: 'shield' },
  'shield.check': { ios: 'checkmark.shield', md: 'verified_user' },
  'shield.check.fill': { ios: 'checkmark.shield.fill', md: 'verified_user' },
  'shield.alert': { ios: 'exclamationmark.shield', md: 'gpp_maybe' },
  'shield.alert.fill': { ios: 'exclamationmark.shield.fill', md: 'gpp_maybe' },
  warning: { ios: 'exclamationmark.triangle.fill', md: 'warning' },
  accounts: { ios: 'person.crop.circle.badge.checkmark', md: 'how_to_reg' },
  person: { ios: 'person.crop.circle', md: 'account_circle' },
  people: { ios: 'person.2', md: 'group' },
  iphone: { ios: 'iphone', md: 'smartphone' },
  ipad: { ios: 'ipad', md: 'tablet' },
  laptopcomputer: { ios: 'laptopcomputer', md: 'laptop' },
  desktopcomputer: { ios: 'desktopcomputer', md: 'desktop_windows' },
  applewatch: { ios: 'applewatch', md: 'watch' },
  appletv: { ios: 'appletv', md: 'tv' },
  'wifi.router': { ios: 'wifi.router', md: 'router' },
  cpu: { ios: 'cpu', md: 'memory' },
  envelope: { ios: 'envelope', md: 'mail' },
  'envelope.shield': { ios: 'envelope.badge.shield.half.filled', md: 'mark_email_read' },
  banknote: { ios: 'banknote', md: 'payments' },
  'person.badge.key': { ios: 'person.badge.key', md: 'badge' },
  'bubble.left.and.bubble.right': { ios: 'bubble.left.and.bubble.right', md: 'forum' },
  briefcase: { ios: 'briefcase', md: 'work' },
  bag: { ios: 'bag', md: 'shopping_bag' },
  icloud: { ios: 'icloud', md: 'cloud' },
  'heart.text.square': { ios: 'heart.text.square', md: 'monitor_heart' },
  gamecontroller: { ios: 'gamecontroller', md: 'sports_esports' },
  'square.grid.2x2': { ios: 'square.grid.2x2', md: 'apps' },
  hand: { ios: 'hand.raised', md: 'back_hand' },
  eye: { ios: 'eye', md: 'visibility' },
  'eye.slash': { ios: 'eye.slash', md: 'visibility_off' },
  'cross.case': { ios: 'cross.case', md: 'medical_services' },
  book: { ios: 'book', md: 'menu_book' },
  learn: { ios: 'graduationcap', md: 'school' },
  globe: { ios: 'globe', md: 'language' },
  search: { ios: 'magnifyingglass', md: 'search' },
  plus: { ios: 'plus', md: 'add' },
  'chevron.right': { ios: 'chevron.right', md: 'chevron_right' },
  check: { ios: 'checkmark', md: 'check' },
  'check.circle': { ios: 'checkmark.circle.fill', md: 'check_circle' },
  close: { ios: 'xmark', md: 'close' },
  'close.circle': { ios: 'xmark.circle.fill', md: 'cancel' },
  circle: { ios: 'circle', md: 'radio_button_unchecked' },
  question: { ios: 'questionmark.circle', md: 'help' },
  info: { ios: 'info.circle', md: 'info' },
  sparkles: { ios: 'sparkles', md: 'auto_awesome' },
  key: { ios: 'key', md: 'key' },
  lock: { ios: 'lock', md: 'lock' },
  'lock.fill': { ios: 'lock.fill', md: 'lock' },
  'lock.open': { ios: 'lock.open', md: 'lock_open' },
  faceid: { ios: 'faceid', md: 'face' },
  settings: { ios: 'gearshape', md: 'settings' },
  bell: { ios: 'bell', md: 'notifications' },
  history: { ios: 'clock.arrow.circlepath', md: 'history' },
  trend: { ios: 'chart.line.uptrend.xyaxis', md: 'trending_up' },
  checklist: { ios: 'list.bullet.clipboard', md: 'checklist' },
  tools: { ios: 'wrench.and.screwdriver', md: 'build' },
  dice: { ios: 'dice', md: 'casino' },
  link: { ios: 'link', md: 'link' },
  external: { ios: 'arrow.up.right', md: 'north_east' },
  trash: { ios: 'trash', md: 'delete' },
  share: { ios: 'square.and.arrow.up', md: 'ios_share' },
  copy: { ios: 'doc.on.doc', md: 'content_copy' },
  refresh: { ios: 'arrow.clockwise', md: 'refresh' },
  send: { ios: 'arrow.up', md: 'arrow_upward' },
  message: { ios: 'message', md: 'sms' },
  'message.alert': { ios: 'exclamationmark.bubble', md: 'feedback' },
  bank: { ios: 'building.columns', md: 'account_balance' },
  card: { ios: 'creditcard', md: 'credit_card' },
  calendar: { ios: 'calendar', md: 'calendar_month' },
  flag: { ios: 'flag', md: 'flag' },
  bolt: { ios: 'bolt.shield', md: 'security' },
  network: { ios: 'network', md: 'lan' },
  wifi: { ios: 'wifi', md: 'wifi' },
  bug: { ios: 'ant', md: 'bug_report' },
  moon: { ios: 'moon', md: 'dark_mode' },
  target: { ios: 'scope', md: 'track_changes' },
  archive: { ios: 'archivebox', md: 'inventory_2' },
  more: { ios: 'ellipsis', md: 'more_horiz' },
  sync: { ios: 'arrow.triangle.2.circlepath', md: 'sync' },
  edit: { ios: 'pencil', md: 'edit' },
  star: { ios: 'star', md: 'star' },
  tray: { ios: 'tray', md: 'inbox' },
  'person.search': { ios: 'person.fill.questionmark', md: 'person_search' },
  'doc.search': { ios: 'text.magnifyingglass', md: 'manage_search' },
  up: { ios: 'arrow.up.right', md: 'trending_up' },
  down: { ios: 'arrow.down.right', md: 'trending_down' },
  minus: { ios: 'minus', md: 'remove' },
  play: { ios: 'play.fill', md: 'play_arrow' },
  terminal: { ios: 'chevron.left.forwardslash.chevron.right', md: 'code' },
  server: { ios: 'server.rack', md: 'dns' },
  hourglass: { ios: 'hourglass', md: 'hourglass_empty' },
  bookmark: { ios: 'bookmark', md: 'bookmark' },
  database: { ios: 'cylinder.split.1x2', md: 'database' },
} as const satisfies Record<string, { ios: SymbolViewProps['name'] & string; md: string }>;

export type IconName = keyof typeof ICONS;

/** Map catalog icon strings (SF names) onto registry keys. */
export function iconFor(sf: string): IconName {
  if (sf in ICONS) return sf as IconName;
  const found = (Object.keys(ICONS) as IconName[]).find((k) => ICONS[k].ios === sf);
  return found ?? 'shield';
}

type Props = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  style?: StyleProp<ViewStyle>;
};

export function Icon({ name, size = 20, color, weight = 'regular', style }: Props) {
  const colors = useColors();
  const def = ICONS[name];
  return (
    <SymbolView
      name={{ ios: def.ios, android: def.md as never, web: def.md as never }}
      size={size}
      tintColor={color ?? colors.text}
      weight={weight}
      type="monochrome"
      style={[{ width: size, height: size }, style]}
    />
  );
}

import { twoFactorInfo } from '@/data/catalog';
import type { Account } from '@/store/types';
import { type Palette } from '@/theme';

/** One-line protection status for an account, with a tone that matches the engine's view. */
export function accountStatus(a: Account, colors: Palette): { text: string; color: string; issues: number } {
  const issues: string[] = [];
  if (a.twoFactor === 'none') issues.push('No two-step');
  else if ((a.twoFactor === 'sms' || a.twoFactor === 'email') && a.importance !== 'standard') issues.push(`${twoFactorInfo[a.twoFactor].short} codes`);
  if (a.passwordManager === 'no') issues.push('Password not managed');
  if (a.recovery === 'no') issues.push('Recovery outdated');
  const unknown = [a.twoFactor === 'unknown', a.passwordManager === 'unknown', a.recovery === 'unknown'].filter(Boolean).length;
  if (issues.length) return { text: issues.join(' · '), color: a.twoFactor === 'none' && a.importance !== 'standard' ? colors.danger : colors.warning, issues: issues.length };
  if (unknown) return { text: `${unknown} item${unknown === 1 ? '' : 's'} not assessed`, color: colors.textTertiary, issues: 0 };
  return { text: `Protected · ${twoFactorInfo[a.twoFactor].short}`, color: colors.success, issues: 0 };
}

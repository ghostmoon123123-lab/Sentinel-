/**
 * Unit tests for SENTINEL's pure logic: scoring engine, password estimator,
 * message analyzer and offline guidance. Run with `npm test`.
 * (No test framework needed — plain assertions keep the toolchain small.)
 */
import assert from 'node:assert/strict';

import { assess } from '@/engine';
import { compareVersions } from '@/engine/checks/devices';
import { answerOffline } from '@/lib/guidance';
import { analyseMessage } from '@/lib/message-analyzer';
import { estimateStrength } from '@/lib/password-strength';
import { emptyWorkspace } from '@/store/defaults';
import type { Account, Device, EmailMonitor, WorkspaceData } from '@/store/types';

let passed = 0;
const failures: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  ✗ ${name}\n    ${(e as Error).message.split('\n').join('\n    ')}`);
  }
}

const NOW = Date.parse('2026-06-01T12:00:00Z');
const iso = (daysAgo: number) => new Date(NOW - daysAgo * 86_400_000).toISOString();

function account(p: Partial<Account> = {}): Account {
  return {
    id: p.id ?? `a${Math.random().toString(36).slice(2, 8)}`,
    service: 'Mail',
    category: 'email',
    login: 'me@example.com',
    importance: 'critical',
    twoFactor: 'passkey',
    passwordManager: 'yes',
    recovery: 'yes',
    lastReviewedAt: iso(10),
    createdAt: iso(30),
    updatedAt: iso(30),
    ...p,
  };
}

function device(p: Partial<Device> = {}): Device {
  const yes = { value: 'yes' as const, answeredAt: iso(5) };
  return {
    id: p.id ?? 'd1',
    name: 'Laptop',
    kind: 'laptop',
    platform: 'macos',
    controls: { 'os-updated': yes, 'auto-updates': yes, 'screen-lock': yes, encryption: yes, 'find-my': yes, backups: yes, firewall: yes },
    createdAt: iso(30),
    updatedAt: iso(30),
    ...p,
  };
}

const ws = (p: Partial<WorkspaceData>): WorkspaceData => ({ ...emptyWorkspace(), ...p });

console.log('\nScoring engine');

test('empty workspace has no score and no findings', () => {
  const a = assess(emptyWorkspace(), NOW);
  assert.equal(a.score, null);
  assert.equal(a.band.id, 'none');
  assert.equal(a.findings.length, 0);
  assert.ok(a.gaps.length > 0, 'expected setup gaps');
});

test('fully protected critical account scores 100 in accounts', () => {
  const a = assess(ws({ accounts: [account()] }), NOW);
  const cat = a.categories.find((c) => c.id === 'accounts')!;
  assert.equal(Math.round(cat.score!), 100);
  assert.equal(a.findings.filter((f) => f.category === 'accounts').length, 0);
});

test('missing 2FA on a critical account is a high-severity finding', () => {
  const acc = account({ twoFactor: 'none' });
  const a = assess(ws({ accounts: [acc] }), NOW);
  const f = a.findings.find((r) => r.id === `acct:${acc.id}:2fa-missing`);
  assert.ok(f, 'finding exists');
  assert.equal(f!.severity, 'high');
  assert.ok(f!.impact > 0);
});

test('SMS 2FA earns partial credit, below authenticator and passkey', () => {
  const score = (m: Account['twoFactor']) => assess(ws({ accounts: [account({ twoFactor: m })] }), NOW).categories[0].score!;
  assert.ok(score('none') < score('sms'));
  assert.ok(score('sms') < score('authenticator'));
  assert.ok(score('authenticator') < score('passkey'));
});

test('"Not sure" answers do not lower the score, only coverage', () => {
  const known = assess(ws({ accounts: [account()] }), NOW);
  const unsure = assess(ws({ accounts: [account({ twoFactor: 'unknown', recovery: 'unknown' })] }), NOW);
  assert.equal(Math.round(unsure.categories[0].score!), Math.round(known.categories[0].score!));
  assert.ok(unsure.coverage < known.coverage);
});

test('important accounts weigh more than standard ones', () => {
  const weakCritical = assess(ws({ accounts: [account({ id: 'c', twoFactor: 'none' }), account({ id: 's', importance: 'standard', category: 'shopping' })] }), NOW);
  const weakStandard = assess(ws({ accounts: [account({ id: 'c' }), account({ id: 's', importance: 'standard', category: 'shopping', twoFactor: 'none' })] }), NOW);
  assert.ok(weakCritical.categories[0].score! < weakStandard.categories[0].score!);
});

test('category weights are redistributed when categories have no data', () => {
  const a = assess(ws({ devices: [device({ controls: { 'os-updated': { value: 'no', answeredAt: iso(1) }, 'screen-lock': { value: 'yes', answeredAt: iso(1) } } })] }), NOW);
  const dev = a.categories.find((c) => c.id === 'devices')!;
  assert.ok(dev.score !== null);
  assert.equal(Math.round(a.score!), Math.round(dev.score!));
});

test('password-exposing breach + no 2FA on that login escalates to critical', () => {
  const email: EmailMonitor = {
    id: 'e1',
    email: 'me@example.com',
    lastCheckedAt: iso(2),
    lastSource: 'xposedornot',
    breaches: [{ name: 'ExampleCorp', date: '2025-03-01', dataClasses: ['Email addresses', 'Passwords'] }],
    addressed: {},
    createdAt: iso(20),
  };
  const acc = account({ twoFactor: 'none', login: 'me@example.com' });
  const a = assess(ws({ accounts: [acc], emails: [email] }), NOW);
  assert.equal(a.findings.find((r) => r.id === `acct:${acc.id}:2fa-missing`)?.severity, 'critical');
  assert.ok(a.findings.some((r) => r.category === 'exposure'));
});

test('addressing a breach improves the exposure score', () => {
  const base: EmailMonitor = { id: 'e1', email: 'me@example.com', lastCheckedAt: iso(2), lastSource: 'xposedornot', breaches: [{ name: 'X', date: '2024-01-01', dataClasses: ['Passwords'] }], addressed: {}, createdAt: iso(20) };
  const before = assess(ws({ emails: [base] }), NOW).categories.find((c) => c.id === 'exposure')!.score!;
  const after = assess(ws({ emails: [{ ...base, addressed: { X: iso(1) } }] }), NOW).categories.find((c) => c.id === 'exposure')!.score!;
  assert.ok(after > before, `${after} > ${before}`);
});

test('a clean breach result does not generate findings', () => {
  const a = assess(ws({ emails: [{ id: 'e', email: 'x@example.com', lastCheckedAt: iso(1), lastSource: 'xposedornot', breaches: null, addressed: {}, createdAt: iso(1) }] }), NOW);
  assert.equal(a.findings.filter((f) => f.category === 'exposure').length, 0);
});

test('lessons and practice never change the score', () => {
  const w = ws({ accounts: [account({ twoFactor: 'sms' })] });
  const learned = { ...w, learn: { completedLessons: { phishing: iso(1), passwords: iso(1) }, scenarioResults: { 'parcel-sms': { correct: 5, total: 5, completedAt: iso(1) } } } };
  assert.equal(assess(w, NOW).score, assess(learned, NOW).score);
});

test('dismissed recommendations leave the open list', () => {
  const acc = account({ twoFactor: 'none' });
  const id = `acct:${acc.id}:2fa-missing`;
  const a = assess(ws({ accounts: [acc], overrides: { [id]: { status: 'dismissed', at: iso(0) } } }), NOW);
  assert.ok(!a.open.some((r) => r.id === id));
});

test('recommendation ids are unique', () => {
  const a = assess(ws({ accounts: [account({ id: 'x', twoFactor: 'none' }), account({ id: 'y', twoFactor: 'sms', passwordManager: 'no' })], devices: [device({ controls: {} })] }), NOW);
  const ids = a.recommendations.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every recommendation carries evidence, confidence and an action', () => {
  const a = assess(ws({ accounts: [account({ twoFactor: 'none', recovery: 'no' })], devices: [device({ controls: { 'os-updated': { value: 'no', answeredAt: iso(1) } } })] }), NOW);
  for (const r of a.recommendations) {
    assert.ok(r.evidence?.source && r.evidence.detail, `${r.id} evidence`);
    assert.ok(r.confidence, `${r.id} confidence`);
    assert.ok(r.action?.label, `${r.id} action`);
  }
});

test('a score from very little data is labelled an early estimate', () => {
  const a = assess(ws({ checklists: { ...emptyWorkspace().checklists, privacy: { 'app-tracking': { value: 'yes', answeredAt: iso(1) } } } }), NOW);
  assert.equal(a.score, 100);
  assert.equal(a.preliminary, true);
  assert.equal(a.band.label, 'Early estimate');
});

test('a well-covered assessment gets a real band', () => {
  const a = assess(ws({ accounts: [account({ id: '1' }), account({ id: '2', service: 'Bank', category: 'finance' }), account({ id: '3', service: 'Apple', category: 'identity' })], devices: [device()] }), NOW);
  assert.equal(a.preliminary, false);
  assert.notEqual(a.band.label, 'Early estimate');
});

test('compareVersions orders OS versions numerically', () => {
  assert.equal(compareVersions('18.10', '18.9'), 1);
  assert.equal(compareVersions('18.0', '18'), 0);
  assert.equal(compareVersions('17.6.1', '18.0'), -1);
});

console.log('\nPassword strength (on-device)');

test('common passwords are very weak', () => {
  for (const p of ['password', 'P@ssw0rd!', 'qwerty123', 'iloveyou']) assert.equal(estimateStrength(p).level, 0, p);
});
test('random passphrases are strong', () => {
  assert.ok(estimateStrength('rapid-ostrich-glimmer-cabbage-moped').level >= 3);
});
test('word + year + symbol patterns are weak', () => {
  assert.ok(estimateStrength('Summer2024!').level <= 1);
});

console.log('\nMessage analyzer');

test('delivery-fee smish is flagged high', () => {
  assert.equal(analyseMessage('Your parcel could not be delivered due to an unpaid customs fee of £1.45. Pay within 12 hours: https://parcelway-redelivery.help/p/8KD2').level, 'high');
});
test('a genuine OTP that says "don’t share" is not flagged', () => {
  assert.equal(analyseMessage('382 914 is your Contoso verification code. Don’t share this code with anyone; our staff will never ask for it.').level, 'none');
});
test('code-forwarding request is flagged', () => {
  assert.equal(analyseMessage('Hi, we sent a code by mistake to your number, could you please send it back?').level, 'high');
});
test('ordinary message has no signals', () => {
  assert.equal(analyseMessage('Running 10 min late for lunch, grab us a table?').signals.length, 0);
});

console.log('\nOffline guidance');

test('priority question returns the top open finding', () => {
  const acc = account({ twoFactor: 'none' });
  const w = ws({ accounts: [acc] });
  const g = answerOffline('What should I do first?', { ws: w, a: assess(w, NOW) });
  assert.equal(g.topic, 'What to do first');
  assert.ok(g.text.includes('two-step') || g.text.toLowerCase().includes('2fa') || g.facts.length > 0);
});
test('unknown questions get an honest fallback', () => {
  const w = emptyWorkspace();
  assert.equal(answerOffline('What is the capital of France?', { ws: w, a: assess(w, NOW) }).topic, 'none');
});
test('virus question explains iOS sandboxing honestly', () => {
  const w = emptyWorkspace();
  assert.match(answerOffline('Can you scan my phone for viruses?', { ws: w, a: assess(w, NOW) }).text, /cannot inspect other apps/);
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);

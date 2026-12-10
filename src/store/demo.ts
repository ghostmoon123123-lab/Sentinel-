/**
 * Demonstration workspace. Everything here is fictional sample data used only
 * when the user explicitly opens the demo; the UI shows a persistent banner
 * while it is active, and it never mixes with the user's own data.
 */
import { assess } from '@/engine';
import { snapshotOf } from '@/engine/history';

import { emptyWorkspace } from './defaults';
import type { Account, Device, EmailMonitor, WorkspaceData } from './types';

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();

function accounts(): Account[] {
  const base = { createdAt: ago(62), updatedAt: ago(2) };
  return [
    { ...base, id: 'demo-acct-mail', service: 'Gmail', category: 'email', login: 'alex.rivera@example.com', importance: 'critical', twoFactor: 'authenticator', passwordManager: 'yes', recovery: 'yes', lastReviewedAt: ago(20) },
    { ...base, id: 'demo-acct-apple', service: 'Apple Account', category: 'identity', login: 'alex.rivera@example.com', importance: 'critical', twoFactor: 'passkey', passwordManager: 'yes', recovery: 'no', lastReviewedAt: ago(20) },
    { ...base, id: 'demo-acct-bank', service: 'Northwind Bank', category: 'finance', importance: 'critical', twoFactor: 'sms', passwordManager: 'yes', recovery: 'yes', lastReviewedAt: ago(400) },
    { ...base, id: 'demo-acct-insta', service: 'Instagram', category: 'social', login: 'alex.rivera@example.com', importance: 'high', twoFactor: 'none', passwordManager: 'no', recovery: 'unknown' },
    { ...base, id: 'demo-acct-work', service: 'Work (Microsoft 365)', category: 'work', importance: 'high', twoFactor: 'authenticator', passwordManager: 'yes', recovery: 'yes', lastReviewedAt: ago(90) },
    { ...base, id: 'demo-acct-shop', service: 'Online marketplace', category: 'shopping', importance: 'standard', twoFactor: 'none', passwordManager: 'no', recovery: 'yes' },
  ];
}

function devices(): Device[] {
  const at = ago(30);
  const yes = { value: 'yes' as const, answeredAt: at };
  const no = { value: 'no' as const, answeredAt: at };
  return [
    {
      id: 'demo-dev-phone', name: 'Alex’s iPhone', kind: 'phone', platform: 'ios', osVersion: '26.1', model: 'iPhone 16',
      controls: { 'os-updated': yes, 'auto-updates': yes, 'screen-lock': yes, encryption: yes, 'find-my': yes, backups: yes },
      createdAt: ago(60), updatedAt: at,
    },
    {
      id: 'demo-dev-laptop', name: 'MacBook Air', kind: 'laptop', platform: 'macos', osVersion: '15.4', model: 'MacBook Air (M2)',
      controls: { 'os-updated': no, 'auto-updates': no, 'screen-lock': yes, encryption: yes, 'find-my': yes, backups: no },
      createdAt: ago(60), updatedAt: at,
    },
    {
      id: 'demo-dev-router', name: 'Home Wi-Fi router', kind: 'router', platform: 'other',
      controls: { 'router-admin-password': yes, 'router-wpa3': yes },
      createdAt: ago(45), updatedAt: at,
    },
  ];
}

function emails(): EmailMonitor[] {
  return [
    {
      id: 'demo-mail-1',
      email: 'alex.rivera@example.com',
      label: 'Personal',
      lastCheckedAt: ago(12),
      lastSource: 'sample',
      createdAt: ago(60),
      addressed: { 'Sample Forum 2019': ago(40) },
      breaches: [
        {
          name: 'Sample Fitness App 2024',
          domain: 'fitness.example',
          date: '2024',
          dataClasses: ['Email addresses', 'Passwords', 'Usernames'],
          records: 2_400_000,
          description: 'Fictional breach used for demonstration. A fitness tracking service exposed accounts with weakly hashed passwords.',
          verified: true,
          passwordRisk: 'easytocrack',
        },
        {
          name: 'Sample Retailer 2022',
          domain: 'retailer.example',
          date: '2022',
          dataClasses: ['Email addresses', 'Names', 'Phone numbers', 'Physical addresses'],
          records: 9_100_000,
          description: 'Fictional breach used for demonstration. Customer contact details were scraped from an exposed database.',
          verified: true,
        },
        {
          name: 'Sample Forum 2019',
          domain: 'forum.example',
          date: '2019',
          dataClasses: ['Email addresses', 'Passwords', 'IP addresses'],
          records: 600_000,
          description: 'Fictional breach used for demonstration.',
          verified: true,
          passwordRisk: 'plaintext',
        },
      ],
    },
  ];
}

export function buildDemoWorkspace(): WorkspaceData {
  const ws: WorkspaceData = {
    ...emptyWorkspace(),
    accounts: accounts(),
    devices: devices(),
    emails: emails(),
    checklists: {
      privacy: {
        'app-tracking': { value: 'yes', answeredAt: ago(25) },
        'location-review': { value: 'yes', answeredAt: ago(25) },
        'fraud-warning': { value: 'yes', answeredAt: ago(25) },
        'lock-screen': { value: 'no', answeredAt: ago(25) },
        'stolen-device': { value: 'no', answeredAt: ago(25) },
      },
      'email-security': {
        'strong-2fa': { value: 'yes', answeredAt: ago(20) },
        forwarding: { value: 'yes', answeredAt: ago(20) },
        'unique-password': { value: 'yes', answeredAt: ago(20) },
        sessions: { value: 'no', answeredAt: ago(20) },
      },
      incident: { 'carrier-pin': { value: 'no', answeredAt: ago(15) } },
      footprint: {},
    },
    learn: {
      completedLessons: { phishing: ago(10), passwords: ago(8) },
      scenarioResults: { 'parcel-sms': { correct: 4, total: 5, completedAt: ago(9) } },
    },
    plan: [
      { id: 'demo-plan-1', title: 'Update MacBook Air to the latest macOS', due: ago(-3), createdAt: ago(4) },
      { id: 'demo-plan-2', title: 'Replace SMS codes on Northwind Bank', due: ago(-10), createdAt: ago(4) },
      { id: 'demo-plan-3', title: 'Save Gmail backup codes in password manager', doneAt: ago(6), createdAt: ago(12) },
    ],
  };

  // Build a believable history by replaying an earlier, weaker state.
  const stages: { days: number; mutate: (w: WorkspaceData) => WorkspaceData }[] = [
    {
      days: 58,
      mutate: (w) => ({
        ...w,
        accounts: w.accounts.map((a) =>
          a.id === 'demo-acct-mail' ? { ...a, twoFactor: 'sms' } : a.id === 'demo-acct-apple' ? { ...a, twoFactor: 'sms' } : a,
        ),
        emails: w.emails.map((e) => ({ ...e, addressed: {} })),
        checklists: { ...w.checklists, privacy: {}, 'email-security': {} },
      }),
    },
    {
      days: 40,
      mutate: (w) => ({
        ...w,
        accounts: w.accounts.map((a) => (a.id === 'demo-acct-apple' ? { ...a, twoFactor: 'sms' } : a)),
        checklists: { ...w.checklists, privacy: {} },
      }),
    },
    { days: 25, mutate: (w) => ({ ...w, checklists: { ...w.checklists, 'email-security': {} } }) },
    { days: 2, mutate: (w) => w },
  ];
  ws.history = stages.map((s) => ({ ...snapshotOf(assess(s.mutate(ws))), at: ago(s.days) }));
  ws.activity = [
    { id: 'demo-evt-1', at: ago(2), kind: 'account', title: 'Updated Apple Account', detail: 'two-step verification: passkey' },
    { id: 'demo-evt-2', at: ago(12), kind: 'exposure', title: 'Ran a breach check', detail: '3 known breaches reported' },
    { id: 'demo-evt-3', at: ago(20), kind: 'checklist', title: 'Answered the email security checklist' },
    { id: 'demo-evt-4', at: ago(40), kind: 'exposure', title: 'Responded to the Sample Forum 2019 breach' },
    { id: 'demo-evt-5', at: ago(58), kind: 'account', title: 'Updated Gmail', detail: 'two-step verification: authenticator' },
    { id: 'demo-evt-6', at: ago(62), kind: 'system', title: 'Set up SENTINEL' },
  ];
  return ws;
}

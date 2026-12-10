import { checklistOrder, checklists } from '@/data/checklists';

import type { CheckResult, Control, SecurityCheck } from '../types';

type Rec = CheckResult['recommendations'][number];

/** Privacy & preparedness: driven entirely by the user's checklist answers. */
export const privacyCheck: SecurityCheck = {
  id: 'privacy',
  category: 'privacy',
  run({ ws }) {
    const controls: Control[] = [];
    const recommendations: Rec[] = [];

    for (const listId of checklistOrder) {
      const list = checklists[listId];
      const answers = ws.checklists[listId] ?? {};
      let unanswered = 0;
      for (const item of list.items) {
        const id = `list:${listId}:${item.id}`;
        const answer = answers[item.id]?.value;
        if (!answer) {
          unanswered++;
          controls.push({ id, category: 'privacy', label: item.title, entity: list.title, earned: 0, possible: 0, status: 'unknown', evidence: 'unavailable' });
          continue;
        }
        if (answer === 'na') {
          controls.push({ id, category: 'privacy', label: item.title, entity: list.title, earned: 0, possible: 0, status: 'na', evidence: 'user-reported' });
          continue;
        }
        const pass = answer === 'yes';
        controls.push({ id, category: 'privacy', label: item.title, entity: list.title, earned: pass ? item.weight : 0, possible: item.weight, status: pass ? 'pass' : 'fail', evidence: 'user-reported' });
        if (!pass) {
          recommendations.push({
            id,
            kind: 'finding',
            category: 'privacy',
            severity: item.severity,
            title: item.title,
            summary: item.why,
            explanation: item.why,
            evidence: { source: 'user-reported', detail: `You answered "No" in the ${list.title.toLowerCase()}.` },
            confidence: 'high',
            action: {
              label: 'Open checklist',
              steps: item.how,
              route: { pathname: '/checklist/[id]', params: { id: listId } },
              url: item.link?.url,
            },
            entity: { type: 'checklist', id: listId, label: list.title },
            controlIds: [id],
          });
        }
      }
      if (unanswered > 0) {
        recommendations.push({
          id: `gap:list:${listId}`,
          kind: 'gap',
          category: 'privacy',
          severity: 'info',
          title: unanswered === list.items.length ? `Start the ${list.title.toLowerCase()}` : `Finish the ${list.title.toLowerCase()}`,
          summary: `${list.items.length - unanswered} of ${list.items.length} answered.`,
          explanation: list.subtitle,
          evidence: { source: 'unavailable', detail: `${unanswered} unanswered items.` },
          confidence: 'high',
          action: { label: 'Open checklist', steps: [], route: { pathname: '/checklist/[id]', params: { id: listId } } },
          entity: { type: 'checklist', id: listId, label: list.title },
          controlIds: [],
        });
      }
    }
    return { controls, recommendations };
  },
};

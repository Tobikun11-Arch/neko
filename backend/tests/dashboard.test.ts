import {departmentsOf, DEPARTMENT_ACTIONS, manilaDay, manilaMonthStart} from '../api/services/dashboard.service';
import {openFollowUps} from '../api/services/report.service';

const rec = (animalId: string, type: string, performedOn: string, nextDueOn: string | null = null, createdAt = performedOn) => ({
  animalId,
  type,
  performedOn: new Date(performedOn),
  createdAt: new Date(createdAt),
  nextDueOn: nextDueOn ? new Date(nextDueOn) : null
});

describe('openFollowUps', () => {
  it('drops a follow-up once the next dose of the same kind is given', () => {
    const first = rec('a1', 'vaccination', '2026-10-01', '2026-10-22');
    const next = rec('a1', 'vaccination', '2026-10-23');
    expect(openFollowUps([first], [first, next])).toEqual([]);
  });

  it('keeps it when the later record is another kind or another animal', () => {
    const first = rec('a1', 'vaccination', '2026-10-01', '2026-10-22');
    const all = [first, rec('a1', 'deworming', '2026-10-22'), rec('a2', 'vaccination', '2026-10-22')];
    expect(openFollowUps([first], all)).toEqual([first]);
  });

  it('keeps a booster open when an unrelated vaccine was given long before it was due', () => {
    const booster = rec('a1', 'vaccination', '2026-10-01', '2026-10-22');
    const rabies = rec('a1', 'vaccination', '2026-10-05');
    expect(openFollowUps([booster], [booster, rabies])).toEqual([booster]);
  });

  it('uses creation time to break a same-day tie', () => {
    const first = rec('a1', 'checkup', '2026-10-01', '2026-10-01', '2026-10-01T01:00:00Z');
    const second = rec('a1', 'checkup', '2026-10-01', '2026-10-15', '2026-10-01T05:00:00Z');
    expect(openFollowUps([first, second], [first, second])).toEqual([second]);
  });
});

describe('Manila calendar helpers', () => {
  it('starts the month at Manila midnight even when UTC is still in the previous month', () => {
    // 2026-11-30 17:00 UTC is already Dec 1, 01:00 in Manila
    const now = new Date('2026-11-30T17:00:00Z');
    expect(manilaMonthStart(now).toISOString()).toBe('2026-11-30T16:00:00.000Z');
    expect(manilaMonthStart(now, -1).toISOString()).toBe('2026-10-31T16:00:00.000Z');
    expect(manilaDay(now)).toBe('2026-12-01');
    // what the rescue chart uses as month keys
    expect(manilaDay(manilaMonthStart(now, -5)).slice(0, 7)).toBe('2026-07');
  });
});

describe('departmentsOf', () => {
  it('gives Staff only their own department and Admins every one', () => {
    expect(departmentsOf({role: 'staff', department: 'rescue'})).toEqual(['rescue']);
    expect(departmentsOf({role: 'staff', department: null})).toEqual([]);
    expect(departmentsOf({role: 'admin', department: null})).toHaveLength(4);
  });

  it('never puts account or sign-in events in a team feed', () => {
    const all = Object.values(DEPARTMENT_ACTIONS).flat();
    expect(all.some(a => a.startsWith('account.') || a.startsWith('auth.'))).toBe(false);
  });
});

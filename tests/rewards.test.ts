import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('document', { documentElement: { style: {}, dataset: {} } });

describe('rewards', async () => {
  const { REWARDS } = await import('../src/ui/rewards');
  const { BADGES } = await import('../src/ui/badges');
  it('have unique ids, and every achievement they need exists', () => {
    const ids = [...REWARDS, ...BADGES].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of REWARDS) if (r.need) expect(BADGES.some((b) => b.id === r.need), r.id).toBe(true);
  });
  it('start with one free reward of each kind', () => {
    for (const kind of ['screen', 'accent', 'title', 'pip', 'sound']) expect(REWARDS.filter((r) => r.kind === kind && !r.need && r.xp === 0), kind).toHaveLength(1);
  });
});

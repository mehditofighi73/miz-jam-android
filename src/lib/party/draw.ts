const seen = new Map<string, Set<string>>();

export function drawCard<T extends { id: string }>(key: string, pool: readonly T[]): T {
  let used = seen.get(key);
  if (!used) {
    used = new Set();
    seen.set(key, used);
  }
  let bag = pool.filter((card) => !used.has(card.id));
  if (bag.length === 0) {
    used.clear();
    bag = [...pool];
  }
  const card = bag[Math.floor(Math.random() * bag.length)]!;
  used.add(card.id);
  return card;
}

export function shuffle<T>(list: readonly T[]): T[] {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
}

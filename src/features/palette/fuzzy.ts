/** Subsequence score favouring runs and word starts; -1 when `q` does not match `t`. */
export function fuzzy(q: string, t: string): number {
  if (!q) return 0;
  const ql = q.toLowerCase();
  const tl = t.toLowerCase();
  let qi = 0;
  let score = 0;
  let last = -2;
  for (let i = 0; i < tl.length; i++) {
    if (qi < ql.length && tl[i] === ql[qi]) {
      score += i === last + 1 ? 6 : 1;
      if (i === 0 || " /-_.:".includes(tl[i - 1])) score += 4;
      last = i;
      qi++;
    }
  }
  return qi === ql.length ? score - Math.trunc(t.length / 25) : -1;
}

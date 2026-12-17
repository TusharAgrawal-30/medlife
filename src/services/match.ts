// Suggest only a unique near match. Never change a dose or a combination.
export function nearName(query: string, candidate: string) {
  const a = query.trim().toLowerCase(),
    b = candidate.trim().toLowerCase();
  if (
    !/^[a-z]{6,}$/.test(a) ||
    !/^[a-z]+$/.test(b) ||
    a[0] !== b[0] ||
    Math.abs(a.length - b.length) > 1
  )
    return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next.push(
        Math.min(
          prev[j] + 1,
          next[j - 1] + 1,
          prev[j - 1] + Number(a[i - 1] !== b[j - 1]),
        ),
      );
    prev = next;
  }
  return prev[b.length] <= (a.length >= 9 && a.endsWith(b.slice(-5)) ? 2 : 1);
}

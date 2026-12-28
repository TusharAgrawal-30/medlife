// OCR is untrusted. Match complete lines only, never supply missing strength digits.
export function labelKey(text: string) {
  return text
    .toLowerCase()
    .replace(/[®™]/g, "")
    .trim()
    .replace(/\s+(tablets?|capsules?)$/, "")
    .replace(/[\s-]+/g, "");
}
export function scanOptions(
  lines: { text: string; confidence: number }[],
  labels: Set<string>,
) {
  const seen = new Set<string>();
  const options: string[] = [];
  for (const { text, confidence } of [...lines].sort(
    (a, b) => b.confidence - a.confidence,
  )) {
    const clean = text.replace(/[®™]/g, "").trim().replace(/\s+/g, " ");
    const key = labelKey(clean);
    if (
      !(confidence >= 72) ||
      !/^([a-z]{3,})[a-z0-9 .-]{0,45}$/i.test(clean) ||
      !labels.has(key) ||
      seen.has(key)
    )
      continue;
    seen.add(key);
    options.push(clean);
    if (options.length === 3) break;
  }
  return options;
}

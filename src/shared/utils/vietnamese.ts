export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function includesVietnamese(haystack: string, needle: string): boolean {
  const normNeedle = normalizeVietnamese(needle);
  if (!normNeedle) return true;
  return normalizeVietnamese(haystack).includes(normNeedle);
}

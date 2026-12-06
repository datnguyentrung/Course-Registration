export function normalizeVietnameseText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const HONORIFIC_PREFIX_RE = /^(?:giang vien|pgs\.?ts|pgs|gs|ths|ts|thay|co|gv)[.:\s]+/i;

function cleanTeacherSearchTerm(term: string): string {
  let cleaned = normalizeVietnameseText(term);
  while (HONORIFIC_PREFIX_RE.test(cleaned)) {
    cleaned = cleaned.replace(HONORIFIC_PREFIX_RE, '').trim();
  }
  return cleaned;
}

export function matchesTeacherTerm(teacher: string, terms: readonly string[]): boolean {
  const normTeacher = normalizeVietnameseText(teacher);
  if (!normTeacher) return false;
  for (const term of terms) {
    const cleanedTerm = cleanTeacherSearchTerm(term);
    if (cleanedTerm && normTeacher.includes(cleanedTerm)) {
      return true;
    }
  }
  return false;
}

/**
 * Extracts a single uppercase display character (Latin letter, digit, or CJK glyph)
 * from an article title for framed 0.5px monogram tiles when covers are enabled
 * without a thumbnail URL.
 */
export function getTitleInitial(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) return "•";
  for (const ch of trimmed) {
    if (/[\p{L}\p{N}]/u.test(ch)) {
      return ch.toUpperCase();
    }
  }
  return "•";
}

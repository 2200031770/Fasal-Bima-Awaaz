/**
 * Suggest a language from the phone's own language setting. Works offline (no IP lookup needed).
 * The app only SUGGESTS it; the farmer must still tap to confirm.
 */
export function suggestLanguage(codes, nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (!nav) return null;
  const list = Array.isArray(nav.languages) && nav.languages.length ? nav.languages : [nav.language];
  for (const tag of list) {
    const base = String(tag || '').toLowerCase().split('-')[0];
    if (base && codes.includes(base)) return base;
  }
  return null;
}

const paths: Record<string, string> = {
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  plane:
    '<path fill="currentColor" stroke-width="1" d="M2 9 3 7l10 1 5-5q3-2 4 0 1 1-1 3l-5 5 1 10-2 1-4-8-5 4v3l-1 1-4-4 1-1h3l4-5Z"/>',
  book: '<path d="M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15"/>',
  keyboard:
    '<rect x="1" y="5" width="22" height="15" rx="3"/><path d="M5 9h.1M9 9h.1M13 9h.1M17 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 16h8"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
  aperture:
    '<circle cx="12" cy="12" r="10"/><path d="m14 2 5 9m-8-3h10M5 5l6 11M3 16h10m6 3-6-11m-3 14-5-9"/>',
  pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  mountain: '<path d="m2 20 8-16 5 10 3-6 5 12H2Zm5-10 3 2 3-2"/>',
  speed: '<path d="M3 19a10 10 0 1 1 18 0H3Zm9-5 5-5"/><circle cx="12" cy="14" r="1"/>',
  camera:
    '<path d="M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  back: '<path d="M4 12h16M11 5l-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
}
export function icon(name: string) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="none">' +
    paths[name] +
    '</svg>'
  )
}
document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon!)))

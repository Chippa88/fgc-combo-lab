export function shouldShowE2eControls(search: string, isDev: boolean): boolean {
  if (!isDev) return false
  return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('e2e') === '1'
}

export function shouldShowE2eControls(search: string, isDev: boolean): boolean {
  if (isDev) return true
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  return params.get('debug') === '1'
}

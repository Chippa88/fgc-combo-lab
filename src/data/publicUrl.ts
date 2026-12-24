function normalizeBase(base: string): string {
  if (!base) return '/'
  return base.endsWith('/') ? base : `${base}/`
}

export function publicAssetUrl(path: string, base = import.meta.env.BASE_URL): string {
  const normalizedBase = normalizeBase(base)
  const normalizedPath = path.replace(/^\/+/, '')
  return `${normalizedBase}${normalizedPath}`
}

export function appBaseHref(
  origin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin,
  pathname = typeof window === 'undefined' ? '/' : window.location.pathname,
  base = import.meta.env.BASE_URL,
): string {
  const normalizedBase = normalizeBase(base)
  if (normalizedBase !== './' && normalizedBase !== '/') {
    return new URL(normalizedBase, origin).toString()
  }
  if (normalizedBase === '/') {
    return new URL('/', origin).toString()
  }
  return new URL(directoryFromPathname(pathname), origin).toString()
}

function directoryFromPathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/'
  if (pathname.endsWith('/')) return pathname
  const lastSlash = pathname.lastIndexOf('/')
  const lastSegment = pathname.slice(lastSlash + 1)
  if (lastSegment.includes('.')) return pathname.slice(0, lastSlash + 1) || '/'
  return `${pathname}/`
}

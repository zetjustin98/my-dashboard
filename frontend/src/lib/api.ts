const BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000'

type HeadersMap = Record<string, string>

async function req(path: string, init: RequestInit = {}, headers?: HeadersMap) {
  const h = new Headers(init.headers || {})
  if (headers) {
    Object.entries(headers).forEach(([k, v]) => v && h.set(k, v))
  }
  const resp = await fetch(`${BASE}${path}`, { ...init, headers: h })
  if (!resp.ok) {
    const txt = await resp.text()
    throw new Error(`${resp.status}: ${txt}`)
  }
  const ct = resp.headers.get('content-type') || ''
  return ct.includes('application/json') ? resp.json() : resp.text()
}

export const api = {
  get: (path: string, headers?: HeadersMap) => req(path, { method: 'GET' }, headers),
  postJson: (path: string, body: any, headers?: HeadersMap) =>
    req(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, headers),
}

export type HeadersArg = HeadersMap

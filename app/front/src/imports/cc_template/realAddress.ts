import { type IncomingMessage } from 'http'

const norm = (s: string | string[] | undefined | null): string | null => {
  if (Array.isArray(s)) {
    s = s.filter(it => it != null && it !== '')
    return s[s.length - 1] ?? null
  }
  return s ?? null
}

const getRequestIpAddress = (req: IncomingMessage): string => (
  norm(req.headers['x-forwarded-for']) ??
  norm(req.headers['x-real-ip']) ??
  norm(req.socket.remoteAddress) ??
  'anonymous'
)

export { getRequestIpAddress }

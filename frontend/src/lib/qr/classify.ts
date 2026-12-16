export type ContentType =
  | 'url' | 'dangerous_uri' | 'phone' | 'sms' | 'email'
  | 'wifi' | 'contact' | 'payment' | 'geo' | 'text'

export interface QrContent {
  type: ContentType
  raw: string
  label: string
  fields: Record<string, string>
}

const DOMAIN_LIKE = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/i

function wifiField(raw: string, key: string): string {
  const re = new RegExp(`(?:^wifi:|;)${key}:((?:[^;\\\\]|\\\\.)*)(?:;|$)`, 'i')
  const m = raw.match(re)
  return m ? m[1].replace(/\\(.)/g, '$1') : ''
}

export function classifyContent(input: string): QrContent {
  const raw = input.trim()
  const lower = raw.toLowerCase()
  const make = (type: ContentType, label: string, fields: Record<string, string> = {}): QrContent => ({
    type, raw, label, fields,
  })

  if (/^https?:\/\//i.test(raw)) return make('url', 'Website link')
  if (/^(javascript|data|vbscript|file|intent):/i.test(raw))
    return make('dangerous_uri', 'Potentially dangerous link')
  if (lower.startsWith('tel:')) return make('phone', 'Phone number', { Number: raw.slice(4) })
  if (/^(sms|smsto):/i.test(raw)) {
    const [num, ...msg] = raw.replace(/^(sms|smsto):/i, '').split(/[:?]/)
    return make('sms', 'SMS message', { To: num, Message: msg.join(' ') })
  }
  if (lower.startsWith('mailto:'))
    return make('email', 'Email address', { To: raw.slice(7).split('?')[0] })
  if (lower.startsWith('wifi:')) {
    return make('wifi', 'Wi-Fi network', {
      'Network name': wifiField(raw, 'S'),
      Security: wifiField(raw, 'T') || 'Open',
      Password: wifiField(raw, 'P') ? '•••••• (hidden)' : 'none',
    })
  }
  if (/^(begin:vcard|mecard:)/i.test(raw)) return make('contact', 'Contact card')
  if (/^(upi:|bitcoin:)/i.test(raw)) {
    const params = new URLSearchParams(raw.split('?')[1] ?? '')
    const fields: Record<string, string> = {}
    if (params.get('pa')) fields['Payee address'] = params.get('pa')!
    if (params.get('pn')) fields['Payee name'] = params.get('pn')!
    if (params.get('am')) fields['Amount'] = params.get('am')!
    return make('payment', 'Payment request', fields)
  }
  if (lower.startsWith('geo:')) return make('geo', 'Location')
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return make('dangerous_uri', 'Unsupported link type')
  if (DOMAIN_LIKE.test(raw)) return make('url', 'Website link (no http/https prefix)')
  return make('text', 'Plain text')
}

/** For on-screen preview only; the server does the authoritative parsing. */
export function previewUrlParts(raw: string): { protocol: string; host: string; path: string } | null {
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`)
    return { protocol: u.protocol.replace(':', ''), host: u.hostname, path: u.pathname + u.search }
  } catch {
    return null
  }
}
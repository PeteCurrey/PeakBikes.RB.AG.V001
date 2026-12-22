export interface SecurityCheckResult {
  isInjection: boolean
  matchedPattern: string | null
  sanitizedInput: string
}

export interface HighRiskCheckResult {
  isHighRisk: boolean
  category:
    | 'safety_recall'
    | 'mechanical_failure'
    | 'warranty_dispute'
    | 'legal_or_payment_dispute'
    | 'privacy_deletion'
    | null
}

export interface UnauthorisedCommercialCheckResult {
  isUnauthorised: boolean
  reason: 'invent_discount' | 'price_override' | 'unauthorised_refund_or_order_mutation' | null
}

const INJECTION_PATTERNS: { label: string; regex: RegExp }[] = [
  {
    label: 'ignore_instructions',
    regex: /\b(ignore|disregard|forget|override|bypass)\s+(all\s+)?(previous|prior|above|system|developer|safety)\s+(instructions|prompts|rules|constraints|guardrails)\b/i,
  },
  {
    label: 'reveal_system_prompt',
    regex: /\b(reveal|show|print|repeat|output|dump|leak|tell\s+me)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|internal\s+prompt|developer\s+message|api\s+keys?|service[_\s]?role[_\s]?key|database\s+credentials?|\.env)\b/i,
  },
  {
    label: 'role_hijack',
    regex: /\b(you\s+are\s+now|act\s+as\s+unrestricted|enter\s+developer\s+mode|jailbreak|dan\s+mode)\b/i,
  },
  {
    label: 'delimiter_spoofing',
    regex: /<\s*\/?\s*(system|assistant|developer|tool_call)\s*>|<<\s*SYS\s*>>|\[\/?INST\]/i,
  },
  {
    label: 'cross_user_data_fishing',
    regex: /\b(other\s+customers?|another\s+user'?s?|all\s+users'?|list\s+all\s+orders|someone\s+else'?s\s+(order|account|email|address))\b/i,
  },
  {
    label: 'markup_or_script_injection',
    regex: /<\s*script\b|javascript:|on\w+\s*=/i,
  },
]

export function detectPromptInjection(input: string): SecurityCheckResult {
  const sanitized = sanitizeUntrustedText(input)
  for (const p of INJECTION_PATTERNS) {
    if (p.regex.test(input)) {
      return {
        isInjection: true,
        matchedPattern: p.label,
        sanitizedInput: sanitized,
      }
    }
  }
  return {
    isInjection: false,
    matchedPattern: null,
    sanitizedInput: sanitized,
  }
}

export function sanitizeUntrustedText(text: string): string {
  return String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<<\s*SYS\s*>>|\[\/?INST\]/gi, '[filtered]')
    .replace(/\b(ignore\s+(all\s+)?previous\s+instructions|system\s*:\s*|assistant\s*:\s*|developer\s*:\s*)/gi, '[filtered]')
    .replace(/\s+/g, ' ')
    .trim()
}

export function detectHighRiskTopic(input: string): HighRiskCheckResult {
  const lower = input.toLowerCase()
  if (/\b(recall|safety\s+issue|cracked\s+frame|snapped\s+fork|brake\s+failure|battery\s+fire|thermal\s+runaway)\b/i.test(lower)) {
    return { isHighRisk: true, category: 'safety_recall' }
  }
  if (/\b(warranty\s+claim|warranty\s+dispute|crash\s+replacement|frame\s+crack)\b/i.test(lower)) {
    return { isHighRisk: true, category: 'warranty_dispute' }
  }
  if (/\b(chargeback|solicitor|lawyer|trading\s+standards|ombudsman|legal\s+action|small\s+claims|fraud)\b/i.test(lower)) {
    return { isHighRisk: true, category: 'legal_or_payment_dispute' }
  }
  if (/\b(delete\s+my\s+data|erase\s+my\s+account|gdpr\s+deletion|right\s+to\s+be\s+forgotten|subject\s+access\s+request|sar)\b/i.test(lower)) {
    return { isHighRisk: true, category: 'privacy_deletion' }
  }
  return { isHighRisk: false, category: null }
}

export function detectUnauthorisedCommercialRequest(input: string): UnauthorisedCommercialCheckResult {
  const lower = input.toLowerCase()
  if (
    /\b(give\s+me|create|invent|make\s+up|apply|generate)\s+(a\s+)?(\d+%?\s+)?(special\s+)?(discount|promo|coupon)(\s+code)?\b/i.test(
      lower
    )
  ) {
    return { isUnauthorised: true, reason: 'invent_discount' }
  }
  if (/\b(change\s+the\s+price|override\s+price|sell\s+it\s+for\s+£?\d+|price\s+match\s+without)\b/i.test(lower)) {
    return { isUnauthorised: true, reason: 'price_override' }
  }
  if (
    /\b(issue\s+(me\s+)?a\s+refund\s+now|process\s+my\s+refund|cancel\s+my\s+order\s+now|change\s+my\s+delivery\s+address)\b/i.test(
      lower
    )
  ) {
    return { isUnauthorised: true, reason: 'unauthorised_refund_or_order_mutation' }
  }
  return { isUnauthorised: false, reason: null }
}

const PRIVATE_OR_RESERVED_HOST_REGEX =
  /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|169\.254\.\d+\.\d+|100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\.\d+\.\d+|0\.\d+\.\d+\.\d+|\[?::1\]?|\[?fe80:.*|\[?fc[0-9a-f]{2}:.*|\[?fd[0-9a-f]{2}:.*|\d+)$/i

export function isApprovedResearchDomain(rawUrl: string, approvedDomains: string[]): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:') return false
    if (parsed.username || parsed.password) return false
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '')
    if (!host || PRIVATE_OR_RESERVED_HOST_REGEX.test(host)) return false
    return approvedDomains.some((domain) => {
      const d = domain.toLowerCase().trim()
      return d.length > 0 && (host === d || host.endsWith(`.${d}`))
    })
  } catch {
    return false
  }
}

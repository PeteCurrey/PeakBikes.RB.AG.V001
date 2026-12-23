import type { ChatbotSettings } from './schema'

/** Kept apart from the checks in schema.ts, so shop pages do not download them. */
export const DEFAULT_APPROVED_RESEARCH_DOMAINS = [
  'specialized.com',
  'trekbikes.com',
  'giant-bicycles.com',
  'santacruzbicycles.com',
  'bike.shimano.com',
  'sram.com',
  'ridefox.com',
  'rockshox.com',
  'bikeradar.com',
  'pinkbike.com',
  'mbr.co.uk',
  'cyclingweekly.com',
  'singletrackworld.com',
]

export const DEFAULT_SYSTEM_PROMPT =
  'You are an automated shopping assistant for Peak Bikes (UK). Be friendly, accurate, and concise. Only state prices, stock, and specifications verified in the Peak Bikes catalogue or retrieved from approved external sources with citations. Never invent discounts, prices, stock, or reviews. Escalate safety, recall, warranty, or legal/payment disputes to a human specialist.'

export const DEFAULT_CHATBOT_SETTINGS: ChatbotSettings = {
  enabled: true,
  trailAssistantEnabled: true,
  bikeBuilderEnabled: true,
  pitCrewEnabled: true,
  name: 'Sam',
  roleTitle: 'Automated assistant',
  avatarUrl: null,
  launcherLabel: 'Ask Sam',
  proactiveNudgesEnabled: true,
  welcomeMessage:
    "Hi, I'm Sam, the Peak Bikes automated assistant. I can help with bike sizes, prices, stock and delivery. You can ask for a person at any time.",
  aiProvider: 'deterministic',
  modelName: 'gpt-4o-mini',
  systemPromptVersion: 'v1.0.0',
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  externalResearchEnabled: true,
  approvedResearchDomains: DEFAULT_APPROVED_RESEARCH_DOMAINS,
  rateLimitPerMinute: 30,
  retentionDays: 30,
  escalationEmail: '',
}

import { z } from 'zod'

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
  'You are an AI Shopping Assistant for Peak Bikes (UK). Be friendly, accurate, and concise. Only state prices, stock, and specifications verified in the Peak Bikes catalogue or retrieved from approved external sources with citations. Never invent discounts, prices, stock, or reviews. Escalate safety, recall, warranty, or legal/payment disputes to a human specialist.'

export const ChatbotSettingsSchema = z.object({
  enabled: z.boolean(),
  trailAssistantEnabled: z.boolean().default(true),
  bikeBuilderEnabled: z.boolean().default(true),
  pitCrewEnabled: z.boolean().default(true),
  name: z.string().trim().min(1).max(40),
  roleTitle: z.string().trim().min(1).max(60),
  avatarUrl: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  launcherLabel: z.string().trim().min(1).max(30),
  proactiveNudgesEnabled: z.boolean(),
  welcomeMessage: z.string().trim().min(1).max(500),
  aiProvider: z.enum(['auto', 'deterministic', 'openai', 'anthropic', 'gemini']).default('auto'),
  modelName: z.string().trim().min(1).max(80).default('gpt-4o-mini'),
  systemPromptVersion: z.string().trim().min(1).max(32).default('v1.0.0'),
  systemPrompt: z.string().trim().min(10).max(2000).default(DEFAULT_SYSTEM_PROMPT),
  externalResearchEnabled: z.boolean().default(true),
  approvedResearchDomains: z
    .array(z.string().trim().min(3).max(100))
    .default(DEFAULT_APPROVED_RESEARCH_DOMAINS),
  rateLimitPerMinute: z.number().int().min(5).max(120).default(30),
  retentionDays: z.number().int().min(1).max(365).default(30),
  escalationEmail: z.string().trim().email().default('support@peakbikes.co.uk'),
})

export type ChatbotSettings = z.infer<typeof ChatbotSettingsSchema>

export const DEFAULT_CHATBOT_SETTINGS: ChatbotSettings = {
  enabled: true,
  trailAssistantEnabled: true,
  bikeBuilderEnabled: true,
  pitCrewEnabled: true,
  name: 'Sam',
  roleTitle: 'AI Trail Specialist',
  avatarUrl: null,
  launcherLabel: 'Ask Sam',
  proactiveNudgesEnabled: true,
  welcomeMessage:
    "Hey! I'm Sam, Peak Bikes' AI trail specialist. Whether you're sizing up a new mountain bike, checking component compatibility, or comparing specs, just ask — or request a human specialist anytime.",
  aiProvider: 'auto',
  modelName: 'gpt-4o-mini',
  systemPromptVersion: 'v1.0.0',
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  externalResearchEnabled: true,
  approvedResearchDomains: DEFAULT_APPROVED_RESEARCH_DOMAINS,
  rateLimitPerMinute: 30,
  retentionDays: 30,
  escalationEmail: 'support@peakbikes.co.uk',
}

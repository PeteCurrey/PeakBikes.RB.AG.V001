import { z } from 'zod'
import { DEFAULT_APPROVED_RESEARCH_DOMAINS, DEFAULT_SYSTEM_PROMPT } from './defaults.ts'

export * from './defaults.ts'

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
  modelName: z.string().trim().min(1).max(80).default('claude-opus-5-6'),
  systemPromptVersion: z.string().trim().min(1).max(32).default('v1.0.0'),
  systemPrompt: z.string().trim().min(10).max(2000).default(DEFAULT_SYSTEM_PROMPT),
  externalResearchEnabled: z.boolean().default(true),
  approvedResearchDomains: z
    .array(z.string().trim().min(3).max(100))
    .default(DEFAULT_APPROVED_RESEARCH_DOMAINS),
  rateLimitPerMinute: z.number().int().min(5).max(120).default(30),
  retentionDays: z.number().int().min(1).max(365).default(30),
  escalationEmail: z.string().trim().email().or(z.literal('')).default(''),
})

export type ChatbotSettings = z.infer<typeof ChatbotSettingsSchema>

export function checkRequiredEnvVars(vars: string[]): { configured: boolean; missing: string[] } {
  const missing = vars.filter((v) => !process.env[v] || process.env[v]!.trim().length === 0)
  return { configured: missing.length === 0, missing }
}

// Retry schedule: days after the initial failure
export const DEFAULT_RETRY_DAYS = [1, 3, 7]

// Map retry_count to the email template to send
export function getEmailTemplate(retryCount: number): 'reminder' | 're-reminder' | 'last-chance' {
  if (retryCount === 0) return 'reminder'
  if (retryCount === 1) return 're-reminder'
  return 'last-chance'
}

// Compute the next retry timestamp given the original failure time and retry count
export function computeNextRetry(createdAt: string, retryCount: number, customDays?: number[]): Date | null {
  const days = customDays ?? DEFAULT_RETRY_DAYS
  if (retryCount >= days.length) return null // no more retries

  const base = new Date(createdAt)
  base.setDate(base.getDate() + days[retryCount])
  return base
}

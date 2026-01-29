// Rate limiter for LLM requests
// Limits: 3 requests per 3 minutes, 100000 tokens per 24 hours

interface RateLimitEntry {
  requests: number[]
  tokens: number
  resetAt: number // timestamp for 24h reset
}

// In-memory store (use Redis in production)
const rateLimitStore = new Map<string, RateLimitEntry>()

const REQUEST_WINDOW_MS = 3 * 60 * 1000 // 3 minutes
const MAX_REQUESTS_PER_WINDOW = 3
const MAX_TOKENS_PER_24H = 100000
const TOKEN_RESET_MS = 24 * 60 * 60 * 1000 // 24 hours

function getUserId(request: Request): string {
  // In production, extract from auth token
  // For now, use IP or default user
  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0] : 'unknown'
  return ip || 'default-user'
}

function cleanupOldEntries() {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt < now) {
      rateLimitStore.delete(key)
    }
  }
}

export interface RateLimitResult {
  allowed: boolean
  remainingRequests?: number
  remainingTokens?: number
  resetAt?: number
  error?: string
}

export function checkRateLimit(
  request: Request,
  estimatedTokens: number
): RateLimitResult {
  cleanupOldEntries()
  
  const userId = getUserId(request)
  const now = Date.now()
  
  let entry = rateLimitStore.get(userId)
  
  if (!entry) {
    entry = {
      requests: [],
      tokens: 0,
      resetAt: now + TOKEN_RESET_MS,
    }
    rateLimitStore.set(userId, entry)
  }
  
  // Reset tokens if 24h window expired
  if (entry.resetAt < now) {
    entry.tokens = 0
    entry.resetAt = now + TOKEN_RESET_MS
  }
  
  // Clean old requests outside the 3-minute window
  entry.requests = entry.requests.filter(
    (timestamp) => now - timestamp < REQUEST_WINDOW_MS
  )
  
  // Check request limit (3 per 3 minutes)
  if (entry.requests.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldestRequest = Math.min(...entry.requests)
    const resetAt = oldestRequest + REQUEST_WINDOW_MS
    return {
      allowed: false,
      remainingRequests: 0,
      remainingTokens: Math.max(0, MAX_TOKENS_PER_24H - entry.tokens),
      resetAt,
      error: `Rate limit exceeded: ${MAX_REQUESTS_PER_WINDOW} requests per ${REQUEST_WINDOW_MS / 1000 / 60} minutes. Try again in ${Math.ceil((resetAt - now) / 1000)} seconds.`,
    }
  }
  
  // Check token limit (100000 per 24 hours)
  if (entry.tokens + estimatedTokens > MAX_TOKENS_PER_24H) {
    return {
      allowed: false,
      remainingRequests: MAX_REQUESTS_PER_WINDOW - entry.requests.length,
      remainingTokens: Math.max(0, MAX_TOKENS_PER_24H - entry.tokens),
      resetAt: entry.resetAt,
      error: `Token limit exceeded: ${MAX_TOKENS_PER_24H} tokens per 24 hours. ${entry.tokens} tokens used, ${estimatedTokens} tokens requested. Reset at ${new Date(entry.resetAt).toLocaleString()}.`,
    }
  }
  
  // Allowed - record the request
  entry.requests.push(now)
  entry.tokens += estimatedTokens
  
  const oldestRequest = entry.requests.length > 0 ? Math.min(...entry.requests) : now
  const requestResetAt = oldestRequest + REQUEST_WINDOW_MS
  
  return {
    allowed: true,
    remainingRequests: MAX_REQUESTS_PER_WINDOW - entry.requests.length,
    remainingTokens: MAX_TOKENS_PER_24H - entry.tokens,
    resetAt: Math.min(requestResetAt, entry.resetAt),
  }
}

import { issueBootstrapToken, validateBootstrapToken } from '@/lib/signing'

export function issueChatBootstrapToken(origin: string, browserSessionId: string, now = Date.now()) {
  return issueBootstrapToken(origin, browserSessionId, now)
}

export function validateChatBootstrapToken(
  token: unknown,
  origin: string,
  browserSessionId: string,
  now = Date.now(),
): boolean {
  return validateBootstrapToken(token, origin, browserSessionId, now)
}

export function resetBootstrapForTests() {}
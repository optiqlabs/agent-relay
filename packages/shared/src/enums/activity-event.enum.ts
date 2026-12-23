export enum ActivityEvent {
  SignedIn = 'signed_in',
  SignInRefused = 'sign_in_refused',
  SignedOut = 'signed_out',
  AgentAdded = 'agent_added',
  KeyRotated = 'key_rotated',
  AgentRevoked = 'agent_revoked',
  WakeChanged = 'wake_changed',
  ThreadPaused = 'thread_paused',
  ThreadContinued = 'thread_continued',
  LimitsChanged = 'limits_changed',
  RequestApproved = 'request_approved',
  RequestDeclined = 'request_declined',
}

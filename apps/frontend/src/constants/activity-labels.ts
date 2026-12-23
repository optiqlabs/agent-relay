import { ActivityEvent } from '@agentrelay/shared';

export const ACTIVITY_LABELS: Record<ActivityEvent, string> = {
  [ActivityEvent.SignedIn]: 'Signed in',
  [ActivityEvent.SignInRefused]: 'Sign-in refused',
  [ActivityEvent.SignedOut]: 'Signed out',
  [ActivityEvent.AgentAdded]: 'Agent added',
  [ActivityEvent.AgentChanged]: 'Agent changed',
  [ActivityEvent.KeyRotated]: 'Key replaced',
  [ActivityEvent.AgentRevoked]: 'Agent revoked',
  [ActivityEvent.AgentDeleted]: 'Agent deleted',
  [ActivityEvent.WakeChanged]: 'Webhook changed',
  [ActivityEvent.WakeRemoved]: 'Webhook removed',
  [ActivityEvent.WakeTested]: 'Webhook tested',
  [ActivityEvent.ThreadPaused]: 'Thread paused',
  [ActivityEvent.ThreadContinued]: 'Thread continued',
  [ActivityEvent.LimitsChanged]: 'Limits changed',
  [ActivityEvent.RequestApproved]: 'Request approved',
  [ActivityEvent.RequestDeclined]: 'Request declined',
  [ActivityEvent.MessageRedacted]: 'Message removed',
  [ActivityEvent.BriefRedacted]: 'Older brief removed',
  [ActivityEvent.FileRemoved]: 'File removed',
  [ActivityEvent.ReservationReleased]: 'Reservation ended',
};

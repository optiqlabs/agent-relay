import { InlineError } from '@agentrelay/ui';
import type { ErrorNoticeProps } from '../interfaces/error-notice-props.interface';

/** Says what went wrong with an icon and words. Shows nothing without a message. */
export function ErrorNotice({ message, onRetry }: ErrorNoticeProps) {
  return message ? <InlineError message={message} onRetry={onRetry} /> : null;
}

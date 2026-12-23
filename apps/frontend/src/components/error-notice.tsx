import { ExclamationTriangle } from '@primeicons/react/exclamation-triangle';
import { Button } from '@primereact/ui/button';
import { Message } from '@primereact/ui/message';
import type { ErrorNoticeProps } from '../interfaces/error-notice-props.interface';

/** Says what went wrong with an icon and words. Shows nothing without a message. */
export function ErrorNotice({ message, onRetry }: ErrorNoticeProps) {
  if (!message) return null;
  return (
    <Message.Root severity="error" role="alert">
      <Message.Content>
        <Message.Icon>
          <ExclamationTriangle />
        </Message.Icon>
        <Message.Text>{message}</Message.Text>
        {onRetry && (
          <Button size="small" variant="text" onClick={onRetry}>
            Try again
          </Button>
        )}
      </Message.Content>
    </Message.Root>
  );
}

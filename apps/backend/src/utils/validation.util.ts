import { ErrorCode } from '@agentrelay/shared';
import { RelayError } from '../errors/relay.error.js';

export function requireText(name: string, value: string, maxLength: number): void {
  if (value.trim() === '') {
    throw new RelayError(ErrorCode.Invalid, `${name} is empty`);
  }
  if (value.length > maxLength) {
    throw new RelayError(ErrorCode.Invalid, `${name} is longer than ${maxLength} characters`);
  }
}

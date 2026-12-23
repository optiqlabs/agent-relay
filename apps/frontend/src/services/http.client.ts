import { ApiError } from '../errors/api.error';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** Fired when the session has ended, so that the app can show the sign-in page. */
export const SIGNED_OUT_EVENT = 'agentrelay:signed-out';

export async function request<T = void>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      ...(body !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    throw new ApiError(0, 'The relay cannot be reached. Check your connection.');
  }

  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    const answer = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new ApiError(response.status, answer.message ?? `The relay answered ${response.status}.`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

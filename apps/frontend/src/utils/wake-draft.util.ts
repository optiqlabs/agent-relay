import type { HeaderDraft } from '../interfaces/header-draft.interface';
import type { WakeDraft } from '../interfaces/wake-draft.interface';

export function toHeaderDrafts(names: string[] = []): HeaderDraft[] {
  return names.map((name) => ({ id: name, name, value: '', saved: true }));
}

export function toWakeDraft(form: {
  url: string;
  secret: string;
  usesKey: boolean;
  headers: HeaderDraft[];
}): WakeDraft {
  const secret = form.usesKey ? form.secret.trim() || undefined : '';
  return {
    url: form.url.trim(),
    ...(secret !== undefined && { secret }),
    headers: form.headers.map(({ name, value }) => ({
      name: name.trim(),
      ...(value.trim() && { value: value.trim() }),
    })),
  };
}

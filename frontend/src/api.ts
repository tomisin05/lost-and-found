import { useEffect, useState } from 'react';

export type Kind = 'lost' | 'found';
export type Location = {
  id: string;
  slug: string;
  label: string;
  roomNumber: string | null;
};
export type Post = {
  id: string;
  kind: Kind;
  itemType: string;
  description?: string | null;
  location?: Location | null;
  eventDate?: string | null;
  state: 'posted' | 'received' | 'resolved';
  createdAt: string;
  photoUrl?: string | null;
};
export type StaffPost = {
  post: Post;
  reporterEmail: string;
  hiddenAt?: string | null;
  responses: {
    id: string;
    kind: 'claim' | 'finder_response';
    email: string;
    privateDetail?: string | null;
    createdAt: string;
  }[];
};
export type Page<T> = { items: T[]; nextCursor: string | null };
export type Session = {
  authenticated: boolean;
  expiresAt: string;
  csrfToken: string;
};

/** Window event sent when the server rejects the staff session. */
export const SIGNED_OUT = 'staff-signed-out';

export const NOT_READY =
  'This part of the site isn’t ready yet. Please visit the Potomac Heights office for help.';

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, init);
  } catch {
    throw new Error('Could not connect. Check your internet and try again.');
  }
  const body = await response.json().catch(() => null);
  if (response.ok && (body || response.status === 204)) return body as T;
  if (response.status === 401) window.dispatchEvent(new Event(SIGNED_OUT));
  if (response.status === 501) throw new Error(NOT_READY);
  throw new Error(
    body?.message ?? 'Something went wrong. Please try again in a moment.',
  );
}

/** Callers that change `path` should also change their React key. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  useEffect(() => {
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal }).then(
      (data) => !controller.signal.aborted && setState({ data }),
      (error: Error) =>
        !controller.signal.aborted && setState({ error: error.message }),
    );
    return () => controller.abort();
  }, [path]);
  return state;
}

// Case-insensitive because HTML pattern attributes have no flags.
export const GMU_EMAIL = '[^@\\s]+@[gG][mM][uU]\\.[eE][dD][uU]';

export const locationName = ({ label, roomNumber }: Location) =>
  roomNumber ? `${label} (${roomNumber})` : label;

// A bare YYYY-MM-DD parses as UTC and can show the previous day.
export const formatDate = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00` : value).toLocaleDateString(
    'en-US',
    { month: 'short', day: 'numeric' },
  );

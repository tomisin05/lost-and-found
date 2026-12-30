import { useEffect, useState, type FormEvent } from 'react';
import {
  api,
  formatDate,
  SIGNED_OUT,
  useApi,
  type Session,
  type StaffPost,
} from './api';
import Feed from './Feed';
import { PostInfo } from './PostDetail';

export default function Staff({
  path,
  query,
}: {
  path: string;
  query: string;
}) {
  const saved = useApi<Session>('/admin/session');
  // undefined: use the saved session; null: signed out on this page.
  const [current, setCurrent] = useState<Session | null>();
  const [error, setError] = useState('');

  useEffect(() => {
    const signOut = () => setCurrent(null);
    window.addEventListener(SIGNED_OUT, signOut);
    return () => window.removeEventListener(SIGNED_OUT, signOut);
  }, []);

  if (current === undefined && !saved.data && !saved.error)
    return <p role="status">Loading…</p>;
  const session = current === undefined ? saved.data : current;
  if (!session?.authenticated) return <Login onLogin={setCurrent} />;

  async function logout() {
    setError('');
    try {
      await api('/admin/logout', {
        method: 'POST',
        headers: { 'X-CSRF-Token': session!.csrfToken },
      });
      setCurrent(null);
    } catch (caught) {
      setError((caught as Error).message);
    }
  }

  const id = path.match(/^\/staff\/posts\/([^/]+)$/)?.[1];
  return (
    <>
      <div className="staff-bar">
        <span>Signed in as staff</span>
        <button className="secondary" onClick={logout}>
          Sign out
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {id ? (
        <StaffDetail key={id} id={id} csrfToken={session.csrfToken} />
      ) : (
        <Feed query={query} staff />
      )}
    </>
  );
}

function Login({ onLogin }: { onLogin: (session: Session) => void }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError('');
    try {
      onLogin(
        await api<Session>('/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: data.get('username'),
            password: data.get('password'),
          }),
        }),
      );
    } catch (caught) {
      setError((caught as Error).message);
      setSending(false);
    }
  }

  return (
    <>
      <a href="#/">Back to all items</a>
      <h1>Staff sign in</h1>
      <form onSubmit={submit}>
        <label>
          Username
          <input name="username" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button disabled={sending}>
          {sending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </>
  );
}

function StaffDetail({ id, csrfToken }: { id: string; csrfToken: string }) {
  const loaded = useApi<StaffPost>(`/admin/posts/${id}`);
  const [updated, setUpdated] = useState<StaffPost>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const item = updated ?? loaded.data;

  if (!item)
    return (
      <>
        <a href="#/staff">Back to staff list</a>
        {loaded.error ? (
          <p className="notice" role="alert">
            {loaded.error}
          </p>
        ) : (
          <p role="status">Loading item…</p>
        )}
      </>
    );

  const { post, reporterEmail, hiddenAt, responses } = item;

  async function run(action: () => Promise<StaffPost>) {
    setBusy(true);
    setError('');
    try {
      setUpdated(await action());
    } catch (caught) {
      setError((caught as Error).message);
    }
    setBusy(false);
  }

  const setState = (state: 'received' | 'resolved' | 'unresolved') =>
    run(() =>
      api<StaffPost>(`/admin/posts/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ state }),
      }),
    );

  function resolve() {
    if (
      window.confirm(
        'Mark this item resolved? Residents won’t see it in the list.',
      )
    )
      void setState('resolved');
  }

  function removePhoto() {
    if (!window.confirm('Remove this photo? This can’t be undone.')) return;
    void run(async () => {
      await api(`/admin/posts/${id}/photo`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      return { ...item!, post: { ...post, photoUrl: null } };
    });
  }

  function takeDown() {
    if (
      !window.confirm(
        'Take down this post? Residents won’t see it, its photo is deleted, and this can’t be undone.',
      )
    )
      return;
    void run(async () => {
      await api(`/admin/posts/${id}/hide`, {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      return {
        ...item!,
        hiddenAt: new Date().toISOString(),
        post: { ...post, photoUrl: null },
      };
    });
  }

  return (
    <>
      <a
        href={`#/staff?kind=${post.kind}${post.state === 'resolved' ? '&state=resolved' : ''}`}
      >
        Back to staff list
      </a>
      <PostInfo post={post}>
        <dt>Posted by</dt>
        <dd>
          <a href={`mailto:${reporterEmail}`}>{reporterEmail}</a>
        </dd>
      </PostInfo>
      {hiddenAt && (
        <p className="notice">Taken down. Residents can’t see this post.</p>
      )}

      <fieldset className="staff-actions" disabled={busy}>
        <legend>Update this post</legend>
        {post.state === 'posted' && (
          <button onClick={() => setState('received')}>Mark received</button>
        )}
        {post.state !== 'resolved' ? (
          <button onClick={resolve}>Mark resolved</button>
        ) : (
          <button onClick={() => setState('unresolved')}>Reopen</button>
        )}
        {post.photoUrl && (
          <button className="danger" onClick={removePhoto}>
            Remove photo
          </button>
        )}
        {!hiddenAt && (
          <button className="danger" onClick={takeDown}>
            Take down post
          </button>
        )}
      </fieldset>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <h2>
        {post.kind === 'found' ? 'Claims' : 'Finder responses'} (
        {responses.length})
      </h2>
      {!responses.length && <p>None yet.</p>}
      <ul className="responses">
        {responses.map((response) => (
          <li key={response.id}>
            <a href={`mailto:${response.email}`}>{response.email}</a>
            <small>{formatDate(response.createdAt)}</small>
            <p className="description">
              {response.privateDetail || 'No details given.'}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

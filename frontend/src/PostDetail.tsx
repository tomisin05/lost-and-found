import { useState, type FormEvent, type ReactNode } from 'react';
import {
  api,
  formatDate,
  GMU_EMAIL,
  locationName,
  useApi,
  type Post,
} from './api';

const states = {
  posted: 'Open',
  received: 'At the office',
  resolved: 'Resolved',
};

export default function PostDetail({ id }: { id: string }) {
  const { data: post, error } = useApi<Post>(`/posts/${id}`);
  return (
    <>
      <a href={`#/?kind=${post?.kind ?? 'found'}`}>Back to all items</a>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {!post && !error && <p role="status">Loading item…</p>}
      {post && (
        <>
          <PostInfo post={post} />
          {post.state === 'resolved' ? (
            <p className="notice">This item is no longer taking responses.</p>
          ) : (
            <RespondForm post={post} />
          )}
        </>
      )}
    </>
  );
}

export function PostInfo({
  post,
  children,
}: {
  post: Post;
  children?: ReactNode;
}) {
  return (
    <>
      <h1>
        {post.kind === 'lost' ? 'Lost' : 'Found'}: {post.itemType}
      </h1>
      {post.photoUrl && (
        <img
          className="photo"
          src={post.photoUrl}
          alt={`Photo of ${post.itemType}`}
        />
      )}
      {post.description && <p className="description">{post.description}</p>}
      <dl>
        <dt>Status</dt>
        <dd>{states[post.state]}</dd>
        <dt>Location</dt>
        <dd>{post.location ? locationName(post.location) : 'Unknown'}</dd>
        {post.eventDate && (
          <>
            <dt>Date {post.kind}</dt>
            <dd>{formatDate(post.eventDate)}</dd>
          </>
        )}
        <dt>Posted</dt>
        <dd>{formatDate(post.createdAt)}</dd>
        {children}
      </dl>
    </>
  );
}

function RespondForm({ post }: { post: Post }) {
  const claiming = post.kind === 'found';
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const privateDetail = String(data.get('privateDetail')).trim();
    setStatus('sending');
    setError('');
    try {
      await api(`/posts/${encodeURIComponent(post.id)}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: claiming ? 'claim' : 'finder_response',
          email: data.get('email'),
          ...(privateDetail && { privateDetail }),
        }),
      });
      setStatus('sent');
    } catch (caught) {
      setError((caught as Error).message);
      setStatus('idle');
    }
  }

  if (status === 'sent')
    return (
      <div className="notice" role="status">
        <h2>{claiming ? 'Claim sent' : 'Thanks for finding it'}</h2>
        <p>
          {claiming
            ? 'Visit the Potomac Heights office to check on the item. Staff will confirm it’s yours; a claim doesn’t reserve it.'
            : 'Please bring the item to the Potomac Heights office.'}
        </p>
      </div>
    );
  if (!open)
    return (
      <button onClick={() => setOpen(true)}>
        {claiming ? 'That’s mine' : 'I found it'}
      </button>
    );
  return (
    <form onSubmit={submit}>
      <h2>{claiming ? 'Claim this item' : 'Tell staff you found it'}</h2>
      <EmailField autoFocus />
      <label>
        {claiming
          ? 'Something only the owner would know (optional)'
          : 'Details for staff (optional)'}
        <textarea name="privateDetail" rows={3} maxLength={2000} />
        <small>Only staff can see this.</small>
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button disabled={status === 'sending'}>
        {status === 'sending'
          ? 'Sending…'
          : claiming
            ? 'Send claim'
            : 'Send to staff'}
      </button>
    </form>
  );
}

export function EmailField({ autoFocus }: { autoFocus?: boolean }) {
  return (
    <label>
      GMU email
      <input
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        pattern={GMU_EMAIL}
        title="Use an address ending in @gmu.edu"
        placeholder="you@gmu.edu"
        autoFocus={autoFocus}
      />
      <small>Only staff can see this.</small>
    </label>
  );
}

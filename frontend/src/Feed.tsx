import { useState, type ReactNode } from 'react';
import {
  api,
  formatDate,
  locationName,
  NOT_READY,
  useApi,
  type Location,
  type Page,
  type Post,
  type StaffPost,
} from './api';

export default function Feed({
  query,
  staff = false,
}: {
  query: string;
  staff?: boolean;
}) {
  const params = new URLSearchParams(query);
  const kind = params.get('kind') === 'lost' ? 'lost' : 'found';
  const location = params.get('location') ?? '';
  const q = params.get('q') ?? '';
  const state = staff && params.get('state') === 'resolved' ? 'resolved' : '';
  const locations = useApi<{ items: Location[] }>('/locations');

  const link = (changes: Record<string, string>) => {
    const next = new URLSearchParams({ kind, q, location, state });
    for (const [key, value] of Object.entries(changes)) next.set(key, value);
    for (const [key, value] of [...next]) if (!value) next.delete(key);
    return `#/${staff ? 'staff' : ''}?${next}`;
  };
  const go = (changes: Record<string, string>) => {
    window.location.assign(link(changes));
  };

  const request = new URLSearchParams({ kind });
  if (q) request.set('q', q);
  if (location) request.set('location', location);
  if (state) request.set('state', state);

  return (
    <>
      {staff ? (
        <h1>Staff item list</h1>
      ) : (
        <>
          <h1>Lost something? Found something?</h1>
          <div className="actions">
            <a className="button" href="#/report/lost">
              Report lost
            </a>
            <a className="button secondary" href="#/report/found">
              Report found
            </a>
          </div>
        </>
      )}

      <nav className="tabs" aria-label="Item lists">
        {(['found', 'lost'] as const).map((tab) => (
          <a
            key={tab}
            href={link({ kind: tab })}
            aria-current={tab === kind ? 'page' : undefined}
          >
            {tab === 'found' ? 'Found items' : 'Lost items'}
          </a>
        ))}
      </nav>

      <form
        className="filters"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get('q');
          go({ q: String(value).trim() });
        }}
      >
        <div className="search">
          <input
            key={q}
            name="q"
            type="search"
            aria-label="Search items"
            placeholder="Search, e.g. keys"
            maxLength={100}
            defaultValue={q}
          />
          <button className="secondary">Search</button>
        </div>
        <select
          aria-label="Location"
          value={location}
          onChange={(event) => go({ location: event.target.value })}
        >
          <option value="">All locations</option>
          {locations.data?.items.map((item) => (
            <option key={item.id} value={item.id}>
              {locationName(item)}
            </option>
          ))}
        </select>
        {staff && (
          <select
            aria-label="Status"
            value={state}
            onChange={(event) => go({ state: event.target.value })}
          >
            <option value="">Open items</option>
            <option value="resolved">Resolved items</option>
          </select>
        )}
      </form>

      <Results key={`${request}`} query={`${request}`} staff={staff} />
    </>
  );
}

function Results({ query, staff }: { query: string; staff: boolean }) {
  const path = staff ? '/admin/posts' : '/posts';
  const first = useApi<Page<Post | StaffPost>>(`${path}?${query}`);
  const [more, setMore] = useState<Page<Post | StaffPost>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // shortcut: a missing list endpoint counts as empty because nothing can be
  // posted yet; remove when GET /posts is implemented.
  if (first.error === NOT_READY) return <Empty query={query} />;
  if (first.error)
    return (
      <div className="notice" role="alert">
        <p>{first.error}</p>
        <button className="secondary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  if (!first.data) return <p role="status">Loading items…</p>;

  const pages = [first.data, ...more];
  const posts = pages.flatMap((page) => page.items);
  const cursor = pages[pages.length - 1].nextCursor;
  if (!posts.length) return <Empty query={query} />;

  async function loadMore() {
    setLoading(true);
    setError('');
    try {
      const next = new URLSearchParams(query);
      next.set('cursor', cursor!);
      const page = await api<Page<Post | StaffPost>>(`${path}?${next}`);
      setMore((previous) => [...previous, page]);
    } catch (caught) {
      setError((caught as Error).message);
    }
    setLoading(false);
  }

  return (
    <>
      <ul className="posts">
        {posts.map((item) =>
          'post' in item ? (
            <PostRow key={item.post.id} post={item.post} base="#/staff/posts/">
              <small>
                {item.responses.length}{' '}
                {item.responses.length === 1 ? 'response' : 'responses'}, from{' '}
                {item.reporterEmail}
              </small>
              {item.hiddenAt && <small className="error">Taken down</small>}
            </PostRow>
          ) : (
            <PostRow key={item.id} post={item} base="#/posts/" />
          ),
        )}
      </ul>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {cursor && (
        <button className="secondary" disabled={loading} onClick={loadMore}>
          {loading ? 'Loading…' : 'Show more'}
        </button>
      )}
    </>
  );
}

function Empty({ query }: { query: string }) {
  const params = new URLSearchParams(query);
  const items = `${params.has('state') ? 'resolved ' : ''}${params.get('kind')} items`;
  return (
    <div className="notice" role="status">
      {params.has('q') || params.has('location')
        ? `No ${items} match your search.`
        : `There are no ${items} right now.`}
    </div>
  );
}

function PostRow({
  post,
  base,
  children,
}: {
  post: Post;
  base: string;
  children?: ReactNode;
}) {
  return (
    <li>
      <a href={`${base}${encodeURIComponent(post.id)}`}>
        {post.photoUrl && <img src={post.photoUrl} alt="" loading="lazy" />}
        <span>
          <strong>{post.itemType}</strong>
          <small>
            {post.location ? locationName(post.location) : 'Location unknown'},{' '}
            {formatDate(post.eventDate ?? post.createdAt)}
          </small>
          {post.state === 'received' && (
            <small className="state">At the office</small>
          )}
          {children}
        </span>
      </a>
    </li>
  );
}

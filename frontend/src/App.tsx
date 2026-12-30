import { useEffect, useRef, useState } from 'react';
import Feed from './Feed';
import PostDetail from './PostDetail';
import PostForm from './PostForm';
import Staff from './Staff';

// Hash routes give shareable links without a router or server rewrites.
const readRoute = (hash = window.location.hash) => {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  return { path: path || '/', query };
};

export default function App() {
  const [{ path, query }, setRoute] = useState(() => readRoute());
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const onChange = (event: HashChangeEvent) => {
      const next = readRoute();
      setRoute(next);
      if (readRoute(new URL(event.oldURL).hash).path !== next.path) {
        window.scrollTo(0, 0);
        main.current?.focus();
      }
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return (
    <>
      <header>
        <a href="#/">
          Potomac Heights <strong>Lost &amp; Found</strong>
        </a>
      </header>
      <main ref={main} tabIndex={-1}>
        <Screen path={path} query={query} />
      </main>
      <footer>
        Posts and photos are public. Only staff can see your email, which isn’t
        verified. Everything is cleared at the end of the semester.{' '}
        <a href="#/staff">Staff sign in</a>
      </footer>
    </>
  );
}

function Screen({ path, query }: { path: string; query: string }) {
  if (path === '/') return <Feed query={query} />;
  if (path === '/staff' || path.startsWith('/staff/'))
    return <Staff path={path} query={query} />;
  if (path === '/report/lost') return <PostForm key="lost" kind="lost" />;
  if (path === '/report/found') return <PostForm key="found" kind="found" />;
  const id = path.match(/^\/posts\/([^/]+)$/)?.[1];
  if (id) return <PostDetail key={id} id={id} />;
  return (
    <>
      <h1>Page not found</h1>
      <a href="#/">Back to all items</a>
    </>
  );
}

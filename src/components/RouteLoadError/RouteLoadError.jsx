import { isRouteErrorResponse, useRouteError } from 'react-router-dom';

export default function RouteLoadError() {
  const error = useRouteError();
  const message = error instanceof Error ? error.message : String(error || '');
  const staleChunk = /failed to fetch dynamically imported module|importing a module script failed|chunkloaderror/i.test(message);

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f5f8f6', fontFamily: 'Arial, sans-serif' }}>
      <section style={{ width: 'min(100%, 520px)', padding: 32, border: '1px solid #dce9e1', borderRadius: 18, background: '#fff', boxShadow: '0 12px 36px rgba(18, 61, 43, .08)', textAlign: 'center' }}>
        <div style={{ color: '#087451', fontSize: 13, fontWeight: 800, letterSpacing: 2 }}>AHAARA</div>
        <h1 style={{ margin: '14px 0 8px', color: '#173d2f', fontSize: 24 }}>{staleChunk ? 'A website update is available' : 'This page could not be loaded'}</h1>
        <p style={{ margin: '0 0 24px', color: '#5f7067', lineHeight: 1.6 }}>
          {staleChunk
            ? 'Refresh the page to load the latest version and continue.'
            : isRouteErrorResponse(error)
              ? `The page returned an error (${error.status}). Please refresh and try again.`
              : 'Please refresh the page and try again.'}
        </p>
        <button type="button" onClick={() => window.location.reload()} style={{ minHeight: 44, padding: '0 24px', border: 0, borderRadius: 10, background: '#087451', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
          Refresh page
        </button>
      </section>
    </main>
  );
}

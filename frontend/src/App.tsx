import React, { Suspense, lazy } from 'react';
import { isBkoSurface } from '@rango/shared';
import { SiteApp } from './site/SiteApp';

const LazyBkoApp = lazy(() => import('./bko/BkoApp'));

export const App: React.FC = () => {
  const bkoActive = isBkoSurface(
    window.location.hostname,
    window.location.pathname,
    import.meta.env.VITE_SURFACE,
  );

  if (bkoActive) {
    return (
      <Suspense
        fallback={
          <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
            Carregando BKO Rango...
          </div>
        }
      >
        <LazyBkoApp />
      </Suspense>
    );
  }

  return <SiteApp />;
};

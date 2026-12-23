import React, { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './router';
import { ensureSeeded } from '@/database/seed';
import { BRAND } from '@/config/brand';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureSeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        console.error('Failed to initialize IndexedDB:', err);
        if (active) setError(err?.message ?? 'Database initialization error.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <BrandLogo size="lg" />
        <h1 className="mt-4 font-heading text-xl font-bold text-foreground">Unable to initialize local database</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-5 h-9 rounded-input bg-primary px-4 text-xs font-medium text-primary-foreground"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <BrandLogo size="lg" />
        <h1 className="mt-4 font-heading text-xl font-bold text-foreground">{BRAND.shortName}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{BRAND.tagline}</p>
        <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-surface-secondary">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Preparing local demonstration workspace…
        </p>
        <div className="mt-8">
          <DeveloperCredit />
        </div>
      </div>
    );
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
};

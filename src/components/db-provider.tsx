'use client';

import { useDbReady } from '@/db/use-db';

export function DbProvider({ children }: { children: React.ReactNode }) {
  const ready = useDbReady();

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading IDPA Trainer...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

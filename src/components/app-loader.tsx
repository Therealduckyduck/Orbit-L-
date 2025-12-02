
'use client';

import { useState, useEffect } from 'react';
import { AppClient } from './app-client';
import { Loader2 } from 'lucide-react';

export function AppLoader() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <AppClient />;
}

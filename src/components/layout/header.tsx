
"use client";

import type { Dispatch, SetStateAction } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Globe, View, Expand, Shrink } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Satellite } from '@/lib/satellites';
import { SidebarTrigger } from '../ui/sidebar';
import { useState, useEffect } from 'react';

type HeaderProps = {
  view: 'earth' | 'ar';
  setView: Dispatch<SetStateAction<'earth' | 'ar'>>;
  selectedSatellite: Satellite | null;
};

export function Header({ view, setView, selectedSatellite }: HeaderProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleFullscreenToggle = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  return (
    <header className="relative z-10 flex h-16 items-center justify-between border-b border-border bg-background/50 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="hidden md:flex" />
        <div className="flex items-center gap-2">
            <Image src="/logo.png" alt="OrbiT-L Logo" width={32} height={32} className="rounded-full" />
            <h1 className="text-xl font-bold tracking-tighter sm:text-2xl">OrbiT-L</h1>
        </div>
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-background/80 p-1">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView('earth')}
            className={cn('rounded-full', {
              'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground': view === 'earth',
            })}
          >
            <Globe className="mr-2 h-4 w-4" />
            Earth
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView('ar')}
            className={cn('rounded-full', {
              'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground': view === 'ar',
            })}
          >
            <View className="mr-2 h-4 w-4" />
            AR
          </Button>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
         <Button variant="ghost" size="icon" onClick={handleFullscreenToggle}>
          {isFullscreen ? <Shrink className="h-5 w-5" /> : <Expand className="h-5 w-5" />}
          <span className="sr-only">{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
        </Button>
        <div className="hidden items-center gap-2 text-right md:flex">
          {selectedSatellite && (
            <div>
              <p className="font-semibold">{selectedSatellite.name}</p>
              <p className="text-sm text-muted-foreground">{selectedSatellite.orbitType}</p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

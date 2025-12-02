"use client";

import type { CelestialPositions } from '@/lib/celestial-mechanics';
import { Card } from '@/components/ui/card';
import { Sun, Moon } from 'lucide-react';

type CelestialInfoOverlayProps = {
  celestialData: CelestialPositions | null;
};

export function CelestialInfoOverlay({ celestialData }: CelestialInfoOverlayProps) {
  if (!celestialData) {
    return null;
  }

  const { sun, moon } = celestialData;

  const getMoonPhaseName = (illumination: number) => {
    if (illumination < 5) return 'New Moon';
    if (illumination < 45) return 'Waxing Crescent';
    if (illumination < 55) return 'First Quarter';
    if (illumination < 95) return 'Waxing Gibbous';
    if (illumination <= 100) return 'Full Moon';
    // Note: Waning phases would require knowing if the moon is waxing or waning.
    // This simplified version just uses illumination.
    return 'Waning';
  };


  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-sm px-4">
      <Card className="bg-background/60 p-3 text-foreground backdrop-blur-sm">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="flex flex-col items-center justify-center gap-1">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Sun className="h-4 w-4 text-accent" /> Sun Today</h3>
            <p className="text-xs text-muted-foreground">{sun.isDaylight ? 'Daylight' : 'Night'}</p>
          </div>
          <div className="flex flex-col items-center justify-center gap-1">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Moon className="h-4 w-4 text-accent" /> Moon Tonight</h3>
            <p className="text-xs text-muted-foreground">
              {moon.illumination}% {getMoonPhaseName(moon.illumination)}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import type { Satellite } from '@/lib/satellites';

type SatelliteInfoPanelProps = {
  satellite: Satellite | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export function SatelliteInfoPanel({ satellite, isOpen, onOpenChange }: SatelliteInfoPanelProps) {
  if (!satellite) {
    return null;
  }

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader className="mb-6 text-left">
          <SheetTitle className="flex items-center gap-3 text-2xl">
            <satellite.icon className="h-8 w-8 text-accent" />
            {satellite.name}
          </SheetTitle>
          <SheetDescription>{satellite.orbitType}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4">
          <p className="text-muted-foreground">{satellite.description}</p>
          <div className="grid grid-cols-2 gap-4 rounded-lg border p-4">
            <div>
              <p className="text-sm text-muted-foreground">Altitude</p>
              <p className="font-semibold">{satellite.altitude.toLocaleString()} km</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Inclination</p>
              <p className="font-semibold">{satellite.inclination}°</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Period</p>
              <p className="font-semibold">{satellite.period} mins</p>
            </div>
             <div>
              <p className="text-sm text-muted-foreground">Eccentricity</p>
              <p className="font-semibold">{satellite.eccentricity}</p>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}


"use client";

import type { Satellite } from '@/lib/satellites';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SidebarHeader, SidebarGroup, SidebarGroupLabel, SidebarTrigger } from './ui/sidebar';

type SatelliteListProps = {
  satellites: Satellite[];
  selectedSatellite: Satellite | null;
  onSelect: (satellite: Satellite) => void;
};

export function SatelliteList({ satellites, selectedSatellite, onSelect }: SatelliteListProps) {
  return (
    <div className="flex h-full flex-col">
       <SidebarHeader className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Observatories</h2>
        <SidebarTrigger />
      </SidebarHeader>
      <ScrollArea className="flex-1">
        <SidebarGroup>
          <SidebarGroupLabel>Satellites</SidebarGroupLabel>
          <div className="flex flex-col gap-1 p-2 pt-0">
          {satellites.map((satellite) => (
            <Button
              key={satellite.id}
              variant="ghost"
              onClick={() => onSelect(satellite)}
              className={cn('w-full justify-start gap-2', {
                'bg-sidebar-accent text-sidebar-accent-foreground': selectedSatellite?.id === satellite.id,
              })}
            >
              <satellite.icon className="h-5 w-5 shrink-0 text-accent" />
              <div className="flex flex-col items-start">
                <span className="font-medium">{satellite.name}</span>
                <span className="text-xs text-muted-foreground">{satellite.orbitType}</span>
              </div>
            </Button>
          ))}
          </div>
        </SidebarGroup>
      </ScrollArea>
    </div>
  );
}

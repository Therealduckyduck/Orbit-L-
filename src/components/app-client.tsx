
"use client";

import { useState, useEffect } from 'react';
import type { Satellite } from '@/lib/satellites';
import { satellites } from '@/lib/satellites';
import { EarthView } from '@/components/views/earth-view';
import { ArView } from '@/components/views/ar-view';
import { Header } from '@/components/layout/header';
import { SatelliteList } from '@/components/satellite-list';
import { SatelliteInfoPanel } from '@/components/ui/satellite-info-panel';
import { Sidebar, SidebarContent, SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Loader2 } from 'lucide-react';

export function AppClient() {
  const [view, setView] = useState<'earth' | 'ar'>('earth');
  const [selectedSatellite, setSelectedSatellite] = useState<Satellite | null>(satellites[0]);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number, longitude: number } | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setIsLoadingLocation(false);
      },
      () => {
        console.warn('Could not get user location. Defaulting to Greenwich.');
        // Default to Greenwich, London
        setUserLocation({ latitude: 51.4779, longitude: -0.0015 });
        setIsLoadingLocation(false);
      }
    );
  }, []);
  
  const handleSelectSatellite = (satellite: Satellite) => {
    setSelectedSatellite(satellite);
    setIsPanelOpen(true);
  };
  
  if (isLoadingLocation) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarContent>
          <SatelliteList satellites={satellites} onSelect={handleSelectSatellite} selectedSatellite={selectedSatellite} />
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div className="flex flex-col h-full">
          <Header view={view} setView={setView} selectedSatellite={selectedSatellite} />
          <div className="flex-1 relative">
            <div className="absolute top-4 left-4 z-20 md:hidden">
              <SidebarTrigger />
            </div>
            {view === 'earth' ? (
              <EarthView onSatelliteClick={handleSelectSatellite} selectedSatellite={selectedSatellite} userLocation={userLocation} />
            ) : (
              <ArView selectedSatellite={selectedSatellite} userLocation={userLocation} />
            )}
          </div>
        </div>
      </SidebarInset>
      <SatelliteInfoPanel satellite={selectedSatellite} isOpen={isPanelOpen} onOpenChange={setIsPanelOpen} />
    </SidebarProvider>
  );
}

"use client";

import { useState, useEffect } from 'react';
import type { Satellite } from '@/lib/satellites';
import { satellites } from '@/lib/satellites';
import { EarthView } from '@/components/views/earth-view';
import { ArView } from '@/components/views/ar-view';
import { Header } from '@/components/layout/header';
import { SatelliteList } from '@/components/satellite-list';
import { SatelliteInfoPanel } from '@/components/ui/satellite-info-panel';
import { Sidebar, SidebarContent, SidebarInset, SidebarProvider, SidebarTrigger, SidebarHeader } from '@/components/ui/sidebar';
import { Button } from './ui/button';
import { PanelLeft } from 'lucide-react';

export function AppClient() {
  const [view, setView] = useState<'earth' | 'ar'>('earth');
  const [selectedSatellite, setSelectedSatellite] = useState<Satellite | null>(satellites[0]);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number, longitude: number } | null>(null);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        console.warn('Could not get user location. Defaulting to (0,0).');
        setUserLocation({ latitude: 0, longitude: 0 });
      }
    );
  }, []);
  
  const handleSelectSatellite = (satellite: Satellite) => {
    setSelectedSatellite(satellite);
    setIsPanelOpen(true);
  };
  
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
            {view === 'earth' ? (
              <EarthView onSatelliteClick={handleSelectSatellite} selectedSatellite={selectedSatellite} userLocation={userLocation} />
            ) : (
              <ArView selectedSatellite={selectedSatellite} userLocation={userLocation} />
            )}
            <div className="absolute top-4 left-4 md:hidden">
              <SidebarTrigger asChild>
                <Button variant="ghost" size="icon">
                  <PanelLeft />
                </Button>
              </SidebarTrigger>
            </div>
          </div>
        </div>
      </SidebarInset>
      <SatelliteInfoPanel satellite={selectedSatellite} isOpen={isPanelOpen} onOpenChange={setIsPanelOpen} />
    </SidebarProvider>
  );
}

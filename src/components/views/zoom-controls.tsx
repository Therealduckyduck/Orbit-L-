
"use client";

import { Button } from '@/components/ui/button';
import { Plus, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

type ZoomControlsProps = {
  onZoom: (direction: 'in' | 'out') => void;
  className?: string;
};

export function ZoomControls({ onZoom, className }: ZoomControlsProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Button size="icon" variant="outline" onClick={() => onZoom('in')} aria-label="Zoom in" className="bg-background/60 backdrop-blur-sm">
        <Plus className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="outline" onClick={() => onZoom('out')} aria-label="Zoom out" className="bg-background/60 backdrop-blur-sm">
        <Minus className="h-4 w-4" />
      </Button>
    </div>
  );
}

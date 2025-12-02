"use client";

import { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import type { Satellite } from '@/lib/satellites';
import { Button } from '@/components/ui/button';
import { Compass, Ban } from 'lucide-react';

type ArViewProps = {
  selectedSatellite: Satellite | null;
  userLocation: { latitude: number; longitude: number } | null;
};

export function ArView({ selectedSatellite }: ArViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  const requestPermission = async () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permissionState = await (DeviceOrientationEvent as any).requestPermission();
        if (permissionState === 'granted') {
          setPermissionGranted(true);
        } else {
          setPermissionGranted(false);
        }
      } catch (error) {
        setPermissionGranted(false);
      }
    } else {
      // For devices that don't require explicit permission
      setPermissionGranted(true);
    }
  };


  useEffect(() => {
    if (!permissionGranted) return;

    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    // Starfield
    const starVertices = [];
    for (let i = 0; i < 10000; i++) {
      const x = THREE.MathUtils.randFloatSpread(2000);
      const y = THREE.MathUtils.randFloatSpread(2000);
      const z = THREE.MathUtils.randFloatSpread(2000);
      starVertices.push(x, y, z);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
    
    // Add a marker for the selected satellite
    let satelliteMarker: THREE.Mesh | null = null;
    if (selectedSatellite) {
        const geometry = new THREE.SphereGeometry(0.5, 32, 32);
        const material = new THREE.MeshBasicMaterial({ color: 0xBE6AD9 });
        satelliteMarker = new THREE.Mesh(geometry, material);
        // Simplified position: place it somewhere in the "sky"
        satelliteMarker.position.set(5, 5, -20);
        scene.add(satelliteMarker);
    }

    const deviceOrientationHandler = (event: DeviceOrientationEvent) => {
      const { alpha, beta, gamma } = event;
      if (alpha == null || beta == null || gamma == null) return;
      
      const alphaRad = THREE.MathUtils.degToRad(alpha); // Z
      const betaRad = THREE.MathUtils.degToRad(beta); // X
      const gammaRad = THREE.MathUtils.degToRad(gamma); // Y

      camera.rotation.set(betaRad, gammaRad, alphaRad, 'YXZ');
    };

    window.addEventListener('deviceorientation', deviceOrientationHandler);
    
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
        camera.aspect = mount.clientWidth / mount.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(mount.clientWidth, mount.clientHeight);
    }
    
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('deviceorientation', deviceOrientationHandler);
      window.removeEventListener('resize', handleResize);
      if (mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [permissionGranted, selectedSatellite]);

  if (permissionGranted === null) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-4 text-center">
        <Compass className="h-16 w-16 text-accent" />
        <h2 className="text-2xl font-bold">Augmented Reality Sky View</h2>
        <p className="max-w-md text-muted-foreground">
          Point your device towards the sky to locate satellites. This feature requires access to your device's orientation sensors.
        </p>
        <Button onClick={requestPermission}>Enable AR View</Button>
      </div>
    );
  }

  if (permissionGranted === false) {
    return (
       <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-4 text-center">
        <Ban className="h-16 w-16 text-destructive" />
        <h2 className="text-2xl font-bold">Permission Denied</h2>
        <p className="max-w-md text-muted-foreground">
          Access to device orientation was denied. The AR view cannot be enabled. You can try to grant permission in your browser settings.
        </p>
      </div>
    );
  }

  return (
    <div ref={mountRef} className="h-full w-full">
        {!selectedSatellite && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <p className="rounded-full bg-background/50 px-4 py-2 text-foreground/80 backdrop-blur-sm">Select a satellite to begin tracking</p>
            </div>
        )}
    </div>
  );
}


"use client";

import { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import type { Satellite } from '@/lib/satellites';
import { Button } from '@/components/ui/button';
import { Compass, Ban, Video, VideoOff, Plus, Minus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

type ArViewProps = {
  selectedSatellite: Satellite | null;
};

export function ArView({ selectedSatellite }: ArViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const [orientationPermission, setOrientationPermission] = useState<boolean | null>(null);
  const [cameraPermission, setCameraPermission] = useState<boolean | null>(null);
  const { toast } = useToast();
  const [zoom, setZoom] = useState(1);

  const requestPermissions = async () => {
    // Request device orientation permission
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permissionState = await (DeviceOrientationEvent as any).requestPermission();
        if (permissionState === 'granted') {
          setOrientationPermission(true);
        } else {
          setOrientationPermission(false);
          toast({
            variant: 'destructive',
            title: 'Orientation Access Denied',
            description: 'AR view requires access to device orientation.',
          });
        }
      } catch (error) {
        setOrientationPermission(false);
      }
    } else {
      setOrientationPermission(true);
    }

    // Request camera permission
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraPermission(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setCameraPermission(false);
      toast({
        variant: 'destructive',
        title: 'Camera Access Denied',
        description: 'Please enable camera permissions in your browser settings.',
      });
    }
  };
  
  const handleZoom = (direction: 'in' | 'out') => {
    setZoom(prevZoom => {
        let newZoom = direction === 'in' ? prevZoom * 1.2 : prevZoom / 1.2;
        return Math.max(0.1, Math.min(10, newZoom));
    });
  }

  useEffect(() => {
    if (orientationPermission !== true || cameraPermission !== true) return;

    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 2000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    // Sun
    const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00, fog: false });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.set(-50, 20, -100);
    scene.add(sun);

    // Moon
    const moonTexture = new THREE.TextureLoader().load('https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_1k.jpg');
    const moonGeometry = new THREE.SphereGeometry(2, 32, 32);
    const moonMaterial = new THREE.MeshBasicMaterial({ map: moonTexture });
    const moon = new THREE.Mesh(moonGeometry, moonMaterial);
    moon.position.set(40, -15, -80);
    scene.add(moon);
    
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
    
    const deviceOrientationHandler = (event: DeviceOrientationEvent) => {
      const { alpha, beta, gamma } = event;
      if (alpha == null || beta == null || gamma == null) return;
      
      const alphaRad = THREE.MathUtils.degToRad(alpha);
      const betaRad = THREE.MathUtils.degToRad(beta);
      const gammaRad = THREE.MathUtils.degToRad(gamma);

      // 'YXZ' order is typically used for device orientation.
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
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [orientationPermission, cameraPermission]);

  useEffect(() => {
    if (!sceneRef.current) return;
    
    // Remove previous satellite marker
    const previousMarker = sceneRef.current.getObjectByName('satelliteMarker');
    if (previousMarker) {
      sceneRef.current.remove(previousMarker);
    }

    if (selectedSatellite) {
        const geometry = new THREE.SphereGeometry(0.5, 32, 32);
        const material = new THREE.MeshBasicMaterial({ color: 0xBE6AD9 });
        const satelliteMarker = new THREE.Mesh(geometry, material);
        satelliteMarker.name = 'satelliteMarker';
        // Simplified position: place it somewhere in the "sky"
        satelliteMarker.position.set(5, 5, -20);
        sceneRef.current.add(satelliteMarker);
    }
  }, [selectedSatellite]);

   useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.scale.set(zoom, zoom, zoom);
    }
  }, [zoom]);

  if (orientationPermission === null || cameraPermission === null) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-background p-4 text-center">
        <Compass className="h-16 w-16 text-accent" />
        <h2 className="text-2xl font-bold">Augmented Reality Sky View</h2>
        <p className="max-w-md text-muted-foreground">
          Point your device towards the sky to locate satellites. This feature requires access to your device's camera and orientation sensors.
        </p>
        <Button onClick={requestPermissions}><Video className="mr-2"/>Enable AR View</Button>
      </div>
    );
  }

  if (orientationPermission === false || cameraPermission === false) {
    return (
       <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-background p-4 text-center">
        <Ban className="h-16 w-16 text-destructive" />
        <h2 className="text-2xl font-bold">Permissions Denied</h2>
        <p className="max-w-md text-muted-foreground">
          Access to device camera or orientation was denied. The AR view cannot be enabled. You can grant permissions in your browser settings.
        </p>
         <Button onClick={requestPermissions}><VideoOff className="mr-2"/>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" autoPlay muted playsInline />
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      
      {!selectedSatellite && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
              <p className="inline-block rounded-full bg-background/50 px-4 py-2 text-foreground/80 backdrop-blur-sm">Select a satellite to begin tracking</p>
          </div>
      )}
      
       <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
        <Button size="icon" variant="outline" onClick={() => handleZoom('in')} aria-label="Zoom in">
          <Plus className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="outline" onClick={() => handleZoom('out')} aria-label="Zoom out">
          <Minus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

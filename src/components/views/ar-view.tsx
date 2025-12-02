
"use client";

import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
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
  const zoomableGroupRef = useRef<THREE.Group>(new THREE.Group());
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const labelRendererRef = useRef<CSS2DRenderer | null>(null);
  const controlsRef = useRef<any>(null); // For device orientation controls

  const [orientationPermission, setOrientationPermission] = useState<string | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const { toast } = useToast();
  const [zoom, setZoom] = useState(1);

  const requestPermissions = async () => {
    // Request device orientation permission
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permissionState = await (DeviceOrientationEvent as any).requestPermission();
        setOrientationPermission(permissionState);
        if (permissionState !== 'granted') {
          toast({
            variant: 'destructive',
            title: 'Orientation Access Denied',
            description: 'AR view requires access to device orientation.',
          });
        }
      } catch (error) {
        console.error('Orientation permission error:', error);
        setOrientationPermission('denied');
      }
    } else {
      // For non-iOS 13+ browsers, we assume it's granted if the event fires
      setOrientationPermission('granted');
    }

    // Request camera permission
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings.',
        });
      }
    }
  };
  
  const handleZoom = (direction: 'in' | 'out') => {
    setZoom(prevZoom => {
        let newZoom = direction === 'in' ? prevZoom * 1.2 : prevZoom / 1.2;
        return Math.max(0.1, Math.min(10, newZoom));
    });
  }

  const deviceOrientationHandler = useCallback((event: DeviceOrientationEvent) => {
    if (!cameraRef.current) return;
    const { alpha, beta, gamma } = event;
    if (alpha == null || beta == null || gamma == null) return;
    
    const alphaRad = THREE.MathUtils.degToRad(alpha);
    const betaRad = THREE.MathUtils.degToRad(beta);
    const gammaRad = THREE.MathUtils.degToRad(gamma);

    // 'YXZ' order is recommended for mobile devices
    cameraRef.current.rotation.set(betaRad, alphaRad, -gammaRad, 'YXZ');
  }, []);


  // Effect for permissions and basic setup
  useEffect(() => {
    if (orientationPermission !== 'granted' || hasCameraPermission !== true) return;

    const mount = mountRef.current;
    if (!mount || rendererRef.current) return; // Prevent re-initialization

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 2000);
    cameraRef.current = camera;
    
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(mount.clientWidth, mount.clientHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    mount.appendChild(labelRenderer.domElement);
    labelRendererRef.current = labelRenderer;

    const createLabel = (text: string) => {
      const div = document.createElement('div');
      div.className = 'ar-label';
      div.textContent = text;
      div.style.color = 'white';
      div.style.padding = '2px 5px';
      div.style.backgroundColor = 'rgba(0,0,0,0.5)';
      div.style.borderRadius = '4px';
      div.style.fontSize = '14px';
      return new CSS2DObject(div);
    };
    
    const zoomableGroup = zoomableGroupRef.current;
    scene.add(zoomableGroup);

    // Sun
    const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00, fog: false });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.set(-50, 20, -100);
    const sunLabel = createLabel('Sun');
    sunLabel.position.set(0, 6, 0);
    sun.add(sunLabel);
    zoomableGroup.add(sun);

    // Moon
    const moonTexture = new THREE.TextureLoader().load('https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_1k.jpg');
    const moonGeometry = new THREE.SphereGeometry(2, 32, 32);
    const moonMaterial = new THREE.MeshBasicMaterial({ map: moonTexture });
    const moon = new THREE.Mesh(moonGeometry, moonMaterial);
    moon.position.set(40, -15, -80);
    const moonLabel = createLabel('Moon');
    moonLabel.position.set(0, 3, 0);
    moon.add(moonLabel);
    zoomableGroup.add(moon);
    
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
    const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, transparent: true });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
    
    window.addEventListener('deviceorientation', deviceOrientationHandler, true);
    
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
        const currentMount = mountRef.current;
        if (!cameraRef.current || !rendererRef.current || !labelRendererRef.current || !currentMount) return;
        cameraRef.current.aspect = currentMount.clientWidth / currentMount.clientHeight;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
        labelRendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
    }
    
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('deviceorientation', deviceOrientationHandler, true);
      window.removeEventListener('resize', handleResize);

      const currentScene = sceneRef.current;
      currentScene?.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material?.dispose());
        }
      });

      const currentMount = mountRef.current;
      if (currentMount) {
          while (currentMount.firstChild) {
              currentMount.removeChild(currentMount.firstChild);
          }
      }
      
      rendererRef.current?.dispose();
      rendererRef.current = null;
      labelRendererRef.current = null;
      
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [orientationPermission, hasCameraPermission, deviceOrientationHandler]);

  // Effect for managing satellite objects
  useEffect(() => {
    const zoomableGroup = zoomableGroupRef.current;
    if (!zoomableGroup) return;
    
    // Remove previous satellite marker
    const previousMarker = zoomableGroup.getObjectByName('satelliteMarker');
    if (previousMarker) {
      // Clean up old label if it exists
      const oldLabel = previousMarker.children.find(child => child instanceof CSS2DObject);
      if (oldLabel) {
        previousMarker.remove(oldLabel);
      }
       zoomableGroup.remove(previousMarker);
    }

    if (selectedSatellite) {
        const geometry = new THREE.SphereGeometry(0.5, 32, 32);
        const material = new THREE.MeshBasicMaterial({ color: 0xBE6AD9 });
        const satelliteMarker = new THREE.Mesh(geometry, material);
        satelliteMarker.name = 'satelliteMarker';

        const labelDiv = document.createElement('div');
        labelDiv.className = 'ar-label';
        labelDiv.textContent = selectedSatellite.name;
        labelDiv.style.color = 'white';
        labelDiv.style.padding = '2px 5px';
        labelDiv.style.backgroundColor = 'rgba(0,0,0,0.5)';
        labelDiv.style.borderRadius = '4px';
        labelDiv.style.fontSize = '14px';

        const satLabel = new CSS2DObject(labelDiv);
        satLabel.position.set(0, 0.8, 0); // Offset from satellite
        satelliteMarker.add(satLabel);

        // Simplified position: place it somewhere in the "sky"
        satelliteMarker.position.set(0, 10, -50);
        zoomableGroup.add(satelliteMarker);
    }
  }, [selectedSatellite]);

   // Effect for zoom
   useEffect(() => {
    const zoomableGroup = zoomableGroupRef.current;
    if (zoomableGroup) {
      zoomableGroup.scale.set(zoom, zoom, zoom);
    }
  }, [zoom]);

  if (orientationPermission === null || hasCameraPermission === null) {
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

  if (orientationPermission !== 'granted' || hasCameraPermission === false) {
    return (
       <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-background p-4 text-center">
        <Ban className="h-16 w-16 text-destructive" />
        <h2 className="text-2xl font-bold">Permissions Denied</h2>
        <p className="max-w-md text-muted-foreground">
          { hasCameraPermission === false && "Access to device camera was denied. "}
          { orientationPermission !== 'granted' && "Access to device orientation was denied. "}
          The AR view cannot be enabled. You can grant permissions in your browser settings.
        </p>
         <Button onClick={requestPermissions}><VideoOff className="mr-2"/>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
       {hasCameraPermission && <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" autoPlay muted playsInline />}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      
       {!hasCameraPermission && (
          <div className="absolute inset-0 flex items-center justify-center bg-black">
              <Alert variant="destructive" className="w-auto">
                <AlertTitle>Camera Not Available</AlertTitle>
                <AlertDescription>
                  The AR view is limited without camera access.
                </AlertDescription>
              </Alert>
          </div>
       )}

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

    
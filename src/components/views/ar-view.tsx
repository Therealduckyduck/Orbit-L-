
"use client";

import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { Satellite } from '@/lib/satellites';
import { getCelestialPositions, CelestialPositions } from '@/lib/celestial-mechanics';
import { Button } from '@/components/ui/button';
import { Compass, Ban, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ZoomControls } from './zoom-controls';

type ArViewProps = {
  selectedSatellite: Satellite | null;
  userLocation: { latitude: number; longitude: number } | null;
};

const AR_DISTANCE = 500;

export function ArView({ selectedSatellite, userLocation }: ArViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const zoomableGroupRef = useRef<THREE.Group>(new THREE.Group());
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const labelRendererRef = useRef<CSS2DRenderer | null>(null);
  const starfieldRef = useRef<THREE.Mesh>();

  const [orientationPermission, setOrientationPermission] = useState<'granted' | 'denied' | 'prompt' | null>(null);
  const [celestialData, setCelestialData] = useState<CelestialPositions | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { toast } = useToast();
  const [zoom, setZoom] = useState(1);

  const requestPermissions = async () => {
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
      setOrientationPermission('granted');
    }
  };

  const calculatePositions = useCallback(() => {
    if (!userLocation) return;
    setIsLoading(true);
    const data = getCelestialPositions(userLocation.latitude, userLocation.longitude);
    setCelestialData(data);
    setIsLoading(false);
  }, [userLocation]);
  
  const handleZoom = (direction: 'in' | 'out') => {
    setZoom(prevZoom => {
        let newZoom = direction === 'in' ? prevZoom * 1.2 : prevZoom / 1.2;
        return Math.max(0.1, Math.min(10, newZoom));
    });
  }

  useEffect(() => {
    if (orientationPermission === null) {
      setIsLoading(false);
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        setOrientationPermission('prompt');
      } else {
        setOrientationPermission('granted');
      }
      return;
    }

    if (orientationPermission === 'granted' && userLocation) {
      calculatePositions();
    } else if (orientationPermission === 'granted' && !userLocation) {
      setIsLoading(true);
    } else {
      setIsLoading(false);
    }
  }, [orientationPermission, userLocation, calculatePositions]);
  
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || orientationPermission !== 'granted' || !celestialData) {
      return;
    }

    const scene = new THREE.Scene();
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
    
    const zoomableGroup = zoomableGroupRef.current;
    zoomableGroup.clear(); // Clear previous objects before adding new ones
    scene.add(zoomableGroup);

    const createLabel = (text: string, className = 'ar-label') => {
      const div = document.createElement('div');
      div.className = className;
      div.textContent = text;
      return new CSS2DObject(div);
    };
    
    const altAzToVec = (alt: number, az: number, dist: number) => {
      const altRad = THREE.MathUtils.degToRad(alt);
      const azRad = THREE.MathUtils.degToRad(az - 90); 
      const y = dist * Math.sin(altRad);
      const planeDist = dist * Math.cos(altRad);
      const x = planeDist * Math.cos(azRad);
      const z = planeDist * Math.sin(azRad);
      return new THREE.Vector3(x, y, -z);
    };

    const { sun: sunPos, moon: moonPos, isDaylight } = celestialData;

    if (isDaylight) {
      scene.background = new THREE.Color(0x87CEEB); // Sky blue
      scene.add(new THREE.AmbientLight(0xffffff, 0.8));
      const sunLight = new THREE.DirectionalLight(0xffffff, 1);
      sunLight.position.copy(altAzToVec(sunPos.altitude, sunPos.azimuth, 1000));
      scene.add(sunLight);
    } else {
      scene.background = new THREE.Color(0x0D192B); // Dark blue
      scene.add(new THREE.AmbientLight(0x404040));
      const starfieldTexture = new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.27.2/example/img/night-sky.png');
      const starfield = new THREE.Mesh(
          new THREE.SphereGeometry(1500, 64, 64),
          new THREE.MeshBasicMaterial({ map: starfieldTexture, side: THREE.BackSide })
      );
      starfieldRef.current = starfield;
      scene.add(starfield);
    }

    if (sunPos.isUp) {
      const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
      const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00, fog: false });
      const sun = new THREE.Mesh(sunGeometry, sunMaterial);
      sun.position.copy(altAzToVec(sunPos.altitude, sunPos.azimuth, AR_DISTANCE));
      const sunLabel = createLabel('Sun');
      sunLabel.position.set(0, 7, 0);
      sun.add(sunLabel);
      zoomableGroup.add(sun);
    }

    if (moonPos.isUp) {
      const moonTexture = new THREE.TextureLoader().load('https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_1k.jpg');
      const moonGeometry = new THREE.SphereGeometry(2, 32, 32);
      const moonMaterial = new THREE.MeshBasicMaterial({ map: moonTexture });
      const moon = new THREE.Mesh(moonGeometry, moonMaterial);
      moon.position.copy(altAzToVec(moonPos.altitude, moonPos.azimuth, AR_DISTANCE));
      const moonLabel = createLabel('Moon');
      moonLabel.position.set(0, 4, 0);
      moon.add(moonLabel);
      zoomableGroup.add(moon);
    }
    
    const horizonGroup = new THREE.Group();
    const horizonCircle = new THREE.Mesh(
      new THREE.RingGeometry(AR_DISTANCE - 1, AR_DISTANCE, 128),
      new THREE.MeshBasicMaterial({ color: 0xBE6AD9, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    horizonCircle.rotation.x = Math.PI / 2;
    horizonGroup.add(horizonCircle);
    
    const directions = { 'N': 0, 'E': 90, 'S': 180, 'W': 270 };
    Object.entries(directions).forEach(([dir, angle]) => {
        const label = createLabel(dir, 'ar-compass-label');
        const pos = altAzToVec(0, angle, AR_DISTANCE);
        label.position.copy(pos);
        horizonGroup.add(label);
    });
    scene.add(horizonGroup);
    
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(AR_DISTANCE * 4, AR_DISTANCE * 4),
      new THREE.MeshBasicMaterial({ color: isDaylight ? 0x4F7942 : 0x08101d, side: THREE.DoubleSide })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1;
    scene.add(ground);
    
    const deviceOrientationHandler = (event: DeviceOrientationEvent) => {
        if (!camera) return;
        const { alpha, beta, gamma } = event;
        if (alpha == null || beta == null || gamma == null) return;
        const alphaRad = THREE.MathUtils.degToRad(alpha);
        const betaRad = THREE.MathUtils.degToRad(beta);
        const gammaRad = THREE.MathUtils.degToRad(gamma);
        const euler = new THREE.Euler(betaRad, alphaRad, -gammaRad, 'YXZ');
        camera.quaternion.setFromEuler(euler);
    };
    
    window.addEventListener('deviceorientation', deviceOrientationHandler, true);
    
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if(!rendererRef.current || !labelRendererRef.current || !cameraRef.current) return;
      
      if (starfieldRef.current) {
        starfieldRef.current.quaternion.copy(cameraRef.current.quaternion).invert();
      }
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
        if (!mount) return;
        const { clientWidth, clientHeight } = mount;
        camera.aspect = clientWidth / clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(clientWidth, clientHeight);
        labelRenderer.setSize(clientWidth, clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
       window.removeEventListener('deviceorientation', deviceOrientationHandler, true);
       window.removeEventListener('resize', handleResize);
       if(animationFrameId) cancelAnimationFrame(animationFrameId);
       
       scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (Array.isArray(object.material)) {
            object.material.forEach(material => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });
      
      if (renderer.domElement && mount.contains(renderer.domElement)) {
         mount.removeChild(renderer.domElement);
       }
       if (labelRenderer.domElement && mount.contains(labelRenderer.domElement)) {
         mount.removeChild(labelRenderer.domElement);
       }
       renderer.dispose();
       rendererRef.current = null;
       labelRendererRef.current = null;
       cameraRef.current = null;
    };
  }, [celestialData, orientationPermission]);


  useEffect(() => {
    const zoomableGroup = zoomableGroupRef.current;
    if (!zoomableGroup || !celestialData) return;
    
    const previousMarker = zoomableGroup.getObjectByName('satelliteMarker');
    if (previousMarker) {
      zoomableGroup.remove(previousMarker);
    }

    if (selectedSatellite && userLocation) {
        // Use a deterministic but varied pseudo-position for visualization
        const pseudoAlt = 30 + (selectedSatellite.id.charCodeAt(0) % 30);
        const pseudoAz = (selectedSatellite.id.length * 25) % 360;

        const geometry = new THREE.SphereGeometry(0.5, 32, 32);
        const material = new THREE.MeshBasicMaterial({ color: 0xBE6AD9 });
        const satelliteMarker = new THREE.Mesh(geometry, material);
        satelliteMarker.name = 'satelliteMarker';

        const labelDiv = document.createElement('div');
        labelDiv.className = 'ar-label';
        labelDiv.textContent = selectedSatellite.name;

        const satLabel = new CSS2DObject(labelDiv);
        satLabel.position.set(0, 0.8, 0); 
        satelliteMarker.add(satLabel);
        
        const altAzToVec = (alt: number, az: number, dist: number) => {
          const altRad = THREE.MathUtils.degToRad(alt);
          const azRad = THREE.MathUtils.degToRad(az - 90);
          const y = dist * Math.sin(altRad);
          const planeDist = dist * Math.cos(altRad);
          const x = planeDist * Math.cos(azRad);
          const z = planeDist * Math.sin(azRad);
          return new THREE.Vector3(x, y, -z);
        };
        satelliteMarker.position.copy(altAzToVec(pseudoAlt, pseudoAz, AR_DISTANCE));
        zoomableGroup.add(satelliteMarker);
    }
  }, [selectedSatellite, userLocation, celestialData]);

   useEffect(() => {
    const zoomableGroup = zoomableGroupRef.current;
    if (zoomableGroup) {
      zoomableGroup.scale.set(zoom, zoom, zoom);
    }
  }, [zoom]);
  
  if (isLoading || !userLocation) {
     return (
       <div className="flex h-full w-full items-center justify-center bg-background">
         <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
       </div>
     );
  }

  if (orientationPermission === 'prompt') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-background p-4 text-center">
        <Compass className="h-16 w-16 text-accent" />
        <h2 className="text-2xl font-bold">Augmented Reality Sky View</h2>
        <p className="max-w-md text-muted-foreground">
          This feature requires access to your device's orientation sensors to overlay celestial data on your screen.
        </p>
        <Button onClick={requestPermissions}>Enable AR View</Button>
      </div>
    );
  }

  if (orientationPermission === 'denied') {
    return (
       <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-background p-4 text-center">
        <Ban className="h-16 w-16 text-destructive" />
        <h2 className="text-2xl font-bold">Permissions Denied</h2>
        <p className="max-w-md text-muted-foreground">
          Access to device orientation was denied. The AR view cannot be enabled. You can grant permissions in your browser or device settings.
        </p>
         <Button onClick={requestPermissions}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <style>{`
        .ar-label {
          color: white;
          padding: 2px 5px;
          background-color: rgba(0,0,0,0.5);
          border-radius: 4px;
          font-size: 14px;
          text-shadow: 1px 1px 2px black;
          white-space: nowrap;
        }
        .ar-compass-label {
           color: #BE6AD9;
           font-size: 18px;
           font-weight: bold;
           text-shadow: 1px 1px 3px black;
        }
      `}</style>
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      
      {!selectedSatellite && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
              <p className="inline-block rounded-full bg-background/50 px-4 py-2 text-foreground/80 backdrop-blur-sm">Select a satellite to begin tracking</p>
          </div>
      )}
      
       <ZoomControls onZoom={handleZoom} className="absolute bottom-8 right-4 z-10" />
    </div>
  );
}

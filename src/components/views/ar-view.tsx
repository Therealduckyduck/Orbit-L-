
"use client";

import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { Satellite } from '@/lib/satellites';
import { getCelestialPositions, CelestialPositions } from '@/lib/celestial-mechanics';
import { Button } from '@/components/ui/button';
import { Compass, Ban, Loader2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ZoomControls } from './zoom-controls';
import { CelestialInfoOverlay } from './celestial-info-overlay';

type ArViewProps = {
  selectedSatellite: Satellite | null;
  userLocation: { latitude: number; longitude: number } | null;
  isManualControl?: boolean;
};

const AR_DISTANCE = 500;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 10;
const ZOOM_STEP = 1.2;


// Helper function to dispose Three.js objects
const disposeObject = (object: THREE.Object3D) => {
    if (object instanceof THREE.Mesh) {
    object.geometry.dispose();
    
    if (Array.isArray(object.material)) {
        object.material.forEach(material => {
        if (material.map) material.map.dispose();
        material.dispose();
        });
    } else {
        if (object.material.map) object.material.map.dispose();
        object.material.dispose();
    }
    }
    
    // This is a workaround for CSS2DObject not having a dispose method
    if (object instanceof CSS2DObject) {
        if (object.element.parentNode) {
            object.element.parentNode.removeChild(object.element);
        }
    }

    // Recursively clear children
    while (object.children.length > 0) {
        const child = object.children[0];
        object.remove(child); // Remove first
        disposeObject(child); // Then dispose
    }
};


export function ArView({ selectedSatellite, userLocation, isManualControl = false }: ArViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const zoomableGroupRef = useRef<THREE.Group>(new THREE.Group());
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const labelRendererRef = useRef<CSS2DRenderer | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const textureLoaderRef = useRef(new THREE.TextureLoader());
  
  const [orientationPermission, setOrientationPermission] = useState<'granted' | 'denied' | 'prompt' | null>(null);
  const [celestialData, setCelestialData] = useState<CelestialPositions | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [zoom, setZoom] = useState(1);

  const { toast } = useToast();

  const requestPermissions = useCallback(async () => {
    if (typeof window === 'undefined') return;
    
    // Check if device orientation is supported
    if (!('DeviceOrientationEvent' in window)) {
      toast({
        variant: 'destructive',
        title: 'Device Not Supported',
        description: 'Your device does not support orientation sensors.',
      });
      setOrientationPermission('denied');
      return;
    }

    // iOS 13+ requires permission request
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
        toast({
          variant: 'destructive',
          title: 'Permission Error',
          description: 'Failed to request orientation permission.',
        });
      }
    } else {
      // Non-iOS devices or browsers that don't require explicit permission
      setOrientationPermission('granted');
    }
  }, [toast]);

  const calculatePositions = useCallback(() => {
    if (!userLocation) return;
    setIsLoading(true);
    try {
      const data = getCelestialPositions(userLocation.latitude, userLocation.longitude);
      setCelestialData(data);
    } catch (error) {
      console.error('Failed to calculate celestial positions:', error);
      toast({
        variant: 'destructive',
        title: 'Calculation Error',
        description: 'Failed to calculate celestial positions.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [userLocation, toast]);

  const handleZoom = useCallback((direction: 'in' | 'out') => {
    setZoom(prevZoom => {
      let newZoom = direction === 'in' ? prevZoom * ZOOM_STEP : prevZoom / ZOOM_STEP;
      return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
    });
  }, []);

  const handleManualPan = (dx: number, dy: number) => {
    if (cameraRef.current) {
      const euler = new THREE.Euler().setFromQuaternion(cameraRef.current.quaternion, 'YXZ');
      euler.y -= dx * 0.01;
      euler.x -= dy * 0.01;
      euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.x));
      cameraRef.current.quaternion.setFromEuler(euler);
    }
  };

  useEffect(() => {
    const initPermission = () => {
      if (typeof window === 'undefined') return;

      setIsLoading(true);
      if (isManualControl) {
        setOrientationPermission('granted');
      } else if ('DeviceOrientationEvent' in window) {
        if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
          setOrientationPermission('prompt');
        } else {
          setOrientationPermission('granted');
        }
      } else {
        setOrientationPermission('denied');
        toast({
          variant: 'destructive',
          title: 'Device Not Supported',
          description: 'Your device does not support orientation sensors.',
        });
      }
      setIsLoading(false);
    };

    initPermission();
  }, [toast, isManualControl]);

  useEffect(() => {
    if (orientationPermission === 'granted' && userLocation) {
      calculatePositions();
    }
  }, [orientationPermission, userLocation, calculatePositions]);
  
  const altAzToVec = useCallback((alt: number, az: number, dist: number) => {
    const altRad = THREE.MathUtils.degToRad(alt);
    const azRad = THREE.MathUtils.degToRad(az - 90);
    const y = dist * Math.sin(altRad);
    const planeDist = dist * Math.cos(altRad);
    const x = planeDist * Math.cos(azRad);
    const z = planeDist * Math.sin(azRad);
    return new THREE.Vector3(x, y, -z);
  }, []);

  const createCelestialBody = useCallback((
    type: 'sun' | 'moon',
    position: { altitude: number; azimuth: number; isUp: boolean },
    scene: THREE.Scene
  ) => {
    if (!position.isUp) return null;

    const distance = AR_DISTANCE;
    const pos = altAzToVec(position.altitude, position.azimuth, distance);
    
    let mesh: THREE.Mesh;
    
    if (type === 'sun') {
      const geometry = new THREE.SphereGeometry(5, 32, 32);
      const material = new THREE.MeshBasicMaterial({ color: 0xffff00, fog: false });
      mesh = new THREE.Mesh(geometry, material);
      const sunLight = new THREE.PointLight(0xffffff, 3, AR_DISTANCE * 4);
      mesh.add(sunLight);
    } else { // moon
      const geometry = new THREE.SphereGeometry(2, 32, 32);
      const material = new THREE.MeshStandardMaterial({ 
        map: textureLoaderRef.current?.load('https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_1k.jpg'),
        roughness: 0.9,
        metalness: 0.1
      });
      mesh = new THREE.Mesh(geometry, material);
    }
    
    mesh.position.copy(pos);
    
    const labelDiv = document.createElement('div');
    labelDiv.className = 'ar-label';
    labelDiv.textContent = type.charAt(0).toUpperCase() + type.slice(1);
    const label = new CSS2DObject(labelDiv);
    label.position.set(0, type === 'sun' ? 7 : 4, 0);
    mesh.add(label);
    
    return mesh;
  }, [altAzToVec]);

  // Main Three.js setup effect
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || orientationPermission !== 'granted' || !celestialData) {
      return;
    }
    
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 2000);
    cameraRef.current = camera;
    
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setClearColor(0x000000, 0);
    rendererRef.current = renderer;
    mount.appendChild(renderer.domElement);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(mount.clientWidth, mount.clientHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    labelRendererRef.current = labelRenderer;
    mount.appendChild(labelRenderer.domElement);
    
    const zoomableGroup = zoomableGroupRef.current;
    zoomableGroup.clear();
    scene.add(zoomableGroup);

    const { sun: sunPos, moon: moonPos, isDaylight } = celestialData;

    if (isDaylight) {
      scene.background = new THREE.Color(0x87CEEB);
      scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    } else {
      scene.background = new THREE.Color(0x0D192B);
      scene.add(new THREE.AmbientLight(0x404040, 0.5));
      if (textureLoaderRef.current) {
        textureLoaderRef.current.load(
          'https://unpkg.com/three-globe@2.27.2/example/img/night-sky.png',
          (texture) => {
            const starfield = new THREE.Mesh(
              new THREE.SphereGeometry(1500, 64, 64),
              new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, transparent: true })
            );
            scene.add(starfield);
          }
        );
      }
    }
    
    const sun = createCelestialBody('sun', sunPos, scene);
    if (sun) zoomableGroup.add(sun);
    
    const moon = createCelestialBody('moon', moonPos, scene);
    if (moon) zoomableGroup.add(moon);
    
    const horizonGroup = new THREE.Group();
    const horizonCircle = new THREE.Mesh(
      new THREE.RingGeometry(AR_DISTANCE - 1, AR_DISTANCE, 64),
      new THREE.MeshBasicMaterial({ color: 0xBE6AD9, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    horizonCircle.rotation.x = Math.PI / 2;
    horizonGroup.add(horizonCircle);
    
    const directions = { 'N': 0, 'E': 90, 'S': 180, 'W': 270 };
    Object.entries(directions).forEach(([dir, angle]) => {
      const labelDiv = document.createElement('div');
      labelDiv.className = 'ar-compass-label';
      labelDiv.textContent = dir;
      const label = new CSS2DObject(labelDiv);
      const pos = altAzToVec(0, angle, AR_DISTANCE);
      label.position.copy(pos);
      horizonGroup.add(label);
    });
    scene.add(horizonGroup);
    
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(AR_DISTANCE * 4, AR_DISTANCE * 4, 10, 10),
      new THREE.MeshBasicMaterial({ color: isDaylight ? 0x4F7942 : 0x08101d, side: THREE.DoubleSide })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1;
    scene.add(ground);
    
    const deviceOrientationHandler = (event: DeviceOrientationEvent) => {
      if (isManualControl) return; // Ignore sensor data in manual mode
      const { alpha, beta, gamma } = event;
      if (alpha == null || beta == null || gamma == null) return;
      
      const alphaRad = THREE.MathUtils.degToRad(alpha || 0);
      const betaRad = THREE.MathUtils.degToRad(beta || 0);
      const gammaRad = THREE.MathUtils.degToRad(gamma || 0);
      
      const euler = new THREE.Euler(betaRad, alphaRad, -gammaRad, 'YXZ');
      camera.quaternion.setFromEuler(euler);
    };
    
    // Only add listener if not in manual mode
    if (!isManualControl) {
        window.addEventListener('deviceorientation', deviceOrientationHandler, true);
    }
    
    const animate = () => {
      animationFrameIdRef.current = requestAnimationFrame(animate);
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    
    animate();
    
    const handleResize = () => {
      const { clientWidth, clientHeight } = mount;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
      labelRenderer.setSize(clientWidth, clientHeight);
    };
    window.addEventListener('resize', handleResize);
    
    return () => {
      if (!isManualControl) {
        window.removeEventListener('deviceorientation', deviceOrientationHandler, true);
      }
      window.removeEventListener('resize', handleResize);
      
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
        animationFrameIdRef.current = null;
      }

      scene.clear();
      renderer.dispose();
      
      if (renderer && mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
      if (labelRenderer && mount.contains(labelRenderer.domElement)) {
        mount.removeChild(labelRenderer.domElement);
      }
      labelRenderer.domElement.innerHTML = '';
      
      scene.traverse(disposeObject);
      sceneRef.current = null;
    };
  }, [celestialData, orientationPermission, createCelestialBody, altAzToVec, isManualControl]);

  // Update satellite marker effect
  useEffect(() => {
    const zoomableGroup = zoomableGroupRef.current;
    if (!zoomableGroup || !celestialData) return;
    
    const previousMarker = zoomableGroup.getObjectByName('satelliteMarker');
    if (previousMarker) {
      disposeObject(previousMarker);
      zoomableGroup.remove(previousMarker);
    }

    if (selectedSatellite && !selectedSatellite.isMoon && userLocation) {
      const pseudoAlt = 30 + (selectedSatellite.id.charCodeAt(0) % 30);
      const pseudoAz = (selectedSatellite.id.length * 25) % 360;

      const geometry = new THREE.SphereGeometry(0.5, 16, 16);
      const material = new THREE.MeshBasicMaterial({ color: 0xBE6AD9 });
      const satelliteMarker = new THREE.Mesh(geometry, material);
      satelliteMarker.name = 'satelliteMarker';

      const labelDiv = document.createElement('div');
      labelDiv.className = 'ar-label';
      labelDiv.textContent = selectedSatellite.name;
      const satLabel = new CSS2DObject(labelDiv);
      satLabel.position.set(0, 0.8, 0);
      satelliteMarker.add(satLabel);
      
      satelliteMarker.position.copy(altAzToVec(pseudoAlt, pseudoAz, AR_DISTANCE));
      zoomableGroup.add(satelliteMarker);
    }
  }, [selectedSatellite, userLocation, celestialData, altAzToVec]);
  
  useEffect(() => {
    zoomableGroupRef.current.scale.setScalar(zoom);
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

  if (orientationPermission === 'denied' && !isManualControl) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-background p-4 text-center">
        <Ban className="h-16 w-16 text-destructive" />
        <h2 className="text-2xl font-bold">Permissions Denied</h2>
        <p className="max-w-md text-muted-foreground">
          Access to device orientation was denied. The AR view cannot be enabled. 
          You can grant permissions in your browser or device settings.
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
          pointer-events: none;
        }
        .ar-compass-label {
          color: #BE6AD9;
          font-size: 18px;
          font-weight: bold;
          text-shadow: 1px 1px 3px black;
          pointer-events: none;
        }
      `}</style>
      
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      
      <CelestialInfoOverlay celestialData={celestialData} />
      
      {!selectedSatellite && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
          <p className="inline-block rounded-full bg-background/50 px-4 py-2 text-foreground/80 backdrop-blur-sm">
            Select a satellite to begin tracking
          </p>
        </div>
      )}
      
      <ZoomControls 
        onZoom={handleZoom} 
        className="absolute bottom-24 right-4 z-10" 
      />

      {isManualControl && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 grid grid-cols-3 grid-rows-3 w-36 h-36">
          <Button variant="outline" className="col-start-2 row-start-1" onClick={() => handleManualPan(0, 1)}>
            <ArrowUp />
          </Button>
          <Button variant="outline" className="col-start-1 row-start-2" onClick={() => handleManualPan(-1, 0)}>
            <ArrowLeft />
          </Button>
          <Button variant="outline" className="col-start-3 row-start-2" onClick={() => handleManualPan(1, 0)}>
            <ArrowRight />
          </Button>
          <Button variant="outline" className="col-start-2 row-start-3" onClick={() => handleManualPan(0, -1)}>
            <ArrowDown />
          </Button>
        </div>
      )}
    </div>
  );
}


"use client";

import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { getSatellitePosition } from '@/lib/orbital-mechanics';
import type { Satellite } from '@/lib/satellites';
import { satellites } from '@/lib/satellites';
import { Button } from '@/components/ui/button';
import { Plus, Minus } from 'lucide-react';

type EarthViewProps = {
  selectedSatellite: Satellite | null;
  onSatelliteClick: (satellite: Satellite) => void;
  userLocation: { latitude: number; longitude: number } | null;
};

const EARTH_RADIUS = 6371; // Visual radius in the scene, not real km
const MIN_ZOOM = 7000;
const MAX_ZOOM = 200000;
const ZOOM_SPEED = 5000;

export function EarthView({ selectedSatellite, onSatelliteClick, userLocation }: EarthViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const userMarkerRef = useRef<THREE.Mesh>();
  const masterGroupRef = useRef<THREE.Group>(new THREE.Group());
  const cameraRef = useRef<THREE.PerspectiveCamera>();
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const labelRendererRef = useRef<CSS2DRenderer>();


  const handleZoom = (direction: 'in' | 'out') => {
    if (cameraRef.current) {
      const newZ = cameraRef.current.position.z + (direction === 'in' ? -ZOOM_SPEED : ZOOM_SPEED);
      cameraRef.current.position.z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZ));
    }
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 100000);
    camera.position.z = 15000;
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

    const masterGroup = masterGroupRef.current;
    scene.add(masterGroup);

    // Lighting
    scene.add(new THREE.AmbientLight(0xcccccc));
    const light = new THREE.DirectionalLight(0xffffff, 1.5);
    light.position.set(5, 3, 5);
    scene.add(light);
    
    // Earth
    const earthGeometry = new THREE.SphereGeometry(EARTH_RADIUS, 64, 64);
    const earthMaterial = new THREE.MeshPhongMaterial({
      map: new THREE.TextureLoader().load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg'),
      bumpMap: new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.27.2/example/img/earth-topology.png'),
      bumpScale: 0.05,
      specularMap: new THREE.TextureLoader().load('https://unpkg.com/three-globe/example/img/earth-water.png'),
      specular: new THREE.Color('grey'),
    });
    const earth = new THREE.Mesh(earthGeometry, earthMaterial);
    masterGroup.add(earth);

    // Starfield
    const starfieldTexture = new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.27.2/example/img/night-sky.png');
    const starfield = new THREE.Mesh(
        new THREE.SphereGeometry(90000, 64, 64),
        new THREE.MeshBasicMaterial({ map: starfieldTexture, side: THREE.BackSide })
    );
    scene.add(starfield);

    // User Location Marker
    const userMarkerGeometry = new THREE.SphereGeometry(50, 16, 16);
    const userMarkerMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const userMarker = new THREE.Mesh(userMarkerGeometry, userMarkerMaterial);
    userMarker.visible = false;
    masterGroup.add(userMarker);
    userMarkerRef.current = userMarker;

    // Satellites and Orbits
    const satelliteGroup = new THREE.Group();
    masterGroup.add(satelliteGroup);

    const satelliteObjects: { mesh: THREE.Mesh; satellite: Satellite, line: THREE.Line, label: CSS2DObject }[] = [];
    satellites.forEach(satellite => {
      const orbitPoints = [];
      const periodInSeconds = satellite.period * 60;
      for (let i = 0; i <= 360; i++) {
        const time = (i / 360) * periodInSeconds * 1000;
        const pos = getSatellitePosition(satellite, time);
        orbitPoints.push(pos);
      }

      const orbitGeometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);
      const orbitMaterial = new THREE.LineBasicMaterial({ color: 0xBE6AD9, transparent: true, opacity: 0.3 });
      const orbitLine = new THREE.Line(orbitGeometry, orbitMaterial);
      satelliteGroup.add(orbitLine);
      
      const satGeometry = new THREE.SphereGeometry(100, 16, 16);
      const satMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const satMesh = new THREE.Mesh(satGeometry, satMaterial);
      satMesh.userData = { satellite }; // Store satellite data
      satelliteGroup.add(satMesh);

      const labelDiv = document.createElement('div');
      labelDiv.className = 'satellite-label';
      labelDiv.textContent = satellite.name;
      labelDiv.style.color = 'white';
      labelDiv.style.fontSize = '12px';
      labelDiv.style.textShadow = '1px 1px 2px black';
      labelDiv.style.whiteSpace = 'nowrap';

      const satLabel = new CSS2DObject(labelDiv);
      satLabel.position.set(0, 150, 0); // Offset from satellite
      satMesh.add(satLabel);

      satelliteObjects.push({ mesh: satMesh, satellite, line: orbitLine, label: satLabel });
    });

    // Controls
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let clickTimeout: number | null = null;


    const getPointerPosition = (e: MouseEvent | TouchEvent) => {
        if (e instanceof MouseEvent) {
            return { x: e.offsetX, y: e.offsetY };
        }
        if (e.touches && e.touches.length > 0) {
            const rect = (e.target as HTMLElement).getBoundingClientRect();
            return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
        }
        return { x: 0, y: 0 };
    }

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
        isDragging = false;
        previousMousePosition = getPointerPosition(e);
        clickTimeout = window.setTimeout(() => {
          isDragging = true;
        }, 200);
    };

    const onPointerUp = (e: MouseEvent | TouchEvent) => {
        if(clickTimeout) {
          clearTimeout(clickTimeout);
          clickTimeout = null;
        }
        if (!isDragging) {
           onClick(e);
        }
        isDragging = false; 
    };

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging) return;
      e.preventDefault();
      const pos = getPointerPosition(e);
      const deltaMove = { x: pos.x - previousMousePosition.x, y: pos.y - previousMousePosition.y };
      
      const rotationQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        THREE.MathUtils.degToRad(deltaMove.y * 0.5),
        THREE.MathUtils.degToRad(deltaMove.x * 0.5),
        0, 'YXZ'
      ));

      masterGroup.quaternion.multiplyQuaternions(rotationQuaternion, masterGroup.quaternion);

      previousMousePosition = pos;
    };
    const onWheel = (e: WheelEvent) => {
        const newZ = camera.position.z + e.deltaY * 20;
        camera.position.z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZ));
    };
    
    mount.addEventListener('mousedown', onPointerDown as EventListener);
    mount.addEventListener('mouseup', onPointerUp as EventListener);
    mount.addEventListener('mouseleave', onPointerUp as EventListener);
    mount.addEventListener('mousemove', onPointerMove as EventListener);

    mount.addEventListener('touchstart', onPointerDown as EventListener, { passive: false });
    mount.addEventListener('touchend', onPointerUp as EventListener);
    mount.addEventListener('touchmove', onPointerMove as EventListener, { passive: false });

    mount.addEventListener('wheel', onWheel);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onClick = (event: MouseEvent | TouchEvent) => {
        const pos = getPointerPosition(event);
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((pos.x) / rect.width) * 2 - 1;
        pointer.y = -((pos.y) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        
        const satMeshes = satelliteObjects.map(s => s.mesh);
        const intersects = raycaster.intersectObjects(satMeshes);
        
        if (intersects.length > 0) {
            onSatelliteClick(intersects[0].object.userData.satellite);
        }
    }

    let animationFrameId: number;
    // Animation loop
    const animate = (time: number) => {
      animationFrameId = requestAnimationFrame(animate);
      
      satelliteObjects.forEach(({ mesh, satellite }) => {
        const position = getSatellitePosition(satellite, time);
        mesh.position.copy(position);
      });
      
      satelliteObjects.forEach(({ mesh, satellite, line, label }) => {
        const isSelected = selectedSatellite?.id === satellite.id;
        (mesh.material as THREE.MeshBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0xffffff);
        (mesh.scale).set(isSelected ? 2 : 1, isSelected ? 2 : 1, isSelected ? 2 : 1);
        (line.material as THREE.LineBasicMaterial).opacity = isSelected ? 0.9 : 0.3;
        (line.material as THREE.LineBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0x888888);
        label.visible = isSelected;
      });

      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    animate(0);

    // Resize handler
    const handleResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      labelRenderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      mount.removeEventListener('mousedown', onPointerDown as EventListener);
      mount.removeEventListener('mouseup', onPointerUp as EventListener);
      mount.removeEventListener('mouseleave', onPointerUp as EventListener);
      mount.removeEventListener('mousemove', onPointerMove as EventListener);
      mount.removeEventListener('touchstart', onPointerDown as EventListener);
      mount.removeEventListener('touchend', onPointerUp as EventListener);
      mount.removeEventListener('touchmove', onPointerMove as EventListener);
      mount.removeEventListener('wheel', onWheel);

       // Dispose of Three.js objects
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry) object.geometry.dispose();
          if (Array.isArray(object.material)) {
            object.material.forEach(material => material.dispose());
          } else if (object.material) {
            object.material.dispose();
          }
        }
      });
      masterGroup.clear(); // This should remove all objects from the master group

      if (rendererRef.current && mount.contains(rendererRef.current.domElement)) {
        mount.removeChild(rendererRef.current.domElement);
      }
      renderer.dispose();
       if (labelRendererRef.current && mount.contains(labelRendererRef.current.domElement)) {
        mount.removeChild(labelRendererRef.current.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (userLocation && userMarkerRef.current) {
        const latRad = THREE.MathUtils.degToRad(userLocation.latitude);
        const lonRad = THREE.MathUtils.degToRad(-userLocation.longitude); // west is positive

        const x = EARTH_RADIUS * Math.cos(latRad) * Math.cos(lonRad);
        const y = EARTH_RADIUS * Math.sin(latRad);
        const z = EARTH_RADIUS * Math.cos(latRad) * Math.sin(lonRad);
        
        userMarkerRef.current.position.set(x, y, z);
        userMarkerRef.current.visible = true;
    }
  }, [userLocation]);

  // Separate effect to handle satellite selection changes to avoid re-creating the entire scene
  useEffect(() => {
    const masterGroup = masterGroupRef.current;
    const satelliteGroup = masterGroup.children.find(child => child instanceof THREE.Group && child.children.some(c => c.userData.satellite));
    
    if (satelliteGroup) {
      satelliteGroup.children.forEach(child => {
        if (child instanceof THREE.Line) {
          const line = child as THREE.Line;
          const satObject = masterGroup.children.find(c => c instanceof THREE.Mesh && c.userData.satellite && c.userData.satellite.id === (line.userData.satelliteId as string));
          if (satObject) {
            const isSelected = selectedSatellite?.id === (satObject as any).userData.satellite.id;
             (line.material as THREE.LineBasicMaterial).opacity = isSelected ? 0.9 : 0.3;
             (line.material as THREE.LineBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0x888888);
          }
        } else if (child instanceof THREE.Mesh && child.userData.satellite) {
            const mesh = child as THREE.Mesh;
            const isSelected = selectedSatellite?.id === mesh.userData.satellite.id;
            (mesh.material as THREE.MeshBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0xffffff);
            mesh.scale.set(isSelected ? 2 : 1, isSelected ? 2 : 1, isSelected ? 2 : 1);
            const label = mesh.children[0] as CSS2DObject;
            if(label) label.visible = isSelected;
        }
      });
    }
  }, [selectedSatellite]);


  return (
    <div className="relative h-full w-full">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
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

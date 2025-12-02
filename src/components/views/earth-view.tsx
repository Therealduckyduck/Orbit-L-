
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
const MIN_ZOOM = 3000;
const MAX_ZOOM = 40000;
const ZOOM_SPEED = 1000;

export function EarthView({ selectedSatellite, onSatelliteClick, userLocation }: EarthViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const userMarkerRef = useRef<THREE.Mesh>();
  const masterGroupRef = useRef<THREE.Group>(new THREE.Group());
  const cameraRef = useRef<THREE.PerspectiveCamera>();
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const labelRendererRef = useRef<CSS2DRenderer>();
  const animationFrameIdRef = useRef<number>();
  const satelliteObjectsRef = useRef<{ mesh: THREE.Mesh; satellite: Satellite, line: THREE.Line, label: CSS2DObject, arrows: THREE.Group }[]>([]);


  const handleZoom = (direction: 'in' | 'out') => {
    if (cameraRef.current) {
      const newZ = cameraRef.current.position.z + (direction === 'in' ? -ZOOM_SPEED : ZOOM_SPEED);
      cameraRef.current.position.z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZ));
    }
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || rendererRef.current) return; // Prevent re-initialization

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
    
    satelliteObjectsRef.current = satellites.map(satellite => {
      const orbitPoints = [];
      const periodInSeconds = satellite.period * 60;
      const numPoints = 360;
      for (let i = 0; i <= numPoints; i++) {
        const time = (i / numPoints) * periodInSeconds * 1000;
        const pos = getSatellitePosition(satellite, time);
        orbitPoints.push(pos);
      }

      const orbitGeometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);
      const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.3 });
      const orbitLine = new THREE.Line(orbitGeometry, orbitMaterial);
      satelliteGroup.add(orbitLine);

      // Directional Arrows
      const arrows = new THREE.Group();
      const arrowGeometry = new THREE.ConeGeometry(80, 200, 4);
      const arrowMaterial = new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.5 });
      const numArrows = 5;
      for (let i = 0; i < numArrows; i++) {
        const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);
        const pointIndex = Math.floor(i * (numPoints / numArrows));
        arrow.position.copy(orbitPoints[pointIndex]);
        const nextPoint = orbitPoints[(pointIndex + 1) % orbitPoints.length];
        arrow.lookAt(nextPoint);
        arrow.rotateX(Math.PI / 2); // Align cone with path
        arrows.add(arrow);
      }
      satelliteGroup.add(arrows);
      
      const satGeometry = new THREE.SphereGeometry(100, 16, 16);
      const satMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const satMesh = new THREE.Mesh(satGeometry, satMaterial);
      satMesh.userData = { satellite }; // Store satellite data
      const initialPosition = getSatellitePosition(satellite, Date.now());
      satMesh.position.copy(initialPosition);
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

      return { mesh: satMesh, satellite, line: orbitLine, label: satLabel, arrows };
    });

    // Controls
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let clickTimeout: number | null = null;


    const getPointerPosition = (e: MouseEvent | TouchEvent) => {
        const target = e.target as HTMLElement;
        const rect = target.getBoundingClientRect();
        if (e instanceof MouseEvent) {
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }
        if (e.touches && e.touches.length > 0) {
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
        pointer.x = (pos.x / mount.clientWidth) * 2 - 1;
        pointer.y = -(pos.y / mount.clientHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        
        const satMeshes = satelliteObjectsRef.current.map(s => s.mesh);
        const intersects = raycaster.intersectObjects(satMeshes);
        
        if (intersects.length > 0) {
            onSatelliteClick(intersects[0].object.userData.satellite);
        }
    }

    // Animation loop
    const animate = () => {
      animationFrameIdRef.current = requestAnimationFrame(animate);
      
      const selectedSatObject = satelliteObjectsRef.current.find(s => s.satellite.id === selectedSatellite?.id);

      if (selectedSatObject) {
        const { mesh, satellite, arrows } = selectedSatObject;
        const position = getSatellitePosition(satellite, Date.now());
        mesh.position.copy(position);

        const arrowSpeed = 50 / satellite.period;
        arrows.children.forEach((arrow, index) => {
            const periodInSeconds = satellite.period * 60;
            const timeOffset = (Date.now()/1000 + (index * periodInSeconds / arrows.children.length)) * 1000;
            const pos = getSatellitePosition(satellite, timeOffset);
            arrow.position.copy(pos);

            const nextPosTime = timeOffset + 1000; // 1 second ahead
            const nextPos = getSatellitePosition(satellite, nextPosTime);
            arrow.lookAt(nextPos);
            arrow.rotateX(Math.PI / 2);
        });
      }


      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      const currentMount = mountRef.current;
      if (!cameraRef.current || !rendererRef.current || !labelRendererRef.current || !currentMount) return;
      cameraRef.current.aspect = currentMount.clientWidth / currentMount.clientHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
      labelRendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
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
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material?.dispose());
        }
      });
      masterGroup.clear();

      if (rendererRef.current) {
        rendererRef.current.dispose();
        if (mount.contains(rendererRef.current.domElement)) {
          mount.removeChild(rendererRef.current.domElement);
        }
        rendererRef.current = undefined;
      }
       if (labelRendererRef.current) {
        if (mount.contains(labelRendererRef.current.domElement)) {
          mount.removeChild(labelRendererRef.current.domElement);
        }
        labelRendererRef.current = undefined;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSatelliteClick]);

  useEffect(() => {
    if (userLocation && userMarkerRef.current) {
        const latRad = THREE.MathUtils.degToRad(userLocation.latitude);
        const lonRad = THREE.MathUtils.degToRad(-userLocation.longitude + 90); // Adjust for texture map and rotation

        const x = EARTH_RADIUS * Math.cos(latRad) * Math.cos(lonRad);
        const y = EARTH_RADIUS * Math.sin(latRad);
        const z = EARTH_RADIUS * Math.cos(latRad) * Math.sin(lonRad);
        
        userMarkerRef.current.position.set(x, y, z);
        userMarkerRef.current.visible = true;
    }
  }, [userLocation]);

  // Separate effect to handle satellite selection changes
  useEffect(() => {
    satelliteObjectsRef.current.forEach(({ mesh, satellite, line, label, arrows }) => {
      const isSelected = selectedSatellite?.id === satellite.id;
      
      // Update non-selected satellites to a static position
      if (!isSelected) {
          const staticPosition = getSatellitePosition(satellite, 0); // Position at time 0
          mesh.position.copy(staticPosition);
      }

      (mesh.material as THREE.MeshBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0xffffff);
      (mesh.scale).set(isSelected ? 2 : 1, isSelected ? 2 : 1, isSelected ? 2 : 1);
      (line.material as THREE.LineBasicMaterial).opacity = isSelected ? 0.9 : 0.3;
      (line.material as THREE.LineBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0x888888);
      (arrows.children[0] as THREE.Mesh).material = new THREE.MeshBasicMaterial({ color: isSelected ? 0xBE6AD9 : 0x888888, transparent: true, opacity: 0.5 });
      arrows.visible = isSelected;
      label.visible = isSelected;
    });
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


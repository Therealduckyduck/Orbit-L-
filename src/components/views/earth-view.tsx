"use client";

import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { getSatellitePosition } from '@/lib/orbital-mechanics';
import type { Satellite } from '@/lib/satellites';
import { satellites } from '@/lib/satellites';

type EarthViewProps = {
  selectedSatellite: Satellite | null;
  onSatelliteClick: (satellite: Satellite) => void;
  userLocation: { latitude: number; longitude: number } | null;
};

const EARTH_RADIUS = 6371; // Visual radius in the scene, not real km

export function EarthView({ selectedSatellite, onSatelliteClick }: EarthViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 50000);
    camera.position.z = 15000;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0x888888));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 3, 5);
    scene.add(light);
    
    // Earth
    const earthGeometry = new THREE.SphereGeometry(EARTH_RADIUS, 64, 64);
    const earthMaterial = new THREE.MeshPhongMaterial({
      map: new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.27.2/example/img/earth-dark.jpg'),
      bumpMap: new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.27.2/example/img/earth-topology.png'),
      bumpScale: 0.05,
    });
    const earth = new THREE.Mesh(earthGeometry, earthMaterial);
    scene.add(earth);

    // Starfield
    const starfieldTexture = new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.27.2/example/img/night-sky.png');
    const starfield = new THREE.Mesh(
        new THREE.SphereGeometry(45000, 64, 64),
        new THREE.MeshBasicMaterial({ map: starfieldTexture, side: THREE.BackSide })
    );
    scene.add(starfield);

    // Satellites and Orbits
    const satelliteGroup = new THREE.Group();
    scene.add(satelliteGroup);

    const satelliteObjects: { mesh: THREE.Mesh; satellite: Satellite, line: THREE.Line }[] = [];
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
      satelliteObjects.push({ mesh: satMesh, satellite, line: orbitLine });
    });

    // Mouse controls
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    const onMouseDown = (e: MouseEvent) => { isDragging = true; };
    const onMouseUp = () => { isDragging = false; };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaMove = { x: e.offsetX - previousMousePosition.x, y: e.offsetY - previousMousePosition.y };
      const rotationQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        THREE.MathUtils.degToRad(deltaMove.y * 0.5),
        THREE.MathUtils.degToRad(deltaMove.x * 0.5),
        0, 'YXZ'
      ));
      earth.quaternion.multiplyQuaternions(rotationQuaternion, earth.quaternion);
      satelliteGroup.quaternion.multiplyQuaternions(rotationQuaternion, satelliteGroup.quaternion);
      previousMousePosition = { x: e.offsetX, y: e.offsetY };
    };
    const onWheel = (e: WheelEvent) => {
        camera.position.z += e.deltaY * 10;
        camera.position.z = Math.max(7000, Math.min(30000, camera.position.z));
    };
    
    mount.addEventListener('mousedown', onMouseDown);
    mount.addEventListener('mouseup', onMouseUp);
    mount.addEventListener('mouseleave', onMouseUp);
    mount.addEventListener('mousemove', onMouseMove);
    mount.addEventListener('wheel', onWheel);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const onClick = (event: MouseEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(satelliteObjects.map(s => s.mesh));
        if (intersects.length > 0) {
            onSatelliteClick(intersects[0].object.userData.satellite);
        }
    }
    mount.addEventListener('click', onClick);


    // Animation loop
    const animate = (time: number) => {
      requestAnimationFrame(animate);
      
      satelliteObjects.forEach(({ mesh, satellite }) => {
        const position = getSatellitePosition(satellite, time);
        mesh.position.copy(position);
      });
      
      satelliteObjects.forEach(({ mesh, satellite, line }) => {
        const isSelected = selectedSatellite?.id === satellite.id;
        (mesh.material as THREE.MeshBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0xffffff);
        (mesh.scale).set(isSelected ? 2 : 1, isSelected ? 2 : 1, isSelected ? 2 : 1);
        (line.material as THREE.LineBasicMaterial).opacity = isSelected ? 0.9 : 0.3;
        (line.material as THREE.LineBasicMaterial).color.set(isSelected ? 0xBE6AD9 : 0x888888);
      });

      renderer.render(scene, camera);
    };
    animate(0);

    // Resize handler
    const handleResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      mount.removeEventListener('mousedown', onMouseDown);
      mount.removeEventListener('mouseup', onMouseUp);
      mount.removeEventListener('mouseleave', onMouseUp);
      mount.removeEventListener('mousemove', onMouseMove);
      mount.removeEventListener('wheel', onWheel);
      mount.removeEventListener('click', onClick);
      if (mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [selectedSatellite, onSatelliteClick]);

  return <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />;
}

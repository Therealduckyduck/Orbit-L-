import * as THREE from 'three';
import type { Satellite } from '@/lib/satellites';

const EARTH_RADIUS_KM = 6371;

// This is a highly simplified model for visualization purposes.
export function getSatellitePosition(satellite: Satellite, time: number): THREE.Vector3 {
    const position = new THREE.Vector3();

    if (satellite.orbitType.includes('L1')) {
        return position.set(EARTH_RADIUS_KM + satellite.altitude, 0, 0);
    }
    if (satellite.orbitType.includes('L2')) {
        return position.set(-(EARTH_RADIUS_KM + satellite.altitude), 0, 0);
    }
    
    // For Earth-orbiting satellites
    const radius = EARTH_RADIUS_KM + satellite.altitude;
    const periodMinutes = satellite.period;
    const angularSpeed = (2 * Math.PI) / (periodMinutes * 60); // rad/sec
    const angle = (angularSpeed * time / 1000) + THREE.MathUtils.degToRad(satellite.id.charCodeAt(0)); // Add phase based on ID to avoid overlap

    // Position in orbital plane (initially XY plane)
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    position.set(x, y, 0);
    
    // Rotate for inclination. We'll rotate around the X-axis.
    const inclinationRad = THREE.MathUtils.degToRad(satellite.inclination);
    position.applyMatrix4(new THREE.Matrix4().makeRotationX(inclinationRad));

    return position;
}

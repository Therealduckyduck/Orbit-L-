// Simplified Sun & Moon Position Calculator for mobile AR applications

export type CelestialBodyPosition = {
    altitude: number;
    azimuth: number;
    isUp: boolean;
};

export type SunPosition = CelestialBodyPosition & {
    isDaylight: boolean;
};

export type MoonPosition = CelestialBodyPosition & {
    phase: number;
    illumination: number;
};

export type CelestialPositions = {
    sun: SunPosition;
    moon: MoonPosition;
    timestamp: string;
    isDaylight: boolean;
};


// 1. Julian Date Calculation (Foundation)
function getJulianDate(date = new Date()): number {
    const time = date.getTime();
    return time / 86400000 + 2440587.5;
}

// 2. Sun Position Calculator
function calculateSunPosition(lat: number, lon: number, date = new Date()) {
    const JD = getJulianDate(date);
    const n = JD - 2451545.0;
    const L = (280.460 + 0.9856474 * n) % 360;
    const g = (357.528 + 0.9856003 * n) % 360;
    
    const gRad = g * Math.PI / 180;
    const eclipticLongitudeDeg = L + 1.915 * Math.sin(gRad) + 0.020 * Math.sin(2 * gRad);
    const eclipticLongitudeRad = eclipticLongitudeDeg * Math.PI / 180;
    
    const obliquityDeg = 23.439 - 0.0000004 * n;
    const obliquityRad = obliquityDeg * Math.PI / 180;
    
    const rightAscension = Math.atan2(Math.cos(obliquityRad) * Math.sin(eclipticLongitudeRad), Math.cos(eclipticLongitudeRad));
    const declination = Math.asin(Math.sin(obliquityRad) * Math.sin(eclipticLongitudeRad));
    
    const T = n / 36525.0;
    let GMST = 280.46061837 + 360.98564736629 * n + 0.000387933 * T * T - (T * T * T) / 38710000;
    GMST %= 360;

    const LST = (GMST + lon) % 360;
    const LST_rad = LST * Math.PI / 180;
    const hourAngle = LST_rad - rightAscension;
    const latRad = lat * Math.PI / 180;
    
    const sinAltitude = Math.sin(latRad) * Math.sin(declination) + Math.cos(latRad) * Math.cos(declination) * Math.cos(hourAngle);
    const altitude = Math.asin(sinAltitude) * 180 / Math.PI;
    
    const cosAzimuth = (Math.sin(declination) - Math.sin(latRad) * Math.sin(altitude * Math.PI/180)) / (Math.cos(latRad) * Math.cos(altitude * Math.PI/180));
    let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAzimuth))) * 180 / Math.PI;

    if (Math.sin(hourAngle) > 0) {
        azimuth = 360 - azimuth;
    }
    
    return { altitude, azimuth };
}

// 3. Moon Position Calculator
function calculateMoonPosition(lat: number, lon: number, date = new Date()) {
    const JD = getJulianDate(date);
    const n = JD - 2451545.0;

    const Lm = (218.316 + 13.176396 * n) % 360;
    const Mm = (134.963 + 13.064993 * n) % 360;
    const F = (93.272 + 13.229350 * n) % 360;
    const D = (297.850 + 12.190749 * n) % 360;

    const Lm_rad = Lm * Math.PI / 180;
    const Mm_rad = Mm * Math.PI / 180;
    const F_rad = F * Math.PI / 180;
    const D_rad = D * Math.PI / 180;

    const eclipticLongitudeRad = Lm_rad + 0.1098 * Math.sin(Mm_rad) + 0.0222 * Math.sin(2 * D_rad - Mm_rad) + 0.0115 * Math.sin(2 * D_rad);
    const eclipticLatitudeRad = 0.0895 * Math.sin(F_rad);
    const obliquityRad = 23.439 * Math.PI / 180;

    const rightAscension = Math.atan2(Math.cos(obliquityRad) * Math.sin(eclipticLongitudeRad) - Math.tan(eclipticLatitudeRad) * Math.sin(obliquityRad), Math.cos(eclipticLongitudeRad));
    const declination = Math.asin(Math.sin(eclipticLatitudeRad) * Math.cos(obliquityRad) + Math.cos(eclipticLatitudeRad) * Math.sin(obliquityRad) * Math.sin(eclipticLongitudeRad));

    const T = n / 36525.0;
    let GMST = 280.46061837 + 360.98564736629 * n + 0.000387933 * T * T - T * T * T / 38710000;
    GMST %= 360;
    
    const LST = (GMST + lon) % 360;
    const LST_rad = LST * Math.PI / 180;
    const hourAngle = LST_rad - rightAscension;
    const latRad = lat * Math.PI / 180;
    
    const sinAltitude = Math.sin(latRad) * Math.sin(declination) + Math.cos(latRad) * Math.cos(declination) * Math.cos(hourAngle);
    const altitude = Math.asin(sinAltitude) * 180 / Math.PI;
    
    const cosAzimuth = (Math.sin(declination) - Math.sin(latRad) * Math.sin(altitude * Math.PI/180)) / (Math.cos(latRad) * Math.cos(altitude * Math.PI/180));
    let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAzimuth))) * 180 / Math.PI;
    
    if (Math.sin(hourAngle) > 0) {
        azimuth = 360 - azimuth;
    }
    
    const phaseAngle = Math.acos(Math.cos(D_rad) * Math.cos(eclipticLongitudeRad - Lm_rad) + Math.sin(D_rad) * Math.sin(eclipticLongitudeRad - Lm_rad) * Math.cos(obliquityRad));
    const illuminatedFraction = (1 + Math.cos(phaseAngle)) / 2;
    
    return { altitude, azimuth, phase: illuminatedFraction };
}

// 4. Combined Function for Mobile AR
export function getCelestialPositions(latitude: number, longitude: number, timestamp = Date.now()): CelestialPositions {
    const date = new Date(timestamp);
    
    let sun = calculateSunPosition(latitude, longitude, date);
    let moon = calculateMoonPosition(latitude, longitude, date);
    
    const applyRefraction = (alt: number) => {
        if (alt <= -0.833) return alt;
        return alt + 0.0167 / Math.tan((alt + 7.31 / (alt + 4.4)) * Math.PI / 180);
    }
    
    sun.altitude = applyRefraction(sun.altitude);
    moon.altitude = applyRefraction(moon.altitude);

    sun.altitude = Math.min(90, Math.max(-90, sun.altitude));
    moon.altitude = Math.min(90, Math.max(-90, moon.altitude));
    
    const isDaylight = sun.altitude > -6;

    return {
        sun: {
            altitude: parseFloat(sun.altitude.toFixed(2)),
            azimuth: parseFloat(sun.azimuth.toFixed(2)),
            isUp: sun.altitude > -0.833,
            isDaylight: isDaylight,
        },
        moon: {
            altitude: parseFloat(moon.altitude.toFixed(2)),
            azimuth: parseFloat(moon.azimuth.toFixed(2)),
            phase: parseFloat(moon.phase.toFixed(2)),
            isUp: moon.altitude > 0,
            illumination: Math.round(moon.phase * 100),
        },
        timestamp: date.toISOString(),
        isDaylight: isDaylight,
    };
}

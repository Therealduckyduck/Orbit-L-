import type { ComponentType, SVGProps } from 'react';
import {
  SdoIcon, SolarOrbiterIcon, SohoIcon, IrisIcon, AceIcon,
  WindIcon, HinodeIcon, LascoIcon, CcorIcon, JwstIcon, MoonIcon
} from '@/components/icons/satellite-icons';

export type Satellite = {
  id: string;
  name: string;
  description: string;
  orbitType: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  // Simplified orbital parameters for visualization
  altitude: number; // km
  inclination: number; // degrees
  period: number; // minutes
  eccentricity: number;
  isMoon?: boolean;
};

export const satellites: Satellite[] = [
  {
    id: 'moon',
    name: 'The Moon',
    description: 'Earth\'s only natural satellite. Its position in the sky and phase are determined by its orbit around Earth and the Sun\'s illumination.',
    orbitType: 'Natural Satellite',
    icon: MoonIcon,
    altitude: 384400,
    inclination: 5.1,
    period: 40320, // ~28 days
    eccentricity: 0.0549,
    isMoon: true,
  },
  {
    id: 'sdo',
    name: 'SDO',
    description: 'The Solar Dynamics Observatory (SDO) is a NASA mission which has been observing the Sun since 2010. Launched on February 11, 2010, the observatory is part of the Living With a Star (LWS) program.',
    orbitType: 'Inclined Geosynchronous',
    icon: SdoIcon,
    altitude: 35789,
    inclination: 28.5,
    period: 1436, // ~24 hours
    eccentricity: 0.0,
  },
  {
    id: 'solar-orbiter',
    name: 'Solar Orbiter',
    description: 'Solar Orbiter is a Sun-observing satellite, developed by the European Space Agency (ESA). It is intended to perform detailed measurements of the inner heliosphere and nascent solar wind, and perform close observations of the polar regions of the Sun.',
    orbitType: 'Elliptical Solar Orbit',
    icon: SolarOrbiterIcon,
    altitude: 100000000, // Average distance from sun, simplified
    inclination: 25,
    period: 89280, // ~168 days
    eccentricity: 0.55,
  },
  {
    id: 'soho',
    name: 'SOHO',
    description: 'The Solar and Heliospheric Observatory (SOHO) is a spacecraft built by a European industrial consortium led by Matra Marconi Space (now Airbus Defence and Space) that was launched on a Lockheed Martin Atlas IIAS launch vehicle on December 2, 1995 to study the Sun.',
    orbitType: 'Halo Orbit around Sun-Earth L1',
    icon: SohoIcon,
    altitude: 1500000,
    inclination: 0,
    period: 259200, // ~6 months
    eccentricity: 0.0,
  },
  {
    id: 'iris',
    name: 'IRIS',
    description: 'The Interface Region Imaging Spectrograph (IRIS) is a NASA solar observation satellite. The mission was funded through the Small Explorer program to investigate the physical conditions of the solar limb, particularly the chromosphere of the Sun.',
    orbitType: 'Polar Sun-Synchronous',
    icon: IrisIcon,
    altitude: 650,
    inclination: 97.9,
    period: 97,
    eccentricity: 0.0,
  },
  {
    id: 'ace',
    name: 'ACE',
    description: 'The Advanced Composition Explorer (ACE) is a NASA Explorer program satellite and space exploration mission to study matter comprising energetic particles from the solar wind, the interplanetary medium, and other sources.',
    orbitType: 'Lissajous Orbit around Sun-Earth L1',
    icon: AceIcon,
    altitude: 1500000,
    inclination: 0.1,
    period: 259200,
    eccentricity: 0.0,
  },
  {
    id: 'wind',
    name: 'WIND',
    description: 'The Wind spacecraft is a NASA science spacecraft launched on November 1, 1994. The satellite was designed to measure the solar wind and the Earth\'s magnetosphere.',
    orbitType: 'Earth-leading Orbit',
    icon: WindIcon,
    altitude: 1600000,
    inclination: 5,
    period: 365 * 24 * 60, // ~1 year
    eccentricity: 0.08,
  },
  {
    id: 'hinode',
    name: 'Hinode',
    description: 'Hinode, formerly Solar-B, is a Japan Aerospace Exploration Agency solar mission with United States and United Kingdom collaboration. It is the follow-up to the Yohkoh (Solar-A) mission and it was launched on the final flight of the M-V-7 rocket from Uchinoura Space Center, Japan on 22 September 2006 at 21:36 UTC.',
    orbitType: 'Polar Sun-Synchronous',
    icon: HinodeIcon,
    altitude: 680,
    inclination: 98.1,
    period: 98,
    eccentricity: 0.0,
  },
  {
    id: 'lasco',
    name: 'LASCO',
    description: 'The Large Angle and Spectrometric Coronagraph (LASCO) is an instrument aboard the SOHO satellite. It is a set of three coronagraphs used to observe the solar corona.',
    orbitType: 'SOHO Instrument (L1)',
    icon: LascoIcon,
    altitude: 1500000,
    inclination: 0,
    period: 259200,
    eccentricity: 0.0,
  },
  {
    id: 'ccor',
    name: 'CCOR',
    description: 'The Compact Coronagraph (CCOR) is an instrument designed to be hosted on other platforms, such as the International Space Station (ISS), to observe the Sun\'s corona.',
    orbitType: 'Platform-Dependent (e.g. ISS)',
    icon: CcorIcon,
    altitude: 420,
    inclination: 51.6,
    period: 93,
    eccentricity: 0.0,
  },
  {
    id: 'jwst',
    name: 'JWST',
    description: 'The James Webb Space Telescope (JWST) is a space telescope designed primarily to conduct infrared astronomy. The U.S. National Aeronautics and Space Administration (NASA) led development of the telescope in collaboration with the European Space Agency (ESA) and the Canadian Space Agency (CSA).',
    orbitType: 'Halo Orbit around Sun-Earth L2',
    icon: JwstIcon,
    altitude: 1500000,
    inclination: 0.2,
    period: 259200,
    eccentricity: 0.0,
  }
];

import { electronicsEnd, gamingEnd, gamingDoorHalfWidth, gamingWallDepth } from './store-plan';
import type { Box2 } from 'three';

export const thresholdZ = 4.3;
export const doorHalfWidth = 1.15;
export const doorHeight = 2.58;
export const dealerGate = { x: -6, z: 16.85 };
export const dealerBounds = { minX: -27, maxX: dealerGate.x, minZ: 6.3, maxZ: 26.3 };
export type AtelierZone = 'coffee' | 'electronics' | 'dealership';

export function atelierZone(z: number, x = 0): AtelierZone {
  if (x < dealerGate.x) return 'dealership';
  return z < thresholdZ ? 'coffee' : 'electronics';
}

export function doorOpening(current: number, x: number, z: number, dt: number, dealer = false): number {
  const lateral = dealer ? z - dealerGate.z : x;
  const distance = dealer ? x - dealerGate.x : z - thresholdZ;
  const nearby = Math.abs(lateral) < 2.1 && Math.abs(distance) < 2.25;
  return nearby ? Math.min(1, current + 2.4 * dt) : Math.max(0, current - 1.5 * dt);
}

export function atelierCanStand(x: number, z: number, obstacles: Box2[], opening: number, dealerOpening = 0): boolean {
  const radius = .22;
  const zone = atelierZone(z, x);
  if (zone === 'dealership') {
    if (x < dealerBounds.minX + radius || z < dealerBounds.minZ + radius || z > dealerBounds.maxZ - radius) return false;
  } else {
    if (z < -4.25 + radius || z > gamingEnd - radius) return false;
    if (zone === 'coffee' ? Math.abs(x) > 5 - radius : x > 6 - radius) return false;
    if (zone === 'electronics') {
      if (z > electronicsEnd && x < -6+radius) return false;
      // Circle against the two solid pieces of the 30 cm partition. The jamb
      // corners remain round as the visitor enters the four-metre aperture.
      const dx=Math.max(0,gamingDoorHalfWidth-Math.abs(x));
      const dz=Math.max(0,Math.abs(z-electronicsEnd)-gamingWallDepth/2);
      if(dx*dx+dz*dz < radius*radius-1e-10)return false;
    }
    if (Math.abs(z - thresholdZ) <= radius + .09 && Math.abs(x) + radius >= opening * doorHalfWidth) return false;
  }
  if (z <= dealerBounds.maxZ && Math.abs(x - dealerGate.x) <= radius + .09 && Math.abs(z - dealerGate.z) + radius >= dealerOpening * doorHalfWidth) return false;
  return !obstacles.some(r => x >= r.min.x && x <= r.max.x && z >= r.min.y && z <= r.max.y);
}

// Distances in metres. The new shop fronts share the atrium's south edge.
export const southWall=18.30;
export const shopHalfWidth=4.65;
export const shopDepth=12.15;
export const electronicsEnd=26.30;
export const gamingEnd=38.30;
export const gamingDoorHalfWidth=2;
export const gamingWallDepth=.30;
export const entranceHalfWidth=2.15;
export const southShops={tools:10.74, perfume:23.26} as const;
export type SouthShop=keyof typeof southShops;
export const treeSite={x:19.2,z:5.48,radius:1.94} as const;

import * as THREE from 'three';

/** Deterministic procedural textures: no network dependency or external renderer. */
function canvasTexture(paint: (ctx: CanvasRenderingContext2D, size: number) => void, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D ist nicht verfügbar.');
  paint(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
function random(seed = 7) { let value = seed; return () => { value = (value * 16807) % 2147483647; return value / 2147483647; }; }

export function makeMaterials() {
  const woodMap = canvasTexture((ctx, size) => {
    ctx.fillStyle = '#bd946a'; ctx.fillRect(0, 0, size, size);
    const rng = random();
    for (let i = 0; i < 480; i++) {
      const y = rng() * size;
      ctx.strokeStyle = `rgba(${rng() > .6 ? '67,40,18' : '245,223,178'},${.025 + rng() * .13})`;
      ctx.lineWidth = .3 + rng() * 2.2;
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * .3, y + rng() * 6, size * .6, y - rng() * 8, size, y + rng() * 5);
      ctx.stroke();
    }
  });
  const fabricMap = canvasTexture((ctx, size) => {
    ctx.fillStyle = '#e7dfcf'; ctx.fillRect(0, 0, size, size);
    const rng = random(71);
    for (let y = 0; y < size; y += 2) { ctx.fillStyle = `rgba(100,80,60,${rng() * .08})`; ctx.fillRect(0, y, size, 1); }
    for (let x = 0; x < size; x += 2) { ctx.fillStyle = `rgba(255,255,255,${rng() * .28})`; ctx.fillRect(x, 0, 1, size); }
    for (let i = 0; i < 10000; i++) { ctx.fillStyle = `rgba(75,65,45,${rng() * .07})`; ctx.fillRect(rng() * size, rng() * size, 1, 1); }
  });
  fabricMap.repeat.set(3, 3);
  const rugMap = canvasTexture((ctx, size) => {
    ctx.fillStyle = '#c7b89d'; ctx.fillRect(0, 0, size, size);
    const rng = random(91);
    for (let y = 0; y < size; y += 3) { ctx.strokeStyle = `rgba(80,65,50,${.08 + rng() * .16})`; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke(); }
    for (let x = 0; x < size; x += 3) { ctx.fillStyle = 'rgba(244,234,213,.25)'; ctx.fillRect(x, 0, 1, size); }
    ctx.strokeStyle = '#b3a186'; ctx.lineWidth = 5; ctx.strokeRect(12, 12, size - 24, size - 24);
  });
  const stoneMap = canvasTexture((ctx, size) => {
    ctx.fillStyle = '#c9bda6'; ctx.fillRect(0, 0, size, size);
    const rng = random(23);
    for (let i = 0; i < 30000; i++) { ctx.fillStyle = `rgba(${rng() > .5 ? '255,250,236' : '81,73,60'},${rng() * .11})`; ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1); }
  });
  const mat = (color: THREE.ColorRepresentation, options: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...options });
  return {
    wall: mat('#e9e5dc'), plaster: mat('#d4c9b7'), floor: mat('#e2c4a3', {map: woodMap}),
    wood: mat('#e4c69b', {map: woodMap}), walnut: mat('#8c6544', {map: woodMap}), darkWood: mat('#66513b', {map: woodMap}),
    linen: mat('#ede3d2', {map: fabricMap}), whiteLinen: mat('#f7f4eb', {map: fabricMap}), rust: mat('#a65436', {map: fabricMap}), olive: mat('#7c8061', {map: fabricMap}),
    rug: mat('#e5d9bd', {map: rugMap}), stone: mat('#e8ddc9', {map: stoneMap}),
    metal: mat('#242522', {metalness: .65, roughness: .32}), brass: mat('#b0935a', {metalness: .7, roughness: .36}),
    ceramic: mat('#dbd0bb', {roughness: .55}), orange: mat('#ff642e'), black: mat('#242423'),
    green: mat('#53654a', {side: THREE.DoubleSide}), leafLight: mat('#788267', {side: THREE.DoubleSide}),
    earth: mat('#514135'), glass: mat('#bad6d9', {transparent:true, opacity:.13, roughness:.07, metalness:.1}),
    glow: mat('#fff0c8', {emissive:'#fff0c8', emissiveIntensity:.7}),
    textures: [woodMap, fabricMap, rugMap, stoneMap],
  };
}
export type Materials = ReturnType<typeof makeMaterials>;
export function createArtTexture(variant: number) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = '#e9dfc7'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = variant === 1 ? '#a8543c' : '#82816d';
    ctx.beginPath(); ctx.arc(s * .46, s * .45, s * .28, Math.PI, 0); ctx.lineTo(s * .74, s * .86); ctx.lineTo(s * .18, s * .86); ctx.fill();
    ctx.fillStyle = '#d6c39e'; ctx.beginPath(); ctx.ellipse(s * .7, s * .7, s * .25, s * .4, .4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4f4b40'; ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(s * (.2 + i * .05), s * .85); ctx.bezierCurveTo(s * .7, s * .5, s * .25, s * .4, s * (.6 + i * .04), s * .15); ctx.stroke(); }
  });
}

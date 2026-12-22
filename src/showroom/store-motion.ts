import type { Point } from './store-walk';

/** Signed angular distance, including when a turn crosses the ±π seam. */
export function angularGap(from:number,to:number) {
  return Math.atan2(Math.sin(to-from),Math.cos(to-from));
}

export function approachHeading(from:number,to:number,dt:number) {
  const d=angularGap(from,to);
  const step=Math.min(Math.abs(d)*(1-Math.exp(-7.2*dt)),dt*2.7);
  return Math.abs(d)<.003?from+d:from+Math.sign(d)*step;
}

/** Look partway through the next bend without cutting corners on the collision path. */
export function pathHeading(x:number,z:number,route:Point[],distance=1.28) {
  let px=x,pz=z;
  for(const [tx,tz] of route){
    const length=Math.hypot(tx-px,tz-pz);
    if(length>distance){
      px+=(tx-px)*distance/length;
      pz+=(tz-pz)*distance/length;
      break;
    }
    px=tx;pz=tz;distance-=length;
  }
  return Math.atan2(x-px,z-pz);
}

/** Manual input uses a short acceleration ramp, independent of keyboard repeat and frame rate. */
export class WalkingVelocity {
  forward=0;
  right=0;
  clear(){this.forward=0;this.right=0;}
  update(front:number,side:number,dt:number){
    const length=Math.hypot(front,side);
    const scale=2.58/Math.max(1,length);
    const ease=1-Math.exp(-(length?13:20)*dt);
    this.forward+=(front*scale-this.forward)*ease;
    this.right+=(side*scale-this.right)*ease;
    const speed=Math.hypot(this.forward,this.right);
    if(speed<.015){this.clear();return 0;}
    return speed*dt;
  }
}


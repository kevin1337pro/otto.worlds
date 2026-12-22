import { Box2, Vector3 } from 'three';
import type { rexRoute } from './rex-route';
import { walkable } from './store-walk';
import { shopDepth, southShops, southWall, treeSite } from './store-plan';

type Circuit=ReturnType<typeof rexRoute>;
const cell=.40, columns=146,rows=Math.ceil((southWall+shopDepth+17)/cell),count=columns*rows;
const index=(x:number,z:number)=>Math.round((z+16)/cell)*columns+Math.round((x+28)/cell);
const point=(i:number)=>new Vector3(i%columns*cell-28,0,Math.floor(i/columns)*cell-16);

// A continuous path around the store, parameterized by the dinosaur's distance.
// Plan the sequence together so a viewpoint with no safe way out cannot win
// just because the next frame looks good. Costs and parents are discarded after
// construction; playback samples two neighbouring knots, even at a doorway.
export function trackingRail(route:Circuit,blocks:Box2[]){
  const n=Math.max(2,Math.ceil(route.length/.50)),interval=route.length/n;
  const open=new Uint8Array(count),solid=new Uint8Array(count);
  const tall=blocks.filter(b=>{
    // The lens can see over a plinth or table but not through a tree or a shelf.
    const x=(b.min.x+b.max.x)/2,z=(b.min.y+b.max.y)/2;
    return (x<5.9 && z>7 && z<16) || (x>6 && Math.abs(b.max.x-b.min.x-1.83)<.05)
      || (Math.abs(x-treeSite.x)<.01 && Math.abs(z-treeSite.z)<.01) || (x< -6 && z>12);
  });
  const obstacles=blocks.map(b=>b.clone().expandByScalar(.062));
  const free=(x:number,z:number)=>walkable(x,z,obstacles) &&
    walkable(x+.065,z,[]) && walkable(x-.065,z,[]) && walkable(x,z+.065,[]) && walkable(x,z-.065,[]);
  for(let i=0;i<count;i++){
    const {x,z}=point(i);
    open[i]=+free(x,z);
    solid[i]=+!walkable(x,z,tall);
  }
  function visible(a:number,b:number,x:number,z:number){
    const steps=Math.ceil(Math.max(Math.abs(x-a),Math.abs(z-b))/cell);
    for(let i=1;i<steps;i++){
      if(solid[index(a+(x-a)*i/steps,b+(z-b)*i/steps)])return false;
    }
    return true;
  }
  // Start and finish on the same clear stretch of the electronics aisle.
  // Choosing one shared knot makes the repeating shot seamless.
  const start=route.start('electronics')||0;
  let seed=index(-1.6,16.8);
  const station=route.sample(start);
  if(!open[seed]||station.distanceTo(point(seed))>8){
    seed=index(station.x,station.z);
    if(!open[seed])return (d:number)=>route.sample(d+6);
  }
  const parents=new Uint16Array(count*n);
  let cost=new Float32Array(count).fill(Infinity),next=new Float32Array(count);
  cost[seed]=0;
  const offsets:number[]=[],weights:number[]=[];
  for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++){
    const steps=x*x+z*z;
    if(steps>10)continue;
    offsets.push(z*columns+x);weights.push(steps*.56);
  }
  // A pair of valid endpoints can still straddle a door corner. Validate
  // each distinct transition once, in both directions, on the continuous floor.
  const allowed=new Uint8Array(count*offsets.length);
  const inverse=offsets.map(d=>offsets.indexOf(-d));
  function connection(id:number,j:number){
    const slot=id*offsets.length+j;
    if(allowed[slot])return allowed[slot]===1;
    const prev=id+offsets[j],a=point(id),b=point(prev);
    const ok=clear(a,b);
    allowed[slot]=allowed[prev*offsets.length+inverse[j]]=ok?1:2;
    return ok;
  }
  const sample=(i:number)=>route.sample(start+i*interval);
  for(let i=1;i<=n;i++){
    const hip=sample(i);
    const dir=sample(i+3).sub(sample(i-1)).normalize();
    const neck=sample(i+5).sub(sample(i+2)).normalize();
    const x=hip.x,z=hip.z;
    const hx=x+dir.x*1.6+neck.x*1.52,hz=z+dir.z*1.6+neck.z*1.52;
    const tail=sample(i-7);
    const mid=index(x,z);
    next.fill(Infinity);
    for(let row=-22;row<=22;row++)for(let col=-22;col<=22;col++){
      const id=mid+row*columns+col;
      if(!open[id]||i===n && id!==seed)continue;
      const a=id%columns*cell-28,b=Math.floor(id/columns)*cell-16;
      const dx=a-x,dz=b-z;
      const range=Math.sqrt(dx*dx+dz*dz);
      if(range>8.6)continue;
      let best=Infinity,from=0;
      for(let j=0;j<offsets.length;j++){
        const prev=id+offsets[j],sum=cost[prev]+weights[j];
        if(!(sum<best))continue;
        if(!connection(id,j))continue;
        best=sum;from=prev;
      }
      if(!from)continue;
      const headRange=Math.sqrt((a-hx)**2+(b-hz)**2);
      const tailRange=Math.sqrt((a-tail.x)**2+(b-tail.z)**2);
      const projection=(dx*dir.x+dz*dir.z)/Math.max(.1,range);
      const composition=.62*(range-5.7)**2+.37*(headRange-5.1)**2+1.86*(projection-.41)**2;
      const clearance=16*Math.max(0,3.8-range)**2+22*Math.max(0,3.35-headRange)**2+4*Math.max(0,1.66-tailRange)**2;
      const occlusion=(visible(a,b,x,z)?0:11)+(visible(a,b,hx,hz)?0:19);
      next[id]=best+composition+clearance+occlusion;
      parents[(i-1)*count+id]=from;
    }
    const last=cost;cost=next;next=last;
  }
  if(!Number.isFinite(cost[seed]))return (d:number)=>route.sample(d+6);
  const knots:Vector3[]=Array(n);
  let cursor=seed;
  for(let i=n-1;i>=0;i--){
    cursor=parents[i*count+cursor];
    knots[i]=point(cursor);
  }
  function clear(a:Vector3,b:Vector3){
    const steps=Math.ceil(a.distanceTo(b)/.072);
    for(let i=0;i<=steps;i++){
      const t=i/(steps||1);
      if(!free(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;
    }
    return true;
  }
  // Relax velocity changes in position space. Only replace a span if both
  // of its new edges are clear, including the wrap from last to first.
  const smooth=new Vector3();
  // Back away from the glazing while the dinosaur looks into a boutique.
  // Leave the line of sight to the skull clear of the deep door reveals.
  for(let i=0;i<n;i++){
    const p=sample(i),b=knots[i];
    if(b.z<southWall-2.6)continue;
    const dx=Math.min(...Object.values(southShops).map(x=>Math.abs(p.x-x)));
    const proximity=Math.hypot(dx,p.z-southWall);
    if(proximity>=6)continue;
    smooth.copy(b);
    smooth.z-=1.95*(.5+.5*Math.cos(Math.PI*proximity/6));
    if(clear(knots[(i+n-1)%n],smooth)&&clear(smooth,knots[(i+1)%n]))b.copy(smooth);
  }
  for(let pass=0;pass<14;pass++)for(let i=0;i<n;i++){
    const a=knots[(i+n-1)%n],b=knots[i],c=knots[(i+1)%n];
    smooth.copy(a).lerp(c,.5).lerp(b,.63);
    if(clear(a,smooth)&&clear(smooth,c))b.copy(smooth);
  }
  return (distance:number)=>{
    const f=((distance-start)/interval%n+n)%n,i=Math.floor(f),u=f-i;
    return knots[i].clone().lerp(knots[(i+1)%n],u);
  };
}

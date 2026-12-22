import { Box2, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { walkable } from './store-walk';

const tau=Math.PI*2;
const delta=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const skullLead=3.23, hatLead=2.86, aimLead=1.14, aimHeight=1.64;
function eyeHeight(x:number,z:number,lift:number){
  // The moving camera also passes under the two 2.58 m sliding-door lintels.
  const portal=Math.min(Math.hypot(x,z-4.3),Math.hypot(x+6,z-16.85));
  return Math.min(2.78+lift,2.25+.64*MathUtils.smoothstep(portal,.55,2.2));
}


/** A floor-constrained camera dolly. The guide doors are held open by the walking dinosaur. */
export function rexCamera(blocks:Box2[]){
  const previousHip=new Vector3(),target=new Vector3(),cameraGoal=new Vector3(),next=new Vector3();
  const screen=new Vector3(),face=new Vector3(),aim=new Vector3();
  const lastClearHip=new Vector3(),trail:Vector3[]=[];
  let fresh=true,angle=0,distance=4,untilPlan=0,orbit=0,lift=0,lookHeading=0,aspect=0,cutCooldown=0,maskedFor=0;
  function clear(ax:number,az:number,bx:number,bz:number){
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.075));
    for(let i=1;i<=n;i++)if(!walkable(ax+(bx-ax)*i/n,az+(bz-az)*i/n,blocks))return false;
    return true;
  }
  function plan(camera:PerspectiveCamera,hip:Vector3,heading:number,snap:boolean){
    // Both shoulders compete. In a narrow aisle an end-on view earns priority
    // over a side view that would crop the head or hide behind a display.
    const halfWidth=Math.max(.12,Math.tan(MathUtils.degToRad(camera.fov*.5))*camera.aspect);
    const ideal=MathUtils.clamp(.89*camera.aspect,.82,1.26),prefer=heading+orbit;
    const directions=[angle,prefer+ideal,prefer-ideal];
    for(let i=0;i<32;i++)directions.push(prefer+tau*i/32);
    const sh=Math.sin(heading),ch=Math.cos(heading);
    const previewX=hip.x+1.15*Math.sin(heading),previewZ=hip.z+1.15*Math.cos(heading);
    const preview=clear(hip.x,hip.z,previewX,previewZ);
    let best=-Infinity;
    for(const a of directions){
      const dx=Math.sin(a),dz=Math.cos(a),relative=delta(a,heading);
      // Account for perspective shortening as the near end approaches the lens.
      const fit=Math.max(4.85,(3.18*Math.abs(Math.sin(relative))+.55)/(.90*halfWidth)+2.36*Math.abs(Math.cos(relative)));
      const want=Math.min(10.2,fit*1.10+.28);
      let available=0;
      for(let d=.16;d<want+.16;d+=.16){const reach=Math.min(d,want);if(!walkable(hip.x+dx*reach,hip.z+dz*reach,blocks))break;available=reach;}
      if(available<.22)continue;
      const r=Math.max(.20,available-.085),x=hip.x+dx*r,z=hip.z+dz*r;
      const shoulder=Math.min(Math.abs(delta(a,prefer+ideal)),Math.abs(delta(a,prefer-ideal))+.06);
      const framability=Math.min(1.05,r/fit);
      const continuity=snap?0:Math.min(1.7,Math.abs(delta(a,angle)))*.32;
      const travel=snap||clear(camera.position.x,camera.position.z,x,z)?0:.58;
      const leadPenalty=preview&&!clear(x,z,previewX,previewZ)?1.35:0;
      const height=eyeHeight(x,z,lift),vx=hip.x+aimLead*sh-x,vz=hip.z+aimLead*ch-z;
      const vy=aimHeight-height,flat=Math.hypot(vx,vz)||1,view=Math.hypot(flat,vy);
      function occupancy(lead:number,y:number){
        const px=hip.x+lead*sh-x,pz=hip.z+lead*ch-z,py=y-height;
        const forward=(px*vx+py*vy+pz*vz)/view;
        if(forward<.12)return 8;
        const lateral=(px*vz-pz*vx)/flat,vertical=(py*flat-(px*vx+pz*vz)*vy/flat)/view;
        return Math.max(Math.abs(lateral)/(forward*halfWidth),Math.abs(vertical)*camera.aspect/(forward*halfWidth));
      }
      const headPenalty=4.5*Math.max(0,occupancy(skullLead,2.35)-.79,occupancy(hatLead,3.32)-.80);
      const tailPenalty=.34*Math.max(0,occupancy(-3.78,1.30)-.97);
      const score=-headPenalty-tailPenalty+framability*4.6-.42*shoulder-continuity-travel-leadPenalty+Math.min(r,3)*.07;
      if(score>best){best=score;cameraGoal.set(x,0,z);}
    }
    if(best===-Infinity){cameraGoal.copy(hip);}
    angle=Math.atan2(cameraGoal.x-hip.x,cameraGoal.z-hip.z);
    distance=Math.hypot(cameraGoal.x-hip.x,cameraGoal.z-hip.z);
  }
  return {
    reset(){fresh=true;untilPlan=0;orbit=0;lift=0;trail.length=0;cutCooldown=0;maskedFor=0;},
    drag(dx:number,dy:number){orbit=delta(orbit-dx*.010,0);lift=MathUtils.clamp(lift+dy*.006,-.64,.72);untilPlan=0;},
    update(camera:PerspectiveCamera,center:Vector3,heading:number,dt:number){
      const step=MathUtils.clamp(dt,0,.12),snap=fresh||previousHip.distanceToSquared(center)>5;
      if(snap){lookHeading=heading;angle=heading+1.12;lastClearHip.copy(center);}
      if(snap)trail.length=0;
      if(!trail.length||trail[trail.length-1].distanceToSquared(center)>.10){trail.push(center.clone());if(trail.length>36)trail.shift();}
      lookHeading+=delta(heading,lookHeading)*(1-Math.exp(-6.2*step));
      untilPlan-=step;
      if(snap||untilPlan<=0||Math.abs(aspect-camera.aspect)>.015){
        plan(camera,center,heading,snap);untilPlan=.23;aspect=camera.aspect;
      }
      cutCooldown=Math.max(0,cutCooldown-step);
      if(!snap&&!clear(camera.position.x,camera.position.z,center.x,center.z))maskedFor+=step;else maskedFor=0;
      const lensRange=Math.hypot(camera.position.x-center.x,camera.position.z-center.z);
      const headX=center.x+skullLead*Math.sin(heading),headZ=center.z+skullLead*Math.cos(heading);
      const headRange=Math.hypot(camera.position.x-headX,camera.position.z-headZ);
      let cut=false;
      if(!snap&&(cutCooldown<=0||headRange<1.65)&&(lensRange<3.52||headRange<2.15||maskedFor>.44)){
        // A clean edit to a second clear camera mark preserves the complete skeleton
        // when joinery forces the tracking shot up against its rib cage.
        plan(camera,center,heading,true);untilPlan=.33;
        const newHeadRange=Math.hypot(cameraGoal.x-headX,cameraGoal.z-headZ);
        cut=distance>Math.max(4.20,lensRange+.64)||maskedFor>.44&&distance>3.1||headRange<2.15&&newHeadRange>2.70&&distance>2.65;
        cutCooldown=cut?2.45:.36;
        if(cut)maskedFor=0;
      }
      cameraGoal.set(center.x+Math.sin(angle)*distance,0,center.z+Math.cos(angle)*distance);
      cameraGoal.y=eyeHeight(cameraGoal.x,cameraGoal.z,lift);
      if(snap||cut){
        camera.position.copy(cameraGoal);
      }else{
        // Never interpolate a shortcut through a corner. Retract toward the clear
        // sightline first, then resume the next dolly angle once its path opens.
        const old=camera.position;
        if(!clear(center.x,center.z,cameraGoal.x,cameraGoal.z)){untilPlan=0;cameraGoal.lerp(center,.26);cameraGoal.y=eyeHeight(cameraGoal.x,cameraGoal.z,lift);}
        const alpha=1-Math.exp(-2.2*step);
        const bearing=Math.atan2(old.x-center.x,old.z-center.z),d0=Math.hypot(old.x-center.x,old.z-center.z);
        const maxTurn=step*2.9/Math.max(1.3,d0);
        const a=bearing+MathUtils.clamp(delta(angle,bearing)*alpha,-maxTurn,maxTurn),r=MathUtils.lerp(d0,distance,alpha);
        next.set(center.x+r*Math.sin(a),MathUtils.lerp(old.y,cameraGoal.y,alpha),center.z+r*Math.cos(a));
        if(!clear(old.x,old.z,next.x,next.z)||!clear(center.x,center.z,next.x,next.z)){
          untilPlan=0;
          // The previous hip sightline is a traversable escape corridor. Slide along it
          // only as far as necessary to keep the animal visible around the next corner.
          if(!clear(old.x,old.z,center.x,center.z)){
            for(let j=trail.length-1;j>=0;j--){const h=trail[j];if(clear(old.x,old.z,h.x,h.z)){lastClearHip.copy(h);break;}}
          }
          const toLast=old.distanceTo(lastClearHip),n=Math.max(2,Math.ceil(toLast/.12));
          const withdraw=Math.min(1,step*2.7/Math.max(.05,toLast));
          for(let i=0;i<=n;i++){
            next.copy(old).lerp(lastClearHip,Math.min(1,withdraw+i/n));next.y=MathUtils.lerp(old.y,cameraGoal.y,alpha);
            if(clear(old.x,old.z,next.x,next.z)&&clear(center.x,center.z,next.x,next.z))break;
          }
        }
        const shift=next.distanceTo(old),limit=step*3.6;
        if(shift>limit)next.lerp(old,1-limit/shift);
        if(clear(old.x,old.z,next.x,next.z))old.copy(next);
      }
      if(clear(camera.position.x,camera.position.z,center.x,center.z))lastClearHip.copy(center);
      camera.position.y=Math.min(camera.position.y,eyeHeight(camera.position.x,camera.position.z,lift));
      next.set(center.x+aimLead*Math.sin(lookHeading),aimHeight,center.z+aimLead*Math.cos(lookHeading));
      if(snap||cut)target.copy(next);else target.lerp(next,1-Math.exp(-9*step));
      aim.copy(target);face.set(center.x+3.035*Math.sin(heading),2.835,center.z+3.035*Math.cos(heading));
      // Preserve the skull and pom-pom when a narrow passage makes a tail crop unavoidable.
      for(let i=0;i<4;i++){
        camera.lookAt(aim);camera.updateMatrixWorld();
        screen.set(center.x+skullLead*Math.sin(heading),2.35,center.z+skullLead*Math.cos(heading)).project(camera);
        let edge=Math.max(Math.abs(screen.x)/.83,Math.abs(screen.y)/.85);
        screen.set(center.x+hatLead*Math.sin(heading),3.32,center.z+hatLead*Math.cos(heading)).project(camera);edge=Math.max(edge,Math.abs(screen.x)/.83,Math.abs(screen.y)/.85);
        if(edge<1)break;
        aim.lerp(face,MathUtils.clamp(1.05-.96/edge,.06,1));
      }
      camera.lookAt(aim);previousHip.copy(center);fresh=false;
    },
  };
}

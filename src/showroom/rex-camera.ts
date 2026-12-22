import { Box2, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { rexRoute } from './rex-route';
import { trackingRail } from './rex-tracking';
import { dealerGate,thresholdZ } from './atelier-walk';

function eyeHeight(x:number,z:number,lift:number){
  const gate=Math.min(Math.hypot(x,z-thresholdZ),Math.hypot(x-dealerGate.x,z-dealerGate.z));
  const open=MathUtils.smootherstep(gate,1.63,3.54);
  return MathUtils.lerp(2.12,2.73+lift,open);
}

/** The same distance drives both the walking clip and the camera. There
 * are no raycasts, direction searches or cuts during automatic playback. */
export function rexCamera(blocks:Box2[],route=rexRoute(blocks)){
  const rail=trackingRail(route,blocks);
  const target=new Vector3(),face=new Vector3(),aim=new Vector3(),screen=new Vector3();
  let fresh=true,travel=0,offset=0,lift=0,height=0,previous=0;
  return {
    reset(){fresh=true;travel=offset=lift=height=0;},
    drag(dx:number,dy:number){
      travel=MathUtils.clamp(travel-dx*.012,-2.14,2.14);
      lift=MathUtils.clamp(lift+dy*.005,-.88,.61);
    },
    update(camera:PerspectiveCamera,center:Vector3,heading:number,dt:number,meters:number,skull?:Vector3){
      const step=MathUtils.clamp(dt,0,.085),ease=1-Math.exp(-7*step);
      const change=Math.abs(meters-previous);
      const dist=Math.min(change,Math.abs(route.length-change));
      previous=meters;
      if(dist>1.3)fresh=true;
      offset+=(travel-offset)*ease;
      height+=(lift-height)*ease;
      // Slide along the safe track when dragged. Return gradually with the
      // next few strides, but keep the chosen framing while paused.
      if(!fresh)travel*=Math.exp(-.60*dist);
      const lens=rail(meters+offset);
      camera.position.set(lens.x,eyeHeight(lens.x,lens.z,height),lens.z);
      const sx=Math.sin(heading),sz=Math.cos(heading);
      const dip=skull?MathUtils.smoothstep(skull.y,1.08,2.07):1;
      const lead=camera.aspect<.82?1.64:.91;
      const goal=screen.set(center.x+lead*sx,1.42+.18*dip,center.z+lead*sz);
      if(fresh)target.copy(goal);else target.lerp(goal,ease);
      face.set(center.x+2.98*sx,1.64+1.09*dip,center.z+2.98*sz);
      // Ease the framing toward the head in portrait or at the tightest
      // bends. The lens never has to jump to the other side of a shelf.
      aim.copy(target);
      for(let i=0;i<4;i++){
        camera.lookAt(aim);camera.updateMatrixWorld();
        screen.set(center.x+3.23*sx,1.51+.84*dip,center.z+3.23*sz).project(camera);
        let edge=Math.max(Math.abs(screen.x)/.83,Math.abs(screen.y)/.85);
        screen.set(center.x+2.56*sx,2.44+.88*dip,center.z+2.56*sz).project(camera);
        edge=Math.max(edge,Math.abs(screen.x)/.83,Math.abs(screen.y)/.85);
        if(edge<1)break;
        aim.lerp(face,MathUtils.clamp(1.02-1/edge,0,.77));
      }
      camera.lookAt(aim);fresh=false;
    },
  };
}

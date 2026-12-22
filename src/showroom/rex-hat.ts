import * as T from 'three';

const tau=2*Math.PI;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const smooth=(t:number)=>T.MathUtils.smoothstep(t,.48,1);
type Surface=(u:number,t:number)=>[T.Vector3,T.Vector3];

// A short, irregular fleece pile. The fibres are geometry so the silhouettes
// stay soft from either side of the skull, including in the floor reflection.
function fleece(shape:Surface, fabric:T.Material, count:number){
  const vertices:number[]=[],normals:number[]=[],indices:number[]=[];
  const point=(p:T.Vector3,n:T.Vector3)=>{
    vertices.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
  };
  const slices=80,rings=24;
  for(let i=0;i<=rings;i++)for(let j=0;j<=slices;j++){
    const [p,n]=shape(j/slices*tau,i/rings);
    point(p,n);
    if(i && j){
      const k=i*(slices+1)+j;
      indices.push(k-slices-2,k,k-slices-1,k-slices-2,k-1,k);
    }
  }
  let seed=21702;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<count;i++){
    const [p,n]=shape(tau*random(),random());
    const axis=v(random()-.5,random()-.5,random()-.5).cross(n).normalize();
    const length=.013+random()*.026;
    const k=vertices.length/3;
    point(p.clone().addScaledVector(axis,-.005),n);
    point(p.clone().addScaledVector(axis,.005),n);
    point(p.addScaledVector(n,length).addScaledVector(axis,(random()-.5)*.021),
      n.clone().addScaledVector(axis,(random()-.5)*.89).normalize());
    indices.push(k,k+1,k+2,k+2,k+1,k);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setIndex(indices);
  return new T.Mesh(geo,fabric);
}

export function santaHat(){
  const hat=new T.Group();
  hat.name='Weihnachtsmütze';
  // Local coordinates of the PHINIX cranium, nose pointing along -X.
  hat.position.set(-.429,.228,0);
  hat.rotation.z=-.064;
  const white=new T.MeshPhysicalMaterial({color:'#fff8eb',roughness:.89,sheen:1,sheenRoughness:.65,sheenColor:'#fff8f1'});
  const red=new T.MeshPhysicalMaterial({color:'#df0622',roughness:.87,sheen:.76,sheenRoughness:.78,sheenColor:'#ff787d',side:T.DoubleSide});
  const cuff=fleece((a,t)=>{
    const b=t*tau,r=.107*Math.cos(b)+.006*Math.sin(21*a+2*b)+.004*Math.cos(8*a-4*b);
    const p=v((.448+r)*Math.cos(a),.128*Math.sin(b)+.015*Math.sin(3*a),(.397+r)*Math.sin(a));
    const n=v(Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a));
    return [p,n];
  },white,9200);
  const ball=fleece((a,t)=>{
    const y=2*t-1,r=Math.sqrt(Math.max(0,1-y*y)),n=v(r*Math.cos(a),y,r*Math.sin(a));
    return [n.clone().multiplyScalar(.164+.006*Math.sin(a*7+t*16)),n];
  },white,3800);
  // Build folded rings normal to a curved cloth centreline. The cone turns
  // back over the neck, leaving the eyes and both jaws clear.
  const path=new T.CatmullRomCurve3([
    v(0,.01,0),v(-.015,.235,0),v(.036,.483,.016),v(.16,.71,.038),
    v(.342,.84,.095),v(.53,.829,.215),v(.704,.666,.337),v(.799,.41,.42),
  ]);
  const pos:number[]=[],swing:number[]=[],fold:number[]=[],index:number[]=[];
  const rings=56,sides=88;
  const frames=path.computeFrenetFrames(rings,false);
  for(let j=0;j<=rings;j++){
    const t=j/rings,center=path.getPointAt(t),k=smooth(t);
    const normal=frames.normals[j],binormal=frames.binormals[j];
    const radius=.444*(1-.986*t)**1.37+.018;
    for(let i=0;i<sides;i++){
      const a=i*tau/sides;
      const seam=.027*Math.sin(7*a-3*t)+.014*Math.cos(13*a+5*t)+.026*Math.cos(34*t+3*Math.sin(a*2));
      const r=radius*(1+seam+.04*Math.sin(12*t-3*a));
      const p=center.clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(binormal,r*Math.sin(a));
      pos.push(p.x,p.y,p.z*.93);
      swing.push(.042*k,0,.105*k);fold.push(-.023*k,.067*k,0);
      if(j){
        const x=j*sides+i,b=j*sides+(i+1)%sides;
        index.push(x-sides,b-sides,b,x-sides,b,x);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(index);geo.computeVertexNormals();
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=[new T.Float32BufferAttribute(swing,3),new T.Float32BufferAttribute(fold,3)];
  const cap=new T.Mesh(geo,red),end=path.getPointAt(1);
  hat.add(cuff,cap,ball);
  function update(phase:number){
    const sway=.65*Math.sin(phase-.83)+.19*Math.sin(phase*.42);
    const lift=.56*Math.sin(2*phase-1.42);
    cap.morphTargetInfluences![0]=sway;
    cap.morphTargetInfluences![1]=lift;
    ball.position.set(end.x+.042*sway-.023*lift,end.y-.05+.067*lift,end.z*.93+.105*sway);
  }
  update(0);
  return {hat,update};
}

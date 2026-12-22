import * as T from 'three';

const tau = Math.PI * 2;

// A single wax profile includes the heel, irregular rolled lip, melted pool and wick well.
function pillarGeometry() {
  const profile = [[.01,0,0],[.89,0,0],[.97,.012,.01],[1,.045,.02],[1,.42,.23],
    [.994,.73,.50],[.996,.91,.72],[.97,.986,.82],[.91,1,.87],[.81,.986,.90],
    [.68,.980,.95],[.48,.964,.98],[.24,.956,1],[.004,.956,1]];
  const pos:number[]=[], uv:number[]=[], colors:number[]=[], indices:number[]=[];
  const n=28;
  for(let j=0;j<profile.length;j++)for(let i=0;i<n;i++){
    const [radius,height,heat]=profile[j],angle=i*tau/n;
    const irregular=.52*Math.sin(3*angle+.3)+.29*Math.sin(5*angle-1.6)+.19*Math.sin(2*angle+1.1);
    const influence=Math.max(0,1-Math.abs(j-8)/4);
    const r=radius*(1+.012*irregular*influence);
    pos.push(r*Math.sin(angle),height+irregular*.021*influence,r*Math.cos(angle));
    uv.push(.5,heat);
    const creamy=new T.Color('#eee4cb').lerp(new T.Color('#ffe7b7'),heat*heat);
    creamy.multiplyScalar(.99+.012*Math.sin(7*angle)*Math.sin(height*Math.PI));
    colors.push(creamy.r,creamy.g,creamy.b);
    if(j+1<profile.length){const a=j*n+i,b=j*n+(i+1)%n;indices.push(a,b,a+n,b,b+n,a+n);}
  }
  const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
}

function warmWax() {
  const bytes=new Uint8Array(64*4);
  for(let i=0;i<64;i++){
    const glow=T.MathUtils.smoothstep(i/63,.55,.99);
    bytes.set([Math.round(247*glow),Math.round(130*glow),Math.round(40*glow),255],i*4);
  }
  const heat=new T.DataTexture(bytes,1,64);heat.colorSpace=T.SRGBColorSpace;
  heat.minFilter=heat.magFilter=T.LinearFilter;heat.needsUpdate=true;
  return new T.MeshPhysicalMaterial({color:'#fffdf8',vertexColors:true,roughness:.65,clearcoat:.13,clearcoatRoughness:.46,
    emissive:'#ffffff',emissiveMap:heat,emissiveIntensity:1.04});
}

function brassTray(){
  const profile=[[.001,0],[.117,0],[.128,.004],[.129,.010],[.124,.015],[.110,.019],
    [.122,.024],[.172,.026],[.194,.036],[.207,.042],[.210,.046],[.208,.049],
    [.205,.050],[.201,.047],[.198,.044],[.182,.037],[.156,.031],[.105,.029],[.001,.029]];
  const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),56),colors:number[]=[];
  for(let i=0;i<geo.getAttribute('position').count;i++){
    const j=i%profile.length;
    const c=new T.Color(j===3||j===6?'#997548':j>=10&&j<=13?'#e1bd7c':j>13?'#cba663':'#b18c52');
    colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return geo;
}

// The hot heart is drawn before the amber envelope. Each has a fully modeled curved silhouette.
function flameGeometry(){
  const pos:number[]=[],rgb:number[]=[],alpha:number[]=[],indices:number[]=[],sides=12;
  for(const core of [true,false]){
    const profile=core?[[.07,0],[.25,.10],[.32,.23],[.25,.40],[.08,.56],[.002,.66]]:
      [[.11,0],[.41,.10],[.50,.25],[.43,.44],[.26,.66],[.12,.84],[.001,1]];
    const shades=core?['#c98e69','#ffe79f','#fffad5','#fffbdc','#fff0ad','#ffd66a']:
      ['#b282c2','#ffd58a','#fff3b4','#ffc357','#ff952b','#ff7015','#f25a13'];
    const first=pos.length/3;
    for(let j=0;j<profile.length;j++)for(let k=0;k<sides;k++){
      const [r,y]=profile[j],a=tau*k/sides;pos.push(r*Math.sin(a)+.21*y*y,y,r*Math.cos(a)-.10*y*y);
      const c=new T.Color(shades[j]);rgb.push(c.r,c.g,c.b);
      alpha.push(core?.98:[.46,.52,.36,.48,.68,.78,.28][j]);
      if(j+1<profile.length){const a=first+j*sides+k,b=first+j*sides+(k+1)%sides;indices.push(a,b,a+sides,b,b+sides,a+sides);}
    }
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('flameColor',new T.Float32BufferAttribute(rgb,3));geometry.setAttribute('flameAlpha',new T.Float32BufferAttribute(alpha,1));
  geometry.setIndex(indices);return geometry;
}

export function atriumCandles(positions: readonly (readonly number[])[]){
  const group=new T.Group();group.name='Atrium · Kerzen auf Messingtabletts';
  const sets=positions.filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1])&&Number.isFinite(p[2])&&(p[3]??1)>0&&Number.isFinite(p[3]??1));
  const count=sets.reduce((n,_,i)=>n+(i%3===1?3:4),0);
  const trays=new T.InstancedMesh(brassTray(),new T.MeshStandardMaterial({vertexColors:true,metalness:.82,roughness:.27}),sets.length);
  const pillars=new T.InstancedMesh(pillarGeometry(),warmWax(),count);
  const wickCurve=new T.QuadraticBezierCurve3(new T.Vector3(),new T.Vector3(.001,.010,0),new T.Vector3(.005,.017,.001));
  const wicks=new T.InstancedMesh(new T.TubeGeometry(wickCurve,5,.00145,5,false),new T.MeshStandardMaterial({color:'#34241e',roughness:1}),count);
  const time={value:0};
  const motion=`float phase=dot(instanceMatrix[3].xz,vec2(61.7,37.1));
    float slow=sin(4.3*seconds+phase), quick=sin(9.7*seconds-phase*1.71), flicker=.65*slow+.35*quick;`;
  const fire=new T.ShaderMaterial({uniforms:{seconds:time},transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`uniform float seconds; attribute vec3 flameColor; attribute float flameAlpha;
      varying vec3 tint; varying float opacity;
      void main(){${motion}
        vec3 p=position; p.x+=p.y*p.y*(.23*slow+.16*quick); p.z+=p.y*p.y*.14*cos(3.1*seconds+phase);
        p.y*=1.+.077*flicker;tint=flameColor*vec3(7.5,4.35,2.4)*(1.+.11*flicker);opacity=flameAlpha;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 tint; varying float opacity; void main(){gl_FragColor=vec4(tint,opacity);
      #include <colorspace_fragment>
    }`});
  const flames=new T.InstancedMesh(flameGeometry(),fire,count);
  const bloom=new T.ShaderMaterial({uniforms:{seconds:time},blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`uniform float seconds; varying vec2 coord; varying float pulse;
      void main(){${motion} coord=uv-.5; pulse=.90+.10*flicker;
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        center.xy+=position.xy*length((modelViewMatrix*instanceMatrix)[0].xyz)*(.97+.03*flicker);
        gl_Position=projectionMatrix*center;}`,
    fragmentShader:`varying vec2 coord; varying float pulse; void main(){
      float d=dot(coord,coord);float veil=(.058*exp(-18.*d)+.31*exp(-132.*d)+.67*exp(-570.*d))*pulse*(1.-smoothstep(.15,.25,d));
      gl_FragColor=vec4(1.35,.49,.092,veil);
      #include <colorspace_fragment>
    }`});
  const halos=new T.InstancedMesh(new T.PlaneGeometry(1,1),bloom,count);
  // Width, depth, radius and height are measured in metres before the tray is scaled.
  const layout=[[-.070,-.047,.062,.312],[.064,-.046,.049,.248],[.060,.073,.046,.152],[-.051,.078,.038,.193]];
  const pose=new T.Object3D();
  function place(mesh:T.InstancedMesh,index:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number){
    pose.position.set(x,y,z);pose.scale.set(sx,sy,sz);pose.rotation.set(0,yaw,0);pose.updateMatrix();mesh.setMatrixAt(index,pose.matrix);
  }
  let candle=0;
  sets.forEach(([x,y,z,s=1],i)=>{
    const yaw=i*2.39996,cs=Math.cos(yaw),sn=Math.sin(yaw);
    place(trays,i,x,y,z,s,s,s,0);
    for(let j=0;j<(i%3===1?3:4);j++,candle++){
      const [dx,dz,radius,height]=layout[j],cx=x+(dx*cs+dz*sn)*s,cz=z+(dz*cs-dx*sn)*s;
      const base=y+.029*s,h=height*(1+.022*Math.sin(i+j*2.31))*s,well=base+h*.956,turn=yaw+j*1.39;
      place(pillars,candle,cx,base,cz,radius*s,h,radius*s,turn);
      place(wicks,candle,cx,well-.001*s,cz,s,s,s,turn);
      const fy=well+.013*s;
      place(flames,candle,cx,fy,cz,.026*s,(.062+.006*Math.cos(j))*s,.025*s,turn);
      place(halos,candle,cx,fy+.020*s,cz,.47*s,.47*s,.47*s,0);
    }
  });
  trays.name='Messingtabletts';pillars.name='Elfenbeinwachs';wicks.name='Dochte';flames.name='Kerzenflammen';halos.name='Kerzenschimmer';
  trays.castShadow=pillars.castShadow=true;trays.receiveShadow=pillars.receiveShadow=true;
  flames.renderOrder=2;halos.renderOrder=3;
  for(const mesh of [trays,pillars,wicks,flames,halos]){mesh.computeBoundingSphere();group.add(mesh);}
  return {group,update(seconds:number){time.value=seconds;}};
}

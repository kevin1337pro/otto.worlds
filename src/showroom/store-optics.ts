import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

/** Rough reflection of the real interior on the honed terrazzo. */
export function polishedFloor(){
  const mirror=new Reflector(new THREE.PlaneGeometry(22,23),{
    textureWidth:768,textureHeight:512,clipBias:.001,multisample:0,
    shader:{
      uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},
      vertexShader:`
        uniform mat4 textureMatrix;
        varying vec4 projected;
        varying vec3 worldPos;
        void main(){
          worldPos=(modelMatrix*vec4(position,1.)).xyz;
          projected=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec4 projected;
        varying vec3 worldPos;
        uniform sampler2D tDiffuse;
        void main(){
          vec2 uv=projected.xy/projected.w;
          float grazing=1.-clamp(normalize(cameraPosition-worldPos).y,0.,1.);
          vec3 sky=vec3(0.);
          for(int i=0;i<12;i++){
            float a=float(i)*2.399963;
            vec2 jitter=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/12.);
            sky+=texture2D(tDiffuse,uv+jitter*vec2(.0032,.012)).rgb;
          }
          gl_FragColor=vec4(sky/12.,.074+.39*pow(grazing,2.4));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }
  });
  const shader=mirror.material as THREE.ShaderMaterial;
  shader.transparent=true;shader.depthWrite=false;
  mirror.raycast=()=>{};mirror.renderOrder=0;
  mirror.rotation.x=-Math.PI/2;mirror.position.set(17,.0035,6.8);
  return mirror;
}

export function pixelDimensions(width:number,height:number,quality:boolean,scale:number,maxEdge:number) {
  // At 16:9 this is exactly 3840 × 2160. Retain the display aspect ratio in portrait and split view.
  const longest=Math.max(width,height);
  const ceiling=Math.min(maxEdge/longest,Math.sqrt((3840*2160)/(width*height)));
  const density=quality ? Math.min(3840/longest,ceiling) : Math.min(Math.max(1,scale),ceiling);
  return [Math.max(1,Math.round(width*density)), Math.max(1,Math.round(height*density))] as const;
}

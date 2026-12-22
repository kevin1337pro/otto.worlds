import * as T from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const vertexShader=`
  varying vec2 coord;
  void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
`;

/**
 * Every frame uses the same scene colour and depth buffer, including the photo export.
 * Reusing depth avoids drawing all the geometry a second time for ambient occlusion.
 * Resolve only the low frequency lighting and lens glow at a lower resolution.
 */
export function storeCamera(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const film=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType, depthTexture:new T.DepthTexture(1,1),
    minFilter:T.LinearFilter,magFilter:T.LinearFilter
  });
  const indirect=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const glow=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const texel=new T.Vector2();
  const lighting=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,vertexShader,
    uniforms:{screenDepth:{value:film.depthTexture},beauty:{value:film.texture},texel:{value:texel},
      lens:{value:1},zNear:{value:camera.near},zFar:{value:camera.far}},
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D screenDepth,beauty;
      uniform vec2 texel;
      uniform float lens,zNear,zFar;
      float distanceAt(vec2 uv) {
        float z=texture2D(screenDepth,uv).r;
        return zNear*zFar/(zFar-z*(zFar-zNear));
      }
      float horizon(vec2 offset,float z,float width) {
        float rise=z-distanceAt(coord+offset);
        float slope=rise*inversesqrt(rise*rise+width*width);
        return mix(slope,min(slope,0.),smoothstep(.24,1.10,abs(rise)));
      }
      void main() {
        float z=distanceAt(coord);
        float pixel=max(.00001,z*lens);
        float scale=clamp(.27/pixel,12.,112.);
        float ao=0.;
        // Opposed samples cancel the slope of a flat surface and retain concave edges.
        for(int i=0;i<14;++i){
          float t=(float(i)+.5)/14.;
          float a=float(i)*2.399963;
          vec2 offset=round(vec2(cos(a),sin(a))*(3.25+t*t*scale));
          float width=length(offset)*pixel;
          vec2 stepUV=offset*texel;
          float d=horizon(stepUV,z,width)+horizon(-stepUV,z,width);
          ao+=max(0.,d-.045);
        }
        vec2 tap=texel*.84;
        vec3 c=.25*(texture2D(beauty,coord+tap).rgb+texture2D(beauty,coord-tap).rgb
          +texture2D(beauty,coord+vec2(tap.x,-tap.y)).rgb+texture2D(beauty,coord+vec2(-tap.x,tap.y)).rgb);
        vec3 highlight=max(vec3(0.),c-.60);
        gl_FragColor=vec4(highlight/(highlight+1.4),min(.53,ao*.052));
      }`
  });

  // Soft diffusion from lit signs, strong window light, metal edges and the lamp shades.
  const blur=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,vertexShader,
    uniforms:{lightMap:{value:indirect.texture},texel:{value:texel}},
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D lightMap;
      uniform vec2 texel;
      void main(){
        vec3 total=texture2D(lightMap,coord).rgb*2.;
        for(int i=0;i<16;++i){
          float a=float(i)*2.399963;
          vec2 offset=vec2(cos(a),sin(a))*(3.+float(i)*1.48);
          total+=texture2D(lightMap,coord+offset*texel).rgb;
        }
        gl_FragColor=vec4(total/18.,1.);
      }`
  });
  const develop=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,vertexShader,
    uniforms:{beauty:{value:film.texture},indirect:{value:indirect.texture},glow:{value:glow.texture},
      texel:{value:texel},exposure:{value:.86}},
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D beauty,indirect,glow;
      uniform vec2 texel;
      uniform float exposure;
      void main(){
        vec3 c=texture2D(beauty,coord).rgb;
        // A narrow reconstruction filter follows diagonal edges when seen in motion.
        vec3 dx=dFdx(c),dy=dFdy(c);
        float edge=min(1.,dot(abs(dx)+abs(dy),vec3(.55)));
        vec2 r=texel*.47;
        vec3 smoothColor=.5*(texture2D(beauty,coord-r).rgb+texture2D(beauty,coord+r).rgb);
        c=mix(c,smoothColor,.34*edge);
        float shade=texture2D(indirect,coord).a;
        c*=1.-shade*vec3(.88,.97,1.);
        c+=texture2D(glow,coord).rgb*vec3(.205,.176,.144);
        vec2 frame=coord-.5;
        float falloff=dot(frame,frame);
        c=max(vec3(0.),c*exposure*(1.-falloff*falloff*.70));
        c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const quad=new FullScreenQuad(lighting);
  return {
    render(){
      const w=renderer.domElement.width,h=renderer.domElement.height;
      if(w<2||h<2)return;
      film.setSize(w,h);
      indirect.setSize(Math.ceil(w/3),Math.ceil(h/3));
      glow.setSize(Math.ceil(w/8),Math.ceil(h/8));
      texel.set(1/w,1/h);
      lighting.uniforms.lens.value=2*Math.tan(camera.fov*Math.PI/360)/h;
      develop.uniforms.exposure.value=renderer.toneMappingExposure*(hdr?1:1.28);
      try{
        renderer.setRenderTarget(film);
        renderer.render(scene,camera);
        renderer.setRenderTarget(indirect);
        quad.material=lighting;quad.render(renderer);
        renderer.setRenderTarget(glow);
        quad.material=blur;quad.render(renderer);
        renderer.setRenderTarget(null);
        quad.material=develop;quad.render(renderer);
      }finally{
        renderer.setRenderTarget(null);
      }
    },
    dispose(){
      film.dispose();indirect.dispose();glow.dispose();quad.dispose();
      blur.dispose();lighting.dispose();develop.dispose();
    }
  };
}


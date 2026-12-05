import * as T from 'three';

export const plateWidth=104,plateHeight=78;
export const plateAim=new T.Vector3(0,0,-6);
export const direction=new T.Vector3(8.4,16.3,13.4).normalize();
export const plateEye=plateAim.clone().addScaledVector(direction,72);
export function plateCamera(){
  const c=new T.OrthographicCamera(-plateWidth/2,plateWidth/2,plateHeight/2,-plateHeight/2,.1,160);
  c.position.copy(plateEye);c.lookAt(plateAim);c.updateMatrixWorld();return c;
}
export class CoastPlate{
  readonly mesh:T.Mesh;
  private mat:T.ShaderMaterial;
  private reference=plateCamera();
  private v=new T.Vector3();
  ready=false;failed=false;
  constructor(){
    const loader=new T.TextureLoader();let loaded=0;const ok=()=>{this.ready=++loaded===2;},bad=()=>{this.failed=true;};
    const colour=loader.load('./art/coast.webp',ok,undefined,bad),depth=loader.load('./art/sounding.png',ok,undefined,bad);
    colour.generateMipmaps=false;colour.minFilter=T.LinearFilter;colour.colorSpace=T.NoColorSpace;
    depth.magFilter=depth.minFilter=T.NearestFilter;depth.generateMipmaps=false;depth.colorSpace=T.NoColorSpace;
    this.mat=new T.ShaderMaterial({uniforms:{picture:{value:colour},sounding:{value:depth},center:{value:new T.Vector2()},span:{value:new T.Vector2()},bias:{value:0},clock:{value:0}},
      vertexShader:'varying vec2 screenUV;void main(){screenUV=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`precision highp float;varying vec2 screenUV;uniform sampler2D picture;uniform sampler2D sounding;uniform vec2 center;uniform vec2 span;uniform float bias;uniform float clock;
      void main(){
        vec2 uv=center+(screenUV-.5)*span;
        if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){gl_FragColor=vec4(.15,.38,.40,1.);gl_FragDepth=.999;return;}
        vec3 layer=texture2D(sounding,uv).rgb;vec2 flow=vec2(0.);
        if(layer.b>.8)flow=vec2(sin(uv.y*391.+clock*.92+sin(uv.x*190.)),cos(uv.x*307.+clock*.72))*.00047;
        vec3 col=texture2D(picture,uv+flow).rgb;
        if(layer.b>.8)col+=vec3(.043,.047,.03)*pow(max(0.,sin(uv.y*1520.+sin(uv.x*246.+clock*.6)*4.+clock*1.6)),9.)*max(0.,sin(uv.x*346.+uv.y*166.-clock*.6));
        gl_FragColor=vec4(col,1.);gl_FragDepth=clamp((layer.r*65280.+layer.g*255.)/65535.+bias,.00001,.99999);
      }`
    });
    this.mesh=new T.Mesh(new T.PlaneGeometry(2,2),this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=-2;this.mesh.visible=false;
  }
  update(cam:T.OrthographicCamera,focus:T.Vector3,clock:number){
    const c=this.v.copy(focus).project(this.reference),u=this.mat.uniforms;
    u.center.value.set(c.x*.5+.5,c.y*.5+.5);u.span.value.set((cam.right-cam.left)/plateWidth,(cam.top-cam.bottom)/plateHeight);
    u.bias.value=this.v.copy(cam.position).sub(plateEye).dot(direction)/(cam.far-cam.near);u.clock.value=clock;
  }
}

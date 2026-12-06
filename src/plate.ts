import * as T from 'three';
import {direction, plateCamera, plateEye, plateHeight, plateWidth} from './projection';
import {Cutaway, cutFragment} from './cutaway';
export {plateCamera} from './projection';

export class CoastPlate{
  readonly mesh:T.Mesh;
  private mat:T.ShaderMaterial;
  private reference=plateCamera();
  private v=new T.Vector3();
  ready=false;
  readonly back=document.createElement('div');
  private art=document.createElement('div');
  private veil=document.createElement('section');
  private under=document.createElement('div');
  constructor(canvas:HTMLCanvasElement,private cut:Cutaway){
    this.back.className='coast-back';this.back.hidden=true;this.back.setAttribute('aria-hidden','true');
    const chart=new Image(),glints=new Image();chart.alt=glints.alt='';chart.draggable=glints.draggable=false;
    this.art.append(chart,glints);
    const cleared=new Image();cleared.alt='';cleared.draggable=false;
    this.art.className=this.under.className='coast-art';this.veil.className='coast-window';this.veil.hidden=true;
    this.under.append(cleared);this.veil.append(this.under);this.back.append(this.art,this.veil);canvas.before(this.back);
    let count=0;const loaded=()=>{this.ready=++count===5;};
    chart.onload=glints.onload=cleared.onload=loaded;cleared.src='./art/coast-cut.webp';chart.src='./art/coast.webp';glints.src='./art/glints.png';
    const depth=new T.TextureLoader().load('./art/sounding.png',loaded);
    depth.magFilter=depth.minFilter=T.NearestFilter;depth.generateMipmaps=false;depth.colorSpace=T.NoColorSpace;
    const underDepth=new T.TextureLoader().load('./art/sounding-cut.png',loaded);
    underDepth.magFilter=underDepth.minFilter=T.NearestFilter;underDepth.generateMipmaps=false;underDepth.colorSpace=T.NoColorSpace;
    this.mat=new T.ShaderMaterial({colorWrite:false,uniforms:{cutWindows:{value:cut.windows},viewportAspect:cut.aspect,underDepth:{value:underDepth},sounding:{value:depth},center:{value:new T.Vector2()},span:{value:new T.Vector2()},bias:{value:0}},
      vertexShader:'varying vec2 screenUV;void main(){screenUV=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'precision highp float;'+cutFragment+`varying vec2 screenUV;uniform sampler2D sounding,underDepth;uniform vec2 center;uniform vec2 span;uniform float bias;
      void main(){
        vec2 uv=center+(screenUV-.5)*span;vec2 layer=texture2D(sounding,uv).rg;
        if(cutWeight(screenUV)>.29){
          vec3 lowerSample=texture2D(underDepth,uv).rgb;
          if(lowerSample.b>.5)layer=lowerSample.rg;
        }
        gl_FragColor=vec4(0.);gl_FragDepth=clamp((layer.r*65280.+layer.g*255.)/65535.+bias,.00001,.99999);
      }`
    });
    this.mesh=new T.Mesh(new T.PlaneGeometry(2,2),this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=-2;this.mesh.visible=false;
  }
  update(cam:T.OrthographicCamera,focus:T.Vector3,w:number,h:number){
    const c=this.v.copy(focus).project(this.reference),u=this.mat.uniforms;
    u.center.value.set(c.x*.5+.5,c.y*.5+.5);u.span.value.set((cam.right-cam.left)/plateWidth,(cam.top-cam.bottom)/plateHeight);
    u.bias.value=this.v.copy(cam.position).sub(plateEye).dot(direction)/(cam.far-cam.near);
    const scale=w/(4096*u.span.value.x);
    const x=w*.5-4096*scale*u.center.value.x,y=h*.5-3072*scale*(1-u.center.value.y);
    const transform='translate3d('+x.toFixed(3)+'px,'+y.toFixed(3)+'px,0) scale('+scale+')';
    this.art.style.transform=transform;
    const mask=this.cut.styleMask(h);this.veil.hidden=!mask;
    if(mask){this.under.style.transform=transform;this.veil.style.maskImage=mask;}
  }
}

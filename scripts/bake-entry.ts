import * as T from 'three';
import { Stage, type ViewActor } from '../src/render';
import { plateCamera } from '../src/plate';
const canvas=document.querySelector('canvas')!,stage=new Stage(canvas,'full',true);
stage.setQuality('high');
const c=plateCamera();const depth=new T.ShaderMaterial({side:T.DoubleSide,
 vertexShader:'varying float height;void main(){vec4 p=modelMatrix*vec4(position,1.);height=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:'varying float height;void main(){float v=floor(gl_FragCoord.z*65535.+.5);gl_FragColor=vec4(floor(v/256.)/255.,mod(v,256.)/255.,abs(height+1.87)<.012?1.:0.,1.);}'
});
const hero:ViewActor={x:.54,z:12.1,kind:'keeper',id:0,facing:.63,stride:0,moving:0,action:0,wind:0,hurt:0,dead:0,dash:0,marked:false};
Object.assign(window,{
 bakeTitle(){
   stage.renderer.setPixelRatio(1);stage.renderer.setSize(1920,1080,false);stage.titleCam.aspect=16/9;stage.titleCam.updateProjectionMatrix();
   stage.render({player:hero,foes:[{...hero,id:4,kind:'skitter',x:3.24,z:9.3,facing:-1.35}],spool:null,warnings:[],shots:[],tuned:[],time:1},.01,'title');
   return canvas.toDataURL('image/png').split(',')[1];
 },
 bakeTile(x:number,y:number,d:boolean,cut:boolean){
   stage.scene.fog=new T.FogExp2('#9cbab3',.0045);
   for(const v of stage.scene.children)v.visible=v===stage.stillLife||v===stage.water||v instanceof T.Light||v instanceof T.Object3D&&v.type==='Object3D';
   stage.foreground.visible=!cut;stage.renderer.setPixelRatio(1);stage.renderer.setSize(1024,768,false);
   c.setViewOffset(4096,3072,x*1024,y*768,1024,768);
   stage.scene.overrideMaterial=d?depth:null;stage.renderer.render(stage.scene,c);
   return canvas.toDataURL('image/png').split(',')[1];
 }
});

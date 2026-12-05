import { Stage, type ViewActor, type ViewFrame } from './render';
const stage=new Stage(document.querySelector('canvas')!,'target');
const player:ViewActor={x:.54,z:12.1,kind:'keeper',id:0,facing:.63,stride:0,moving:0,action:0,wind:0,hurt:0,dead:0,dash:0,marked:false};
const frame:ViewFrame={player,foes:[{...player,id:4,kind:'skitter',x:2.7,z:9.75,facing:2.50}],spool:null,warnings:[],shots:[],tuned:[],time:0};
const p=new URLSearchParams(location.search),mode=p.get('view')==='game'?'game':p.get('view')==='portrait'?'portrait':'title';
let last=performance.now();
function draw(now:number){const dt=Math.min(.09,(now-last)/1000);last=now;frame.time+=dt;stage.render(frame,dt,mode);document.body.dataset.ready='true';requestAnimationFrame(draw);}
addEventListener('resize',()=>stage.resize());requestAnimationFrame(draw);

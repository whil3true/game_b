import type {Lang} from './locale';

export function series(values:readonly number[]){
  if(!values.length)return null;
  const ordered=values.slice().sort((a,b)=>a-b);
  const percentile=(q:number)=>ordered[Math.ceil(q*ordered.length)-1];
  return {samples:ordered.length,mean:ordered.reduce((sum,n)=>sum+n,0)/ordered.length,
    p95:percentile(.95),p99:percentile(.99),max:ordered[ordered.length-1]};
}

export class GpuTimers {
  private ext:{TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number}|null;
  private pending:WebGLQuery[]=[];
  private running:WebGLQuery|null=null;
  readonly samples:number[]=[];
  constructor(private gl:WebGL2RenderingContext){this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');}
  begin(frame:number){
    if(frame%5||!this.ext||this.gl.isContextLost())return;
    const gl=this.gl,ext=this.ext;
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
      for(const q of this.pending)gl.deleteQuery(q);
      this.pending.length=0;return;
    }
    while(this.pending.length&&gl.getQueryParameter(this.pending[0],gl.QUERY_RESULT_AVAILABLE)){
      const q=this.pending.shift()!;
      this.samples.push(Number(gl.getQueryParameter(q,gl.QUERY_RESULT))/1e6);gl.deleteQuery(q);
      if(this.samples.length>1200)this.samples.shift();
    }
    if(frame%20||this.pending.length>=4)return;
    const q=gl.createQuery();if(!q)return;
    gl.beginQuery(ext.TIME_ELAPSED_EXT,q);this.running=q;
  }
  end(){
    if(!this.running||!this.ext)return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(this.running);this.running=null;
  }
}

type Sample={elapsed:number;cpu:number;seed:number;court:number;draws:number;triangles:number};
export class DesktopBenchmark {
  private frames:number[]=[];
  private cpu:number[]=[];
  private seeds=new Set<number>();
  private courts=new Set<number>();
  private elapsed=0;
  private seconds=-1;
  private draws=0;
  private triangles=0;
  private result:object|null=null;
  private button=document.createElement('button');
  private lastLang?:Lang;
  constructor(private lang:()=>Lang,private device:()=>object){
    this.button.id='benchmark-report';this.button.type='button';
    document.body.append(this.button);this.button.addEventListener('click',()=>this.download());this.paint();
  }
  private paint(){
    const language=this.lang(),seconds=Math.min(60,Math.floor(this.elapsed/1000));
    if(this.lastLang===language&&this.seconds===seconds)return;
    this.lastLang=language;this.seconds=seconds;this.button.disabled=!this.result;
    this.button.textContent=this.result?(language==='ru'?'Скачать замер · JSON':'Download benchmark · JSON'):
      (language==='ru'?'Замер в игре':'Gameplay benchmark')+' · '+seconds+' / 60 '+(language==='ru'?'с':'s');
  }
  sample(frame:Sample){
    if(!this.result){
      this.frames.push(frame.elapsed);this.cpu.push(frame.cpu);this.elapsed+=frame.elapsed;
      this.seeds.add(frame.seed);this.courts.add(frame.court);
      this.draws=Math.max(this.draws,frame.draws);this.triangles=Math.max(this.triangles,frame.triangles);
      if(this.elapsed>=60000){
        const interval=series(this.frames)!;
        this.result={...this.device(),activeSeconds:this.elapsed/1000,fps:1000/interval.mean,
          frameMs:interval,cpuMainFrameMs:series(this.cpu),seeds:[...this.seeds],courts:[...this.courts],
          peakDrawCalls:this.draws,peakSubmittedTriangles:this.triangles,frameIntervalsMs:this.frames};
      }
    }
    this.paint();
  }
  refreshLanguage(){this.paint();}
  private download(){
    if(!this.result)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(this.result,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='tideglass-benchmark.json';a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
}

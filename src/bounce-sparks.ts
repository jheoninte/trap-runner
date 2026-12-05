import {TILE} from './sim';
export interface Spark {x:number;y:number;vx:number;vy:number;life:number;ttl:number;tint:number;gdir:number;bounces:number}
export type SolidQuery=(col:number,row:number)=>boolean;

/** Bounded cosmetic particles. Querying terrain never writes back into the world. */
export class BounceSparks {
  readonly particles:Spark[]=Array.from({length:32},()=>({x:0,y:0,vx:0,vy:0,life:0,ttl:0,tint:0,gdir:1,bounces:0}));
  private seed=731;
  private random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
  emit(x:number,y:number,tint:number,count:number,kind:'land'|'spring'|'impact',face=1,gdir=1){
    let emitted=0;
    for(const p of this.particles){
      if(p.life>0)continue;if(emitted++>=count)break;
      const side=this.random()<.5?-1:1;
      const angle=kind==='land'?(side>0?0:Math.PI)-gdir*side*(.15+this.random()*.45):
        kind==='impact'&&this.random()<.7?Math.atan2(gdir*.12,-face)+(this.random()-.5)*1.4:
        -gdir*Math.PI/2+(this.random()-.5)*1.8;
      const speed=(kind==='land'?65:140)+this.random()*(kind==='impact'?220:130);
      p.x=x;p.y=y;p.vx=Math.cos(angle)*speed;p.vy=Math.sin(angle)*speed;
      p.life=p.ttl=.28+this.random()*.23;p.tint=tint;p.gdir=gdir;p.bounces=0;
    }
  }
  update(dt:number,solid:SolidQuery){
    if(!Number.isFinite(dt)||dt<=0)return;
    const duration=Math.min(.1,dt),steps=Math.ceil(duration*120),h=duration/steps;
    for(const p of this.particles){
      if(p.life<=0)continue;p.life-=dt;if(p.life<=0)continue;
      if(solid(Math.floor(p.x/TILE),Math.floor(p.y/TILE))){p.life=0;continue;}
      for(let i=0;i<steps;i++){
        p.vy+=600*p.gdir*h;
        const nx=p.x+p.vx*h;
        if(solid(Math.floor(nx/TILE),Math.floor(p.y/TILE))){p.vx*=-.55;p.bounces++;}else p.x=nx;
        const ny=p.y+p.vy*h;
        if(solid(Math.floor(p.x/TILE),Math.floor(ny/TILE))){p.vy*=-.45;p.vx*=.72;p.bounces++;}else p.y=ny;
      }
    }
  }
  reset(){for(const p of this.particles)p.life=0;this.seed=731;}
}

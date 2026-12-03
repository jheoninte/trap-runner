// Deterministic overlay compiler and fixed-slot scheduler. No Phaser, timers or browser APIs.
import type { World } from '../sim';
import type { StageDefinitionV1, EntityBinding, DelayedAction } from './contracts';

export const STAGE_LIMITS = { triggers: 32, actions: 128, pending: 64, perTick: 16, depth: 4, delay: 3600 } as const;
export const OP = { reveal: 0, startCrumble: 1, tripFloor: 2, armFlyingSpike: 3, setBeltDirection: 4, setLaserEnabled: 5, emitSignal: 6, showCue: 7 } as const;
type Binding = { type: EntityBinding['type'] | 'laser'; cells: number[]; keyMask: number; group: number };
type Action = { op: number; target: number; value: number; delay: number; trigger: number; decl: number };
type Trigger = { event: string; source: number; region?: {c0:number;r0:number;c1:number;r1:number}; priority: number; max: number; cooldown: number; actions: number[] };
export interface CompiledStage {
  bindings: Binding[];
  lasers: NonNullable<StageDefinitionV1['lasers']>;
  triggers: Trigger[];
  actions: Action[];
  signals: readonly string[];
  cues: string[];
  owned: Uint8Array;
  bindingAt: Int16Array;
  noTomb: Uint8Array;
  gateMask: Int32Array;
  exitMask: number;
  laserAt: Int16Array;
}

export function compileStage(def: {rows:string[]; zones:unknown} & Partial<Omit<StageDefinitionV1,'rows'|'zones'>>): CompiledStage {
  const c:CompiledStage={bindings:[],lasers:[],triggers:[],actions:[],signals:[],cues:[],owned:new Uint8Array(576),bindingAt:new Int16Array(576).fill(-1),noTomb:new Uint8Array(576),gateMask:new Int32Array(576).fill(-1),exitMask:-1,laserAt:new Int16Array(576).fill(-1)};
  const fail=(message:string):never=>{throw Error(`Stage schema: ${message}`);};
  const integer=(value:number,min:number,max:number,label:string)=>{if(!Number.isInteger(value)||value<min||value>max)fail(`${label} must be integer ${min}..${max}`);return value;};
  const cell=(p:readonly number[])=>{if(!Array.isArray(p)||p.length!==2)fail('invalid cell');return integer(p[1],0,17,'row')*32+integer(p[0],0,31,'column');};
  const tile=(i:number)=>def.rows[Math.floor(i/32)]?.[i%32];
  if(def.rows.length!==18||def.rows.some(r=>r.length!==32))fail('expected 32x18 grid');
  const overlays=['bindings','lasers','signals','triggers','noTombCells','previewAnnotations'] as const;
  if(def.schemaVersion===undefined){if(overlays.some(k=>def[k]!==undefined))fail('overlays require schemaVersion=1');return c;}
  if(def.schemaVersion!==1)fail('unsupported schemaVersion');
  const allowed=new Set(['rows','zones','schemaVersion',...overlays]);
  for(const key of Object.keys(def))if(!allowed.has(key))fail(`unsupported field ${key}`);
  if((def.triggers?.length??0)>STAGE_LIMITS.triggers)fail('trigger capacity exceeded');
  const ids=new Map<string,number>();const keys=new Map<string,number>();
  const keyCells=def.rows.flatMap((r,y)=>[...r].flatMap((ch,x)=>ch==='K'?[y*32+x]:[]));
  const add=(id:string,b:Binding)=>{if(typeof id!=='string'||!id.trim()||ids.has(id))fail(`duplicate/empty entity id ${id}`);ids.set(id,c.bindings.length);c.bindings.push(b);};
  const occupied=new Set<number>();
  const chars:Record<string,string>={key:'K',gate:'G',crumble:'F',tripwire:'Qq',hiddenSpike:'Ss',hiddenBlock:'H',flyingSpike:'Zz',belt:'<>',exit:'ER'};
  for(const b of def.bindings??[]) {
    if(!chars[b.type])fail(`unknown binding type ${b.type}`);
    const cells=('cell' in b?[cell(b.cell)]:b.cells.map(cell));
    if(!cells.length||new Set(cells).size!==cells.length)fail(`empty/duplicate cells ${b.id}`);
    for(const i of cells){if(!chars[b.type].includes(tile(i)))fail(`wrong tile for ${b.id}`);if(occupied.has(i))fail(`overlapping binding ${b.id}`);occupied.add(i);}
    if('activation' in b&&b.activation!==undefined&&!['legacy','trigger'].includes(b.activation))fail(`invalid activation ${b.id}`);
    if('activation' in b&&b.activation==='trigger')cells.forEach(i=>c.owned[i]=1);
    const mask=b.type==='key'?1<<keyCells.indexOf(cells[0]):0;
    cells.forEach(i=>c.bindingAt[i]=c.bindings.length);
    add(b.id,{type:b.type,cells,keyMask:mask,group:-1});
    if(b.type==='key')keys.set(b.id,mask);
  }
  const requirements=(list:readonly string[])=>{
    if(!list.length||new Set(list).size!==list.length)fail('empty/duplicate requiredKeys');
    return list.reduce((mask,id)=>{const k=keys.get(id);if(k===undefined)fail(`missing key ${id}`);return mask|k!;},0);
  };
  for(const b of def.bindings??[])if(b.type==='gate'||b.type==='exit'){
    const mask=requirements(b.requiredKeys);
    if(b.type==='exit')c.exitMask=mask;else b.cells.forEach(p=>c.gateMask[cell(p)]=mask);
  }
  c.lasers=def.lasers??[];
  c.lasers.forEach((g,index)=>{
    const period=integer(g.periodTicks,2,3600,'period');
    const safe=integer(g.safeTicks,1,period-1,'safe');integer(g.warningTicks,1,safe,'warning');integer(g.phaseOffsetTicks,0,period-1,'phaseOffset');
    if(typeof g.initiallyEnabled!=='boolean')fail('laser enabled must be boolean');
    const cells=g.cells.map(cell);if(!cells.length)fail('empty laser group');
    for(const i of cells){if(tile(i)!=='L'||c.laserAt[i]>=0)fail(`invalid/overlapping laser group ${g.id}`);c.laserAt[i]=index;}
    add(g.id,{type:'laser',cells,keyMask:0,group:index});
  });
  for(const p of def.noTombCells??[])c.noTomb[cell(p)]=1;
  c.signals=def.signals??[];
  if(new Set(c.signals).size!==c.signals.length||c.signals.some(id=>typeof id!=='string'||!id.trim()))fail('duplicate/empty signal');
  const signal=(id:string)=>{const n=c.signals.indexOf(id);if(n<0)fail(`missing signal ${id}`);return n;};
  const target=(id:string,types:string[])=>{const i=ids.get(id);if(i===undefined)fail(`missing target ${id}`);if(!types.includes(c.bindings[i!].type))fail(`wrong target type ${id}`);return i!;};
  const triggerIds=new Set<string>();
  for(const [index,tr] of (def.triggers??[]).entries()){
    if(!tr.id||triggerIds.has(tr.id))fail(`duplicate/empty trigger ${tr.id}`);triggerIds.add(tr.id);
    integer(tr.priority,-32768,32767,'priority');integer(tr.maxFires,0,65535,'maxFires');integer(tr.cooldownTicks,0,3600,'cooldown');
    const condition=tr.condition;let source=-1;
    if(condition.event==='enterZone'){
      const z=condition.region;cell([z.c0,z.r0]);cell([z.c1,z.r1]);if(z.c0>z.c1||z.r0>z.r1)fail('inverted trigger bounds');
    }else if(condition.event==='collectKey')source=target(condition.key,['key']);
    else if(condition.event==='signal')source=signal(condition.signal);
    else fail('unsupported condition');
    const compiled:Trigger={event:condition.event,source,region:condition.event==='enterZone'?condition.region:undefined,priority:tr.priority,max:tr.maxFires,cooldown:tr.cooldownTicks,actions:[]};
    if(!tr.actions.length)fail(`empty trigger ${tr.id}`);
    for(const [decl,a] of tr.actions.entries()){
      integer(a.delayTicks,1,STAGE_LIMITS.delay,'delay');let dest=-1,value=0;
      switch(a.cmd){
        case 'reveal':dest=target(a.target,['hiddenSpike','hiddenBlock']);break;
        case 'startCrumble':dest=target(a.target,['crumble']);break;
        case 'tripFloor':dest=target(a.target,['tripwire']);break;
        case 'armFlyingSpike':dest=target(a.target,['flyingSpike']);break;
        case 'setBeltDirection':dest=target(a.target,['belt']);if(a.direction!==-1&&a.direction!==1)fail('invalid belt direction');value=a.direction;break;
        case 'setLaserEnabled':dest=target(a.target,['laser']);if(typeof a.enabled!=='boolean')fail('invalid laser state');value=+a.enabled;break;
        case 'emitSignal':dest=signal(a.signal);break;
        case 'showCue':fail('showCue deferred: use world-space warning art');break;
        default:fail(`unsupported action ${(a as DelayedAction).cmd}`);
      }
      compiled.actions.push(c.actions.length);c.actions.push({op:OP[a.cmd],target:dest,value,delay:a.delayTicks,trigger:index,decl});
    }
    c.triggers.push(compiled);
  }
  if(c.actions.length>STAGE_LIMITS.actions)fail('action capacity exceeded');
  const visit=(n:number,path:Set<number>,depth:number)=>{
    if(path.has(n))fail('signal cycle');if(depth>STAGE_LIMITS.depth)fail('signal depth exceeded');
    const next=new Set(path).add(n);
    for(const t of c.triggers.filter(t=>t.event==='signal'&&t.source===n))for(const ai of t.actions){const a=c.actions[ai];if(a.op===OP.emitSignal)visit(a.target,next,depth+1);}
  };
  c.signals.forEach((_,i)=>visit(i,new Set(),1));
  if(def.previewAnnotations?.some(a=>!['hazard','condition','direction'].includes(a.kind)||!ids.has(a.target)||a.labelKey!==undefined))fail('invalid preview annotation or unsupported label');
  return c;
}

export class StageRuntime {
  inside:Uint8Array;fires:Uint16Array;cooldown:Int32Array;
  enabled:Uint8Array;anchor:Int32Array;belts:Int8Array;trip:Int32Array;
  signals:Int8Array;nextSignals:Int8Array;
  active:Uint8Array;due:Int32Array;action:Uint16Array;depth:Uint8Array;sequence:Uint32Array;nextSequence=0;
  constructor(public readonly compiled:CompiledStage){
    const c=compiled,n=c.triggers.length,cap=n?STAGE_LIMITS.pending:0;
    this.inside=new Uint8Array(n);this.fires=new Uint16Array(n);this.cooldown=new Int32Array(n);
    this.enabled=new Uint8Array(c.lasers.length);this.anchor=new Int32Array(c.lasers.length);
    this.belts=new Int8Array(c.bindings.length);this.trip=new Int32Array(c.bindings.length).fill(-1);
    this.signals=new Int8Array(c.signals.length).fill(-1);this.nextSignals=this.signals.slice();
    this.active=new Uint8Array(cap);this.due=new Int32Array(cap);this.action=new Uint16Array(cap);this.depth=new Uint8Array(cap);this.sequence=new Uint32Array(cap);
    this.reset();
  }
  reset(){this.inside.fill(0);this.fires.fill(0);this.cooldown.fill(0);this.belts.fill(0);this.trip.fill(-1);this.active.fill(0);this.due.fill(0);this.action.fill(0);this.depth.fill(0);this.sequence.fill(0);this.nextSequence=0;this.signals.fill(-1);this.nextSignals.fill(-1);this.anchor.fill(0);this.compiled.lasers.forEach((g,i)=>this.enabled[i]=+g.initiallyEnabled);}
  clone(){const r=Object.create(StageRuntime.prototype) as StageRuntime;Object.assign(r,this);for(const key of ['inside','fires','cooldown','enabled','anchor','belts','trip','signals','nextSignals','active','due','action','depth','sequence'] as const)(r[key] as unknown)=this[key].slice();return r;}
  phase(group:number,t:number){const g=this.compiled.lasers[group];return ((t-this.anchor[group]+g.phaseOffsetTicks)%g.periodTicks+g.periodTicks)%g.periodTicks;}
  key(t:number){if(!this.compiled.triggers.length&&!this.enabled.length)return '';return JSON.stringify([Array.from(this.inside),Array.from(this.fires),Array.from(this.cooldown,v=>Math.max(0,v-t)),Array.from(this.enabled),this.compiled.lasers.map((_,i)=>this.phase(i,t)),Array.from(this.belts),Array.from(this.trip,v=>v<0?-1:Math.min(300,t-v)),Array.from(this.nextSignals),Array.from(this.active).flatMap((on,i)=>on?[[this.due[i]-t,this.action[i],this.depth[i],this.sequence[i]]]:[])]);}
  step(w:World,previousKeys:number){
    const c=this.compiled;if(!c.triggers.length)return;
    this.signals.set(this.nextSignals);this.nextSignals.fill(-1);
    for(const [index,tr] of c.triggers.entries()){
      let fire=false,depth=0;
      if(tr.event==='enterZone'){
        const z=tr.region!,x=(w.x+13)/40,y=(w.y+17)/40;
        const inside=x>=z.c0&&x<z.c1+1&&y>=z.r0&&y<z.r1+1;
        fire=inside&&!this.inside[index];this.inside[index]=+inside;
      }else if(tr.event==='collectKey'){const mask=c.bindings[tr.source].keyMask;fire=!!(w.keyMask&mask)&&!(previousKeys&mask);}
      else {depth=this.signals[tr.source];fire=depth>=0;}
      if(!fire||w.t<this.cooldown[index]||(tr.max>0&&this.fires[index]>=tr.max))continue;
      const free=this.active.reduce((n,v)=>n+ +!v,0);
      if(depth>STAGE_LIMITS.depth||free<tr.actions.length)throw Error('Stage scheduler capacity/depth exceeded');
      if(tr.max)this.fires[index]++;this.cooldown[index]=w.t+tr.cooldown;
      for(const ai of tr.actions){const slot=this.active.indexOf(0);this.active[slot]=1;this.due[slot]=w.t+c.actions[ai].delay;this.action[slot]=ai;this.depth[slot]=depth;this.sequence[slot]=this.nextSequence++;}
    }
    let executed=0;
    for(;;){
      let slot=-1;
      const order=(a:number,b:number)=>{const aa=c.actions[this.action[a]],bb=c.actions[this.action[b]];return this.due[a]-this.due[b]||c.triggers[aa.trigger].priority-c.triggers[bb.trigger].priority||aa.trigger-bb.trigger||aa.decl-bb.decl||this.sequence[a]-this.sequence[b];};
      for(let i=0;i<this.active.length;i++)if(this.active[i]&&this.due[i]<=w.t&&(slot<0||order(i,slot)<0))slot=i;
      if(slot<0)break;if(++executed>STAGE_LIMITS.perTick)throw Error('Stage scheduler per-tick budget exceeded');
      const a=c.actions[this.action[slot]],binding=c.bindings[a.target],depth=this.depth[slot];this.active[slot]=0;
      if(a.op===OP.emitSignal){this.nextSignals[a.target]=Math.max(this.nextSignals[a.target],depth+1);continue;}
      if(a.op===OP.setLaserEnabled){const g=binding.group;if(!this.enabled[g]&&a.value)this.anchor[g]=w.t+c.lasers[g].phaseOffsetTicks;this.enabled[g]=a.value;continue;}
      if(a.op===OP.setBeltDirection){this.belts[a.target]=a.value;continue;}
      for(const cell of binding.cells){
        if(a.op===OP.startCrumble&&w.crumble[cell]===-1){w.crumble[cell]=0;w.stageEvent(5,cell);}
        if(a.op===OP.tripFloor&&this.trip[a.target]<0){this.trip[a.target]=w.t;w.stageEvent(17,0);}
        if(a.op===OP.reveal&&binding.type==='hiddenBlock'&&!w.revealed[cell]){w.revealed[cell]=1;w.stageEvent(9,cell);}
        if(a.op===OP.reveal&&binding.type==='hiddenSpike'){const k=w.lv.hspikes.findIndex(s=>s.row*32+s.col===cell);if(w.hspike[k]<0){w.hspike[k]=0;w.stageEvent(7,k);}}
        if(a.op===OP.armFlyingSpike){const k=w.lv.zspikes.findIndex(s=>s.row*32+s.col===cell);if(w.zt[k]<0){w.zt[k]=0;w.stageEvent(18,k);}}
      }
    }
  }
}

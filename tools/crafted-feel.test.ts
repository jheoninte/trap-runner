import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stepVisualSpring} from '../src/visual-spring';
import {BounceSparks} from '../src/bounce-sparks';
import {World,Level} from '../src/sim';
import {LEVELS} from '../src/levels';
import {traceWorld} from '../src/stages/trace';

test('underdamped motion overshoots, settles, and is independent of render subdivisions',()=>{
  const a={value:.65,velocity:0},b={...a};let overshoot=false;
  for(let i=0;i<120;i++){stepVisualSpring(a,1,1/60);if(a.value>1.01)overshoot=true;}
  for(let i=0;i<240;i++)stepVisualSpring(b,1,1/120);
  assert(overshoot);assert.equal(a.value,1);assert.equal(b.value,1);assert.equal(a.velocity,0);
  for(const dt of [0,1/240,1/30,.1,1,30]){
    const s={value:.4,velocity:8};stepVisualSpring(s,1,dt);assert(Number.isFinite(s.value)&&Number.isFinite(s.velocity));
    assert(s.value>=.35&&s.value<1.7);
  }
  const x={value:1.4,velocity:-3},y={...x};stepVisualSpring(x,1,.1);for(let i=0;i<10;i++)stepVisualSpring(y,1,.01);
  assert(Math.abs(x.value-y.value)<1e-10&&Math.abs(x.velocity-y.velocity)<1e-10);
});

test('cosmetic sparks bounce off floor, wall and ceiling without entering a solid cell',()=>{
  const solids=[(c:number,r:number)=>r>=5,(c:number,r:number)=>c>=5,(c:number,r:number)=>r<2];
  for(const [index,solid]of solids.entries()){
    const pool=new BounceSparks(),p=pool.particles[0];
    Object.assign(p,{x:index===1?195:150,y:index===2?82:195,vx:index===1?300:30,vy:index===2?-300:300,life:1,ttl:1,gdir:index===2?-1:1});
    pool.update(1/30,solid);assert(p.bounces>0);assert(!solid(Math.floor(p.x/40),Math.floor(p.y/40)));
    if(index===1)assert(p.vx<0);else assert(p.vy*(index===2?-1:1)<0);
  }
});

test('spark caps, long-frame expiry, reuse and real terrain queries leave World untouched',()=>{
  const w=new World(new Level(LEVELS[0].def)),pool=new BounceSparks(),before=traceWorld(w);
  const solid=(c:number,r:number)=>w.solid(c,r);
  for(let cycle=0;cycle<100;cycle++){
    for(let i=0;i<10;i++)pool.emit(150,595,0xffffff,12,'impact');
    assert.equal(pool.particles.filter(p=>p.life>0).length,32);
    for(let i=0;i<5;i++)pool.update(1/60,solid);
    pool.reset();assert(pool.particles.every(p=>p.life===0));
  }
  pool.emit(150,595,0xffffff,12,'impact');pool.update(10,solid);assert(pool.particles.every(p=>p.life<=0));
  assert.equal(traceWorld(w),before);
  w.tomb[10*32+10]=1;const query=traceWorld(w);assert(solid(10,10));
  const p=pool.particles[0];Object.assign(p,{x:395,y:420,vx:300,vy:0,life:1,ttl:1,gdir:1,bounces:0});
  pool.update(1/30,solid);assert(p.vx<0&&p.bounces>0);assert.equal(traceWorld(w),query);
});

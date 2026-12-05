import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SFX_KIT,SFX_TUNING} from '../src/sfx-kit';

test('all event programs stay short, finite and inside the voice/step budget',()=>{
  for(const [name,p]of Object.entries(SFX_KIT)){
    assert(p.voices.length>0&&p.voices.length<=SFX_TUNING.maxSteps,name);
    assert(p.voices.length<=SFX_TUNING.maxVoices,name);
    assert(Math.max(...p.voices.map(v=>v.delay+v.duration))<=(p.role==='se'?SFX_TUNING.maxSeSeconds:SFX_TUNING.maxJingleSeconds),name);
    assert(p.duck>0&&p.duck<=1&&p.cooldown>0,name);
    for(const v of p.voices){
      assert(v.duration>SFX_TUNING.attack&&v.delay>=0&&v.gain>0&&v.gain<=.5,name);
      assert(v.hz>20&&v.endHz>20&&v.hz<20000&&v.endHz<20000,name);
    }
  }
});

test('tonal rewards/UI keep C-major anchor notes; action sweeps/noise are declared exceptions',()=>{
  const scale=new Set([0,2,4,5,7,9,11]);
  for(const [name,p]of Object.entries(SFX_KIT)){
    assert(['tonal','gesture','noise'].includes(p.pitch),name);
    if(p.pitch!=='tonal')continue;
    for(const v of p.voices){
      assert.equal(v.kind,'tone',name);assert.equal(v.hz,v.endHz,name);
      const midi=69+12*Math.log2(v.hz/440);
      assert(Math.abs(midi-Math.round(midi))<.002,name);
      assert(scale.has((Math.round(midi)%12+12)%12),name);
    }
  }
  // This asserts our kit's fixed reference, not the unknown keys of the supplied MP3 tracks.
});

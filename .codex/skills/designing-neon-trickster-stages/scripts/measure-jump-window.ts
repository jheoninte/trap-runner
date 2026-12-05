/** Conditional single-jump timing robustness of a current winning witness. Read-only. */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { LEVELS, UPCOMING_LEVELS } from '../../../../src/levels';
import { Level, World, FPS, type Input } from '../../../../src/sim';
import { replayInput, type ReplayAction } from '../../../../src/stages/replay-input';

const id = Number(process.argv[2]), radius = Number(process.argv[3] ?? 20);
if (!Number.isInteger(id) || !Number.isInteger(radius) || radius < 1 || radius > 120)
  throw Error('Usage: npx tsx <script> <level-id> [radius-ticks:1..120]');
const meta = [...LEVELS, ...UPCOMING_LEVELS].find(m => m.id === id);
if (!meta) throw Error(`Unknown level ${id}`);
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const root = new URL('../../../../', import.meta.url);
const tapes = JSON.parse(readFileSync(new URL('tools/level-solutions.json', root), 'utf8')) as Record<string, ReplayAction[]>;
const actions = tapes[id];
if (!actions?.length) throw Error(`Missing witness ${id}`);
const tape: Input[] = [];
let held = false;
for (const action of actions) for (let tick = 0; tick < 5; tick++) {
  const input = replayInput(action, tick, held); held = input.jumpHeld; tape.push(input);
}
const lv = new Level(meta.def);
function run(inputs: Input[]) {
  const w = new World(lv); w.emit = false;
  for (const input of inputs) { w.step(input); if (w.dead || w.won) break; }
  return { won: w.won && !w.dead, ticks: w.t, cause: w.dead ? w.deathCause : w.won ? 'win' : 'tape-end' };
}
const baseline = run(tape);
if (!baseline.won) throw Error(`Current witness failed: ${JSON.stringify(baseline)}`);
const pulses: { start: number; end: number }[] = [];
for (let start = 0; start < Math.min(baseline.ticks, tape.length); start++) {
  if (!tape[start].jumpHeld || start > 0 && tape[start - 1].jumpHeld) continue;
  let end = start + 1;
  while (end < tape.length && tape[end].jumpHeld) end++;
  pulses.push({ start, end }); start = end - 1;
}
const windows = pulses.map((pulse, index) => {
  const samples = Array.from({ length: radius * 2 + 1 }, (_, k) => {
    const offset = k - radius, start = pulse.start + offset, end = pulse.end + offset;
    if (start < 0 || end > tape.length || pulses.some((p, i) => i !== index && start <= p.end && end >= p.start))
      return { offset, status: 'invalid' as const, cause: 'tape-boundary-or-other-press' };
    const moved = tape.map((input, tick) => ({ ...input,
      jumpHeld: (tick >= pulse.start && tick < pulse.end ? false : input.jumpHeld) || tick >= start && tick < end,
      jumpDown: false,
    }));
    for (let tick = 0; tick < moved.length; tick++)
      moved[tick].jumpDown = moved[tick].jumpHeld && (tick === 0 || !moved[tick - 1].jumpHeld);
    const result = run(moved);
    return { offset, status: result.won ? 'win' as const : 'fail' as const, ...result };
  });
  if (samples[radius].status !== 'win') throw Error(`Zero-offset replay diverged for pulse ${index}`);
  let advanceTicks = 0, delayTicks = 0;
  while (advanceTicks < radius && samples[radius - advanceTicks - 1].status === 'win') advanceTicks++;
  while (delayTicks < radius && samples[radius + delayTicks + 1].status === 'win') delayTicks++;
  return { index, pressTick: pulse.start, heldTicks: pulse.end - pulse.start,
    advanceTicks, delayTicks, contiguousStartCount: advanceTicks + delayTicks + 1,
    radiusCensored: { early: advanceTicks === radius, late: delayTicks === radius }, samples };
});
console.log(JSON.stringify({ id, fps: FPS, radius,
  profile: 'One jump pulse shifted at a time; duration, directions and all other inputs fixed; fresh world; full-tape win oracle; no tombstones. Not human difficulty or a local crossing margin.',
  definitionHash: hash(JSON.stringify(meta.def)), witnessHash: hash(JSON.stringify(actions)),
  sourceHashes: Object.fromEntries(['src/sim.ts', 'src/stages/runtime.ts', 'src/stages/replay-input.ts',
    '.codex/skills/designing-neon-trickster-stages/scripts/measure-jump-window.ts'].map(path => [path, hash(readFileSync(new URL(path, root), 'utf8'))])),
  baseline, tapeTicks: tape.length,
  minimumConditionalStartCount: windows.length ? Math.min(...windows.map(w => w.contiguousStartCount)) : null,
  windows,
}, null, 2));

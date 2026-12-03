// Every cached witness is replayed from a fresh world using the current physics.
// A stale/edited witness cannot turn an impossible map into a pass.
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/levels';
import { solveLevel, replaySolution, type Act } from './solver';

const file = new URL('./level-solutions.json', import.meta.url);
let witnesses: Record<string, Act[]> = {};
try { witnesses = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first search */ }
const numeric = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const write = process.argv.includes('--write');
let failures = 0;
for (const meta of LEVELS) {
  if (numeric.length && (meta.id < numeric[0] || meta.id > (numeric[1] ?? numeric[0]))) continue;
  const cached = witnesses[meta.id];
  if (cached && replaySolution(meta.def, cached).won) {
    console.log(`level ${meta.id} (${meta.name.en}): SOLVED [replayed ${cached.length * 5} input frames]`);
    continue;
  }
  const result = solveLevel(meta, 500_000);
  console.log(`level ${meta.id} (${meta.name.en}): ${result.ok ? `SOLVED in ${(result.frames / 60).toFixed(1)}s` : 'NOT SOLVED'} [${result.expanded} nodes, ${result.seconds.toFixed(1)}s]`);
  if (result.ok && replaySolution(meta.def, result.actions).won) {
    witnesses[meta.id] = result.actions;
    if (write) writeFileSync(file, JSON.stringify(witnesses) + '\n');
  } else failures++;
}
process.exitCode = failures ? 1 : 0;

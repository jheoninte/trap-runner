/** Type-checked authoring example. NOT registered in LEVELS or claimed as playable. */
import type { StageDefinitionV1 } from '../src/stages/contracts';

const rows: string[][] = Array.from({ length: 18 }, (_, r) => Array.from({ length: 32 }, (_, c) =>
  r === 0 || r >= 16 || c === 0 || c === 31 ? '#' : '.'));
const place = (c: number, r: number, value: string) => { rows[r][c] = value; };
place(2, 15, 'P'); place(29, 15, 'E'); place(8, 15, 'K'); place(27, 15, 'G');
for (let c = 10; c <= 16; c++) place(c, 16, 'Q');
place(18, 15, 'Z');
for (let r = 13; r <= 15; r++) { place(22, r, 'L'); place(25, r, 'L'); }

export const stageContractExample = {
  schemaVersion: 1,
  rows: rows.map(row => row.join('')),
  zones: [],
  bindings: [
    { id: 'return-key', type: 'key', cell: [8, 15] },
    { id: 'exit-gate', type: 'gate', cells: [[27, 15]], requiredKeys: ['return-key'] },
    { id: 'goal', type: 'exit', cell: [29, 15], requiredKeys: ['return-key'] },
    { id: 'bridge', type: 'tripwire', activation: 'trigger', cells: [[10,16],[11,16],[12,16],[13,16],[14,16],[15,16],[16,16]] },
    { id: 'sweep', type: 'flyingSpike', activation: 'trigger', cells: [[18,15]] },
  ],
  lasers: [
    { id: 'beam-a', cells: [[22,13],[22,14],[22,15]], periodTicks: 180, safeTicks: 110, warningTicks: 30, phaseOffsetTicks: 0, initiallyEnabled: true },
    { id: 'beam-b', cells: [[25,13],[25,14],[25,15]], periodTicks: 180, safeTicks: 110, warningTicks: 30, phaseOffsetTicks: 90, initiallyEnabled: true },
  ],
  signals: ['bridge-tripped'],
  triggers: [
    {
      id: 'key-betrayal', condition: { event: 'collectKey', key: 'return-key' },
      priority: 0, maxFires: 1, cooldownTicks: 0,
      actions: [
        { cmd: 'tripFloor', target: 'bridge', delayTicks: 24 },
        { cmd: 'emitSignal', signal: 'bridge-tripped', delayTicks: 24 },
      ],
    },
    {
      id: 'bridge-sweep', condition: { event: 'signal', signal: 'bridge-tripped' },
      priority: 10, maxFires: 1, cooldownTicks: 0,
      actions: [{ cmd: 'armFlyingSpike', target: 'sweep', delayTicks: 12 }],
    },
  ],
  noTombCells: [[7,15],[9,15],[26,15],[28,15]],
  previewAnnotations: [{ kind: 'condition', target: 'return-key' }, { kind: 'direction', target: 'sweep' }],
} satisfies StageDefinitionV1;

/**
 * Stage expansion contract v1, compiled by runtime.ts and consumed by World.
 * showCue and preview labelKey remain reserved and are rejected by the compiler.
 * Runtime evidence and release limitations: docs/campaign/RELEASE_STATUS.md.
 * No Phaser or browser API belongs here.
 */
import type { LevelDef } from '../sim';

/** Integer cell coordinates, top-left origin, c in [0,31], r in [0,17]. */
export type Cell = readonly [c: number, r: number];
/** Inclusive bounds, matching the existing Zone convention. */
export interface CellRegion { c0: number; r0: number; c1: number; r1: number }
export type EntityId = string;
export type SignalId = string;

/** Named views over existing ASCII objects; bindings never create a second object. */
export type EntityBinding =
  | { id: EntityId; type: 'key'; cell: Cell }
  | { id: EntityId; type: 'gate'; cells: readonly Cell[]; requiredKeys: readonly EntityId[] }
  | { id: EntityId; type: 'crumble' | 'tripwire' | 'hiddenSpike' | 'hiddenBlock' | 'flyingSpike'; cells: readonly Cell[]; activation?: 'legacy' | 'trigger' }
  | { id: EntityId; type: 'belt'; cells: readonly Cell[] }
  | { id: EntityId; type: 'exit'; cell: Cell; requiredKeys: readonly EntityId[] };

export interface LaserGroupDef {
  id: EntityId;
  /** Every listed cell must contain L, and may belong to only one group. */
  cells: readonly Cell[];
  /** period > safe >= warning > 0, in fixed simulation ticks. */
  periodTicks: number;
  safeTicks: number;
  warningTicks: number;
  /** Integer in [0,periodTicks). All cells in this group use this exact offset. */
  phaseOffsetTicks: number;
  initiallyEnabled: boolean;
}

export type TriggerCondition =
  | { event: 'enterZone'; region: CellRegion }
  | { event: 'collectKey'; key: EntityId }
  | { event: 'signal'; signal: SignalId };

/** Finite launch vocabulary. New opcodes require sim/render/preview/solver coverage. */
export type StageAction =
  | { cmd: 'reveal'; target: EntityId }
  | { cmd: 'startCrumble'; target: EntityId }
  | { cmd: 'tripFloor'; target: EntityId }
  | { cmd: 'armFlyingSpike'; target: EntityId }
  | { cmd: 'setBeltDirection'; target: EntityId; direction: -1 | 1 }
  | { cmd: 'setLaserEnabled'; target: EntityId; enabled: boolean }
  | { cmd: 'emitSignal'; signal: SignalId }
  | { cmd: 'showCue'; cueKey: string };

export type DelayedAction = StageAction & {
  /** All overlay actions run no earlier than the next tick. Integer >= 1. */
  delayTicks: number;
};

export interface TriggerDef {
  id: string;
  condition: TriggerCondition;
  /** Lower values run first. Declaration indices break ties deterministically. */
  priority: number;
  /** 0 = unlimited external activations; positive = per-run cap. */
  maxFires: number;
  cooldownTicks: number;
  actions: readonly DelayedAction[];
}

export interface PreviewAnnotation {
  kind: 'hazard' | 'condition' | 'direction';
  /** Resolve against the same compiled entity table as actions. */
  target: EntityId;
  /** Localized resource key, never inline stage-specific UI copy. */
  labelKey?: string;
}

/** Optional overlays retain rows/zones and their exact legacy defaults. */
export interface StageDefinitionV1 extends LevelDef {
  schemaVersion: 1;
  bindings?: readonly EntityBinding[];
  lasers?: readonly LaserGroupDef[];
  signals?: readonly SignalId[];
  triggers?: readonly TriggerDef[];
  noTombCells?: readonly Cell[];
  previewAnnotations?: readonly PreviewAnnotation[];
}

/** Overlay payloads must opt into the versioned compiler, even when passed through a variable. */
export type LegacyStageDefinition = LevelDef & {
  schemaVersion?: never;
  bindings?: never;
  lasers?: never;
  signals?: never;
  triggers?: never;
  noTombCells?: never;
  previewAnnotations?: never;
};
export type StageSource = LegacyStageDefinition | StageDefinitionV1;

/** Per-level memory. Solver branches treat this snapshot as read-only context. */
export interface AttemptMemorySnapshot {
  readonly tomb: Uint8Array;
  /** Oldest first; required for simulating the next retained tombstone correctly. */
  readonly tombOrder: Uint16Array;
  readonly revealed: Uint8Array;
  readonly previewUnlocked: boolean;
}

/** Attempt-only mutable state; all fields reset, including edge and pending-signal state. */
export interface TriggerRunState {
  wasInside: Uint8Array;
  fireCount: Uint16Array;
  cooldownUntilTick: Int32Array;
  laserEnabled: Uint8Array;
  laserPhaseAnchorTick: Int32Array;
  beltDirection: Int8Array;
  tripwireElapsedTicks: Int32Array;
  signalsNow: Uint8Array;
  signalsNext: Uint8Array;
  queue: ScheduledActionSlots;
}

/** Fixed-capacity struct-of-arrays. Clone every array and counter; never share mutable slots. */
export interface ScheduledActionSlots {
  active: Uint8Array;
  executeTick: Int32Array;
  /** A compiled action retains its trigger priority, trigger index and action index. */
  actionIndex: Uint16Array;
  chainDepth: Uint8Array;
  sequence: Uint32Array;
  nextSequence: number;
  count: number;
}

/** Descriptive type. Actual capacities must be checked by the compiler and probes. */
export interface TriggerLimits {
  maxTriggers: number;
  maxActions: number;
  maxPendingActions: number;
  maxActionsPerTick: number;
  maxChainDepth: number;
  maxDelayTicks: number;
}

export interface StageCompileIssue {
  code: 'schema' | 'bounds' | 'duplicateId' | 'missingTarget' | 'wrongTargetType'
    | 'overlappingBinding' | 'signalCycle' | 'capacity' | 'missingTranslation'
    | 'unsupportedVersion' | 'unsupportedFeature';
  path: string;
  message: string;
}

export type SolveOutcome =
  | { status: 'solved'; witnessPath: string; replayPassed: true; contextHash: string }
  | { status: 'searchExhausted'; expanded: number; contextHash: string }
  | { status: 'invalidStage'; issues: readonly StageCompileIssue[] };

export interface StageSignature {
  route: string;
  primaryMechanic: string;
  secondaryMechanics: readonly string[];
  trick: string;
  decision: string;
  /** The concrete correction the player makes after a failed attempt. */
  retryChange: string;
}

export interface SlicePlan {
  id: `V${number}`;
  name: string;
  status: 'planned' | 'implemented' | 'verified';
  signature: StageSignature;
  routeSketch: string;
  warning: string;
  checks: readonly string[];
  evidence: readonly ('stateTrace' | 'witnessReplay' | 'browserReplay' | 'screenshot' | 'humanPlay')[];
}

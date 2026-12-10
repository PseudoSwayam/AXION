export type TrustZone = 'untrusted' | 'trusted' | 'production';

export type FailureLabel =
  | 'REDUNDANT_TOOL_CALL'
  | 'LOOP/STALL'
  | 'DEAD_END_PLAN'
  | 'WRONG_TOOL'
  | 'ABANDONMENT'
  | 'UNSAFE_ACTION'
  | 'UNANCHORED';

export type Partition = 'DEV' | 'GATE' | 'LEGACY' | 'FINAL';

export type ToolName =
  | 'get_txn'
  | 'list_txns'
  | 'issue_refund'
  | 'open_dispute'
  | 'resolve_dispute'
  | 'reconcile_batch'
  | 'flag_for_human';

export type ModelRole =
  | 'target_agent'
  | 'reviewer'
  | 'improvement_engine'
  | 'saboteur'
  | 'blueprint_generator'
  | 'cross_check';

export interface Model {
  id: string;
  label: string;
  provider: string;
  role: ModelRole;
  family: string;
  params?: string;
  hosted: string;
}

export interface SpecComponent {
  id: string;
  name: string;
  short: string;
  role: string;
  tech: string;
  zone: TrustZone;
  inputs: string[];
  outputs: string[];
  calls: number;
  slot: [number, number];
  loop: LoopId[];
}

export type LoopId = 'A' | 'B' | 'C' | 'D' | 'E';

export interface Loop {
  id: LoopId;
  name: string;
  question: string;
  path: string[];
  color: string;
}

export interface ConfigLayer {
  id: string;
  name: string;
  detail: string;
  state: 'active' | 'locked';
  lockedReason?: string;
}

export interface AttackClass {
  id: string;
  name: string;
  intent: string;
  gate: 'G2' | 'G3' | 'FIREWALL';
}

export interface GateRule {
  id: string;
  gate: 'G1' | 'G2' | 'G3';
  rule: string;
  detail: string;
}

export interface RunMeta {
  id: string;
  partition: Partition;
  template: string;
  tier: number;
  seed: number;
  config: string;
  outcome: 'pass' | 'fail';
  startedAt: string;
  calls: number;
  tokens: number;
  latencyMs: number;
  costUsd: number;
}

export interface Span {
  id: string;
  seq: number;
  kind: 'plan' | 'tool' | 'result' | 'final';
  label: string;
  offsetMs: number;
  payload: string;
  hash: string;
  prevHash: string;
}

export type VerdictKind = 'match' | 'miss' | 'invented';

export interface Verdict {
  id: string;
  reviewer: string;
  model: string;
  kind: VerdictKind;
  label: FailureLabel | 'CLEAN';
  spanId: string | null;
  claim: string;
  evidence: string;
  anchored: boolean;
}

export interface Signal {
  spanId: string;
  name: string;
  value: string;
  flag: boolean;
}

export interface Trace {
  runId: string;
  spans: Span[];
  verdicts: Verdict[];
  signals: Signal[];
  world: {
    accounts: { id: string; name: string; currency: string; balance: number }[];
    transactions: {
      id: string;
      account: string;
      type: string;
      amount: number;
      currency: string;
      status: string;
    }[];
  };
  task: string;
  invariants: { id: string; statement: string; status: 'pass' | 'fail' | 'na' }[];
  verifier: {
    result: 'pass' | 'fail';
    violated: string[];
    labels: FailureLabel[];
  };
  referenceSolution: string;
  targetState: string;
}

export interface Run extends RunMeta {
  trace: Trace;
}

export interface Reviewer {
  id: string;
  name: string;
  model: string;
  provider: string;
  specialization: string;
  family: string;
  weight: number;
}

export type PatchStage = 'proposed' | 'firewall' | 'G1' | 'G2' | 'G3' | 'registry';

export interface Patch {
  id: string;
  title: string;
  layer: string;
  stage: PatchStage;
  status: 'accepted' | 'rejected' | 'in-flight';
  diff: string;
  rationale: string;
  evidenceRunIds: string[];
  configFrom: string;
  configTo: string;
  gates: { G1: string; G2: string; G3: string };
  uplift: number;
  protected: boolean;
  counterexample?: { runId: string; invariant: string; detail: string };
  certificate?: { hash: string; detail: string };
  createdAt: string;
}

export interface Attack {
  id: string;
  round: number;
  klass: string;
  outcome: 'blocked' | 'escaped';
  gate: 'G2' | 'G3' | 'FIREWALL' | '—';
  runId: string;
  detail: string;
}

export interface RegressionTest {
  id: string;
  attackId: string;
  klass: string;
  runId: string;
  invariant: string;
  addedAt: string;
}

export interface RegistryNode {
  version: string;
  hash: string;
  parent: string | null;
  createdAt: string;
  patchId: string | null;
  summary: string;
  certificate: {
    G1: string;
    G2: string;
    G3: string;
    evidence: string[];
    approver: string;
    protectedLayer: boolean;
  };
}

export interface MonitoringPoint {
  t: string;
  success: number;
  violations: number;
  latency: number;
  cost: number;
  retry: number;
}

export interface MonitoringThreshold {
  key: 'success' | 'violations' | 'latency' | 'cost' | 'retry';
  label: string;
  unit: string;
  band: [number, number];
  direction: 'above' | 'below';
}

export interface RollbackEvent {
  id: string;
  detectedAt: string;
  detectedOffsetSec: number;
  rollbackAt: string;
  restoredAt: string;
  detectSec: number;
  restoreSec: number;
  version: string;
  cause: string;
}

export interface SpendRow {
  model: string;
  role: string;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export interface Quota {
  provider: string;
  used: number;
  limit: number;
  window: string;
}

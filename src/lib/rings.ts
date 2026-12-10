/** Protection rings. Ring 3 is user space, ring 0 is the verifier core. */
export type Ring = 'R3' | 'R2' | 'R1' | 'R0' | 'HW';

const RING_BY_COMPONENT: Record<string, Ring> = {
  reviewers: 'R3',
  saboteur: 'R3',
  feedback: 'R3',
  firewall: 'R2',
  improvement: 'R1',
  calibrator: 'R1',
  extractor: 'R1',
  recorder: 'R1',
  harness: 'R1',
  gates: 'R0',
  registry: 'R0',
  sandbox: 'R0',
  synthesizer: 'R0',
  agent: 'HW',
  monitoring: 'HW',
};

export const RING_LABEL: Record<Ring, string> = {
  R3: 'user space',
  R2: 'syscall boundary',
  R1: 'kernel services',
  R0: 'verifier core',
  HW: 'hardware · production',
};

export function ringOf(componentId: string): Ring {
  return RING_BY_COMPONENT[componentId] ?? 'R1';
}

export function ringTag(componentId: string): string {
  return `${ringOf(componentId)} · ${componentId}`;
}

export const RING_ORDER: Ring[] = ['R3', 'R2', 'R1', 'R0', 'HW'];

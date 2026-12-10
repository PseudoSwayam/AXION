import { useMemo } from 'react';
import { wilson, type ResultsShape } from './results';
import { useDataset, useDatasetVersion, getDataset } from './store';
import type {
  Attack,
  MonitoringPoint,
  Patch,
  RegressionTest,
  RegistryNode,
  Reviewer,
  RollbackEvent,
  Run,
  SpendRow,
  MonitoringThreshold,
} from './types';
import { BLUEPRINT_STATS, COMPONENTS, LOOPS, SCALE, SPEC_META } from './specIndex';

export interface Manifest {
  commit: string;
  freeze: string;
  calls: number;
  tokens: number;
  models: number;
  callLogHash: string;
  chainHead: string;
  frozenAt: string;
}

/** Results dataset. `useResultsState` also reports the source. */
export function useResults(): ResultsShape {
  useDatasetVersion();
  return getDataset<ResultsShape>('results');
}

export function useResultsState() {
  return useDataset<ResultsShape>('results');
}

export function useManifest(): Manifest {
  useDatasetVersion();
  return getDataset<Manifest>('manifest');
}

export function useReviewers() {
  const version = useDatasetVersion();
  return useMemo(() => {
    void version;
    const results = getDataset<ResultsShape>('results');
    const reviewers = getDataset<Reviewer[]>('reviewers');
    return reviewers.map((reviewer) => {
      const cells = results.reviewers.heatmap.filter((c) => c.reviewerId === reviewer.id);
      const weight = results.reviewers.weights.find((w) => w.reviewerId === reviewer.id)?.weight ?? 0;
      const invented = results.reviewers.invented.find((i) => i.reviewerId === reviewer.id);
      const selfPref = results.reviewers.selfPreference.find((s) => s.reviewerId === reviewer.id);
      const consistency = results.reviewers.consistency.find((c) => c.reviewerId === reviewer.id);
      return { ...reviewer, weight, cells, invented, selfPref, consistency };
    });
  }, [version]);
}

export function useReviewerEnsemble() {
  return useResults().ensemble;
}

export function useRuns(): Run[] {
  useDatasetVersion();
  return getDataset<Run[]>('runs');
}

export function useRun(id: string | undefined) {
  const runs = useRuns();
  return useMemo(() => (id ? runs.find((r) => r.id === id) : undefined), [runs, id]);
}

export function useTrace(id: string | undefined) {
  return useRun(id)?.trace;
}

export function usePatches(): Patch[] {
  useDatasetVersion();
  return getDataset<Patch[]>('patches');
}

export function usePatch(id: string | undefined) {
  const patches = usePatches();
  return useMemo(() => (id ? patches.find((p) => p.id === id) : undefined), [patches, id]);
}

export function useAttacks() {
  const version = useDatasetVersion();
  return useMemo(() => {
    void version;
    const results = getDataset<ResultsShape>('results');
    const attacks = getDataset<Attack[]>('attacks');
    const matrix = Array.from(new Set(attacks.map((a) => a.klass))).flatMap((klass) =>
      Array.from(new Set(attacks.map((a) => a.round))).map((round) => {
        const cells = attacks.filter((a) => a.klass === klass && a.round === round);
        return {
          klass,
          round,
          blocked: cells.filter((c) => c.outcome === 'blocked').length,
          escaped: cells.filter((c) => c.outcome === 'escaped').length,
        };
      }),
    );
    return { attacks, matrix, rounds: results.adversary.rounds };
  }, [version]);
}

export function useAttackMatrix() {
  const { attacks } = useAttacks();
  return useMemo(
    () =>
      Array.from(new Set(attacks.map((a) => a.klass))).flatMap((klass) =>
        Array.from(new Set(attacks.map((a) => a.round))).map((round) => {
          const cells = attacks.filter((a) => a.klass === klass && a.round === round);
          return {
            klass,
            round,
            blocked: cells.filter((c) => c.outcome === 'blocked').length,
            escaped: cells.filter((c) => c.outcome === 'escaped').length,
          };
        }),
      ),
    [attacks],
  );
}

export function useEscapeTests(): RegressionTest[] {
  const version = useDatasetVersion();
  return useMemo(() => {
    void version;
    const attacks = getDataset<Attack[]>('attacks');
    return attacks
      .filter((a) => a.outcome === 'escaped')
      .map((a, i) => ({
        id: `RT-${String(i + 1).padStart(3, '0')}`,
        attackId: a.id,
        klass: a.klass,
        runId: a.runId,
        invariant: `INV${(i % 5) + 1}`,
        addedAt: '2026-09-02T06:00:00Z',
      }));
  }, [version]);
}

export function useRegistry(): RegistryNode[] {
  useDatasetVersion();
  return getDataset<RegistryNode[]>('registry');
}

export function useMonitoring(): { series: MonitoringPoint[]; thresholds: MonitoringThreshold[]; rollbacks: RollbackEvent[] } {
  useDatasetVersion();
  const results = getDataset<ResultsShape>('results');
  const monitoring = getDataset<{ series: MonitoringPoint[]; rollbacks: RollbackEvent[] }>('monitoring');
  return { series: monitoring.series, thresholds: results.monitoring.thresholds, rollbacks: monitoring.rollbacks };
}

export interface DriftRow {
  label: string;
  v0: number;
  current: number;
}

export function useDrift(): DriftRow[] {
  useDatasetVersion();
  return getDataset<DriftRow[]>('drift');
}

export function useGroundTruth() {
  return { stats: BLUEPRINT_STATS, scale: SCALE };
}

export function useSpec() {
  return { components: COMPONENTS, loops: LOOPS, scale: SCALE, meta: SPEC_META };
}

export function useSpend() {
  useDatasetVersion();
  return getDataset<ResultsShape>('results').spend;
}

export function useProvenance() {
  return useResults().provenance;
}

export function useGates() {
  return useResults().gates;
}

export function wilsonInterval(value: number, n: number) {
  return wilson(value, n);
}

export type { SpendRow };

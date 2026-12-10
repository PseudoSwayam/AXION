import { hydrateDatasets, getDataset } from './store';
import type { ResultsShape } from './results';

/**
 * Result loader. public/run/results.json wins when present and valid;
 * otherwise the interim values are used. Call hydrateDatasets once at startup.
 */
export async function loadResults(): Promise<ResultsShape> {
  await hydrateDatasets();
  return getDataset<ResultsShape>('results');
}

export function resultsSnapshot(): ResultsShape {
  return getDataset<ResultsShape>('results');
}

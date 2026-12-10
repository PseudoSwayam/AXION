/** Structural spec surface consumed by hooks; re-exported from one module. */
export {
  ATTACK_CLASSES,
  BLUEPRINT_STATS,
  BRAND,
  COMPONENTS,
  CONFIG_LAYERS,
  FAILURE_LABELS,
  GATE_RULES,
  INVARIANTS,
  LOOPS,
  MODELS,
  MORE_NAV,
  NAV,
  PARTITIONS,
  SCALE,
  TEMPLATES,
  TIERS,
  TOOLS,
} from './spec';

export const SPEC_META = {
  title: 'AXION system specification',
  revision: 'rev 14',
  components: 15,
  loops: 5,
  tools: 7,
  invariants: 5,
  configLayers: 6,
  attackClasses: 6,
  gateRules: 10,
  reviewers: 4,
};

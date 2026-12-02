import type { AttentionSource } from '../types';
import { approvalSource } from './approvalSource';
import { blockedSource } from './blockedSource';
import { briefSource } from './briefSource';
import { criteriaSource } from './criteriaSource';
import { deliverySource } from './deliverySource';
import { escapeSource } from './escapeSource';
import { flagSource } from './flagSource';
import { guideChecksSource } from './guideChecksSource';
import { guideSource } from './guideSource';
import { hitlReadySource } from './hitlReadySource';
import { integrationSource } from './integrationSource';
import { knowledgeSource } from './knowledgeSource';
import { mainChecksSource } from './mainChecksSource';
import { mergeSource } from './mergeSource';
import { modelSource } from './modelSource';
import { overlapSource } from './overlapSource';
import { policySource } from './policySource';
import { precedentSource } from './precedentSource';
import { questionSource } from './questionSource';
import { readinessSource } from './readinessSource';
import { recurringSource } from './recurringSource';
import { rerouteSource } from './rerouteSource';
import { rerouteSuggestedSource } from './rerouteSuggestedSource';
import { reviewLimitSource } from './reviewLimitSource';
import { stalledSource } from './stalledSource';
import { trackerRefusedSource } from './trackerRefusedSource';
import { trackerSettingsSource } from './trackerSettingsSource';
import { trailChecksSource } from './trailChecksSource';
import { trustSource } from './trustSource';

/**
 * Every attention source. Adding a kind: write `sources/<kind>Source.ts`, list it here, and give the
 * kind a weight in `defaults.ts` (`policy`, `reroute` and `reroute-suggested` already have one).
 */
export const ATTENTION_SOURCES: AttentionSource[] = [
  questionSource,
  approvalSource,
  blockedSource,
  flagSource,
  stalledSource,
  hitlReadySource,
  knowledgeSource,
  briefSource,
  rerouteSource,
  rerouteSuggestedSource,
  policySource,
  overlapSource,
  integrationSource,
  guideSource,
  guideChecksSource,
  modelSource,
  deliverySource,
  trackerSettingsSource,
  trackerRefusedSource,
  trustSource,
  precedentSource,
  reviewLimitSource,
  mainChecksSource,
  trailChecksSource,
  mergeSource,
  escapeSource,
  recurringSource,
  criteriaSource,
  readinessSource,
];

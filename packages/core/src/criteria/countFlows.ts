import { criteriaIds, readCriteriaFile } from './criteriaStore';

/** How many criteria across the project's trails carry a user flow: what readiness weighs `app` against. */
export const countFlows = (root: string) =>
  criteriaIds(root)
    .flatMap((id) => readCriteriaFile(root, id))
    .flatMap((t) => t.criteria)
    .filter((c) => c.flow?.length).length;

/**
 * Approval stages the backend reports in `pendingApprovers` of a count or replenishment. A
 * property-management site can have BM then CF; any other site has one FINANCE stage. The first
 * entry is the stage being waited for; the rest are still to come.
 */
export type ApprovalLevel = 'FINANCE' | 'BM' | 'CF';

export interface PendingApprover {
  /** Server stage index. This is not an approver name or a permission code. */
  level: string;
  label: string;
  mode?: 'ANY' | 'ALL';
  roles?: Array<{ id: string; name: string; approved: boolean }>;
}

const KNOWN_APPROVAL_LEVELS = new Set<string>(['FINANCE', 'BM', 'CF']);

/** Used only to choose local wording for legacy symbolic levels; permission checks use document rights. */
export const isKnownApprovalLevel = (level: string): level is ApprovalLevel =>
  KNOWN_APPROVAL_LEVELS.has(level);

/** The stage being waited for now, or null when nothing is pending. */
export const activeApprover = (pending: PendingApprover[]): PendingApprover | null =>
  pending[0] ?? null;

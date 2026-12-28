export interface TorCreatorLike {
  creatorNameSnapshot?: string | null;
  creatorPositionSnapshot?: string | null;
  creator?: {
    name?: string | null;
    position?: {
      name?: string | null;
    } | null;
  } | null;
}

/**
 * Returns the frozen creator name snapshot for submitted TORs,
 * falling back to the live creator account name for drafts/legacy records.
 */
export function getTorCreatorName(tor?: TorCreatorLike | null, fallback = "-"): string {
  if (!tor) return fallback;
  const snap = tor.creatorNameSnapshot?.trim();
  if (snap) return snap;
  const live = tor.creator?.name?.trim();
  if (live) return live;
  return fallback;
}

export function getTorCreatorPosition(tor?: TorCreatorLike | null, fallback = "-"): string {
  if (!tor) return fallback;
  const snap = tor.creatorPositionSnapshot?.trim();
  if (snap) return snap;
  const live = tor.creator?.position?.name?.trim();
  if (live) return live;
  return fallback;
}

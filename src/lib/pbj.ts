export function isPbjPosition(positionName?: string | null): boolean {
  if (!positionName) return false;
  const upper = positionName.toUpperCase();
  return upper.includes("PENGADAAN") || upper.includes("PBJ");
}

/**
 * Prisma where filter for Asman PBJ Reviewer scope:
 * - TORs that have already reached Final Approval (ready for PBJ review or already reviewed)
 * - TORs that have been reviewed/validated by PBJ
 * - TORs that have been sent for revision by PBJ
 */
export function buildPbjTorWhere(pbjUserId: number): any {
  return {
    OR: [
      { isFinalApproved: true },
      { pbjReviewedAt: { not: null } },
      { pbjReviewedByUserId: { not: null } },
      {
        history: {
          some: {
            action: { in: ["REVIEW", "REVISE"] },
            actedByUserId: pbjUserId,
          },
        },
      },
    ],
  };
}

export type PbjTorBucket = "pending" | "reviewed" | "revised";

export function classifyPbjTorBucket(tor: {
  isFinalApproved?: boolean | null;
  pbjReviewedAt?: string | Date | null;
  statusStage?: string | null;
}): PbjTorBucket {
  if (tor.pbjReviewedAt) return "reviewed";
  if (tor.isFinalApproved) return "pending";
  return "revised";
}

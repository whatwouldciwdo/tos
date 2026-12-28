export function isPbjPosition(positionName?: string | null): boolean {
  if (!positionName) return false;
  const upper = positionName.toUpperCase();
  return upper.includes("PENGADAAN") || upper.includes("PBJ");
}

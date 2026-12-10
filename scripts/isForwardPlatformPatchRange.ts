/*** Accepts forward patches within a platform range, or exact development pins when explicitly permitted. */
export function isForwardPlatformPatchRange(
  candidate: string,
  baseline: string,
  allowExactPatch = false,
): boolean {
  if (candidate === baseline) return true;
  const candidateRange = /^([~^]?)(\d+)\.(\d+)\.(\d+)$/u.exec(candidate);
  const baselineRange = /^([~^]?)(\d+)\.(\d+)\.(\d+)$/u.exec(baseline);
  if (candidateRange === null || baselineRange === null) return false;
  if (baselineRange[1] === '' && !allowExactPatch) return false;
  return (
    candidateRange[1] === baselineRange[1] &&
    candidateRange[2] === baselineRange[2] &&
    candidateRange[3] === baselineRange[3] &&
    Number(candidateRange[4]) >= Number(baselineRange[4])
  );
}

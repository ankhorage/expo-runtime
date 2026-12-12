/*** Accepts a peer range that is identical to the platform version or a tilde range of the same minor that the platform version satisfies. */
export function isSupportedPeerRange(candidate: string, baseline: string): boolean {
  if (candidate === baseline) return true;
  const candidateRange = /^~(\d+)\.(\d+)\.(\d+)$/u.exec(candidate);
  const baselineRange = /^[~^]?(\d+)\.(\d+)\.(\d+)$/u.exec(baseline);
  if (candidateRange === null || baselineRange === null) return false;
  return (
    candidateRange[1] === baselineRange[1] &&
    candidateRange[2] === baselineRange[2] &&
    Number(candidateRange[3]) <= Number(baselineRange[3])
  );
}

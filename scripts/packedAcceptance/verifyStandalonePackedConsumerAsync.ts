import { assertPackedCandidateAsync } from './assertPackedCandidateAsync';
import type { packCandidateAsync } from './packCandidateAsync';
import { runCommandAsync } from './runCommandAsync';

/*** Install and verify the packed artifact in an existing standalone consumer. */
export async function verifyStandalonePackedConsumerAsync(
  consumerRoot: string,
  candidate: Awaited<ReturnType<typeof packCandidateAsync>>,
  checkScript: string,
): Promise<void> {
  await runCommandAsync('bun', ['install'], consumerRoot);
  await runCommandAsync('bun', [checkScript], consumerRoot);
  await assertPackedCandidateAsync({
    candidateFilename: candidate.filename,
    candidateName: candidate.name,
    candidateVersion: candidate.version,
    consumerRoot,
  });
}

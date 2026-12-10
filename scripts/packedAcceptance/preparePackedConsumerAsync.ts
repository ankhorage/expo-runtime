import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { packCandidateAsync } from './packCandidateAsync';

/*** Prepare the candidate archive and isolated consumer directories for packed acceptance. */
export async function preparePackedConsumerAsync(repositoryRoot: string, scratchRoot: string) {
  const candidateDirectory = path.join(scratchRoot, 'candidate');
  const consumerRoot = path.join(scratchRoot, 'consumer');
  await mkdir(candidateDirectory, { recursive: true });
  await mkdir(consumerRoot, { recursive: true });
  const candidate = await packCandidateAsync(
    repositoryRoot,
    candidateDirectory,
    path.join(scratchRoot, 'npm-cache'),
  );
  return { candidate, consumerRoot };
}

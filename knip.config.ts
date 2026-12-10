import { createKnipConfig } from '@ankhorage/devtools/knip';

export default createKnipConfig({
  entry: ['examples/**/*.ts'],
  ignoreFiles: ['paradox.config.ts'],
});

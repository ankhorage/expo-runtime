import type { StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

/** The shape of the export an application provides for the capabilities it owns itself. */
export type ExpoRuntimeApplicationCapabilityExecutor = (
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: StateAdapter,
) => Promise<RuntimeCapabilityExecutionResult>;

/** A static import of the application-owned executor composed into the generated shell. */
export interface ExpoRuntimeGeneratedAppCapabilityExecutorEntry {
  readonly exportName: string;
  readonly moduleSpecifier: string;
}

/** Trusted generation-time extensions of the generated Runtime composition root. */
export interface ExpoRuntimeGeneratedAppHostExtensions {
  /*** Executes the capabilities that Runtime, navigation, API operations and Auth do not own. */
  readonly applicationCapabilityExecutor?: ExpoRuntimeGeneratedAppCapabilityExecutorEntry;
  /***
   * Declared internal APIs that the page's own origin serves. On web their operations use the browser
   * cookie session; other platforms and APIs keep their configured route.
   */
  readonly sameOriginInternalApiIds?: readonly string[];
}

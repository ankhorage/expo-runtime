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

/** The shape of the export an application provides for the binding context it derives from state. */
export type ExpoRuntimeApplicationBindingContextResolver = (
  stateAdapter: StateAdapter,
) => Readonly<Record<string, unknown>>;

/** A static import of the application-owned binding-context resolver composed into the shell. */
export interface ExpoRuntimeGeneratedAppBindingContextEntry {
  readonly exportName: string;
  readonly moduleSpecifier: string;
  /** State paths the resolver reads; a change to any of them resolves the context again. */
  readonly statePaths: readonly string[];
}

/** Trusted generation-time extensions of the generated Runtime composition root. */
export interface ExpoRuntimeGeneratedAppHostExtensions {
  /***
   * Derives the Runtime binding context from the shared application state, so manifest `context.*`
   * bindings follow the declared state paths.
   */
  readonly applicationBindingContext?: ExpoRuntimeGeneratedAppBindingContextEntry;
  /*** Executes the capabilities that Runtime, navigation, API operations and Auth do not own. */
  readonly applicationCapabilityExecutor?: ExpoRuntimeGeneratedAppCapabilityExecutorEntry;
  /***
   * Declared internal APIs that the page's own origin serves. On web their operations use the browser
   * cookie session; other platforms and APIs keep their configured route.
   */
  readonly sameOriginInternalApiIds?: readonly string[];
}

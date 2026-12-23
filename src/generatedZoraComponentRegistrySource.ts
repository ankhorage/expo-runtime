import type { AppManifest, UiNode } from '@ankhorage/contracts';

import { isGeneratedSourceIdentifier, isStaticModuleSpecifier } from './generatedSourceValidation';

export interface GeneratedZoraComponentRegistrySource {
  readonly imports: string;
  readonly registry: string;
}

/** A static application component binding included with manifest-selected ZORA components. */
export interface ExpoRuntimeGeneratedAppComponentRegistryEntry {
  readonly exportName: string;
  readonly moduleSpecifier: string;
  readonly type: string;
}

/*** Render static ZORA entrypoint imports and a selected registry for every component reachable from an AppManifest. */
export function createGeneratedZoraComponentRegistrySource(
  manifest: Partial<Pick<AppManifest, 'screens'>>,
  componentRegistryEntries: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[] = [],
  reservedBindingNames: ReadonlySet<string> = new Set(),
): GeneratedZoraComponentRegistrySource {
  const manifestComponentTypes = collectManifestComponentTypes(manifest);
  assertStaticComponentRegistryEntries(
    componentRegistryEntries,
    manifestComponentTypes,
    reservedBindingNames,
  );
  const components = Array.from(manifestComponentTypes)
    .flatMap((component) => {
      const entrypoint = Object.entries(ZORA_COMPONENT_ENTRYPOINTS).find(
        ([name]) => name === component,
      )?.[1];
      return entrypoint === undefined ? [] : [{ component, entrypoint }];
    })
    .sort((left, right) =>
      left.entrypoint === right.entrypoint
        ? left.component.localeCompare(right.component)
        : left.entrypoint.localeCompare(right.entrypoint),
    );

  const applicationComponents = [...componentRegistryEntries]
    .sort((left, right) => left.type.localeCompare(right.type))
    .map((entry, index) => ({ entry, bindingName: `GeneratedApplicationComponent${index}` }));
  const registryComponents = [
    ...components.map(({ component }) => component),
    ...applicationComponents.map(({ bindingName, entry }) => `'${entry.type}': ${bindingName}`),
  ];
  return {
    imports: [
      createComponentImports(components),
      createApplicationComponentImports(applicationComponents),
    ]
      .filter((imports) => imports.length > 0)
      .join('\n'),
    registry:
      registryComponents.length === 0
        ? 'createZoraComponentRegistry({})'
        : `createZoraComponentRegistry({\n${registryComponents
            .map((component) => `  ${component},`)
            .join('\n')}\n})`,
  };
}

/*** Refuse source-unsafe, duplicate, and ZORA-shadowing application registry entries. */
function assertStaticComponentRegistryEntries(
  entries: readonly ExpoRuntimeGeneratedAppComponentRegistryEntry[],
  manifestComponentTypes: ReadonlySet<string>,
  reservedBindingNames: ReadonlySet<string>,
): void {
  const seenTypes = new Set<string>();
  for (const entry of entries) {
    if (
      !isGeneratedSourceIdentifier(entry.type) ||
      !isGeneratedSourceIdentifier(entry.exportName)
    ) {
      throw new Error(
        'Generated application component registry entries require identifier type and exportName values.',
      );
    }
    if (!isStaticModuleSpecifier(entry.moduleSpecifier)) {
      throw new Error(
        'Generated application component registry entries require a non-empty static moduleSpecifier.',
      );
    }
    if (seenTypes.has(entry.type)) {
      throw new Error(
        `Generated application component registry entry '${entry.type}' is declared more than once.`,
      );
    }
    if (reservedBindingNames.has(entry.type)) {
      throw new Error(
        `Generated application component registry entry '${entry.type}' collides with an existing generated module binding.`,
      );
    }
    if (
      manifestComponentTypes.has(entry.type) &&
      ZORA_COMPONENT_ENTRYPOINTS[entry.type] !== undefined
    ) {
      throw new Error(
        `Generated application component registry entry '${entry.type}' shadows a selected ZORA component.`,
      );
    }
    seenTypes.add(entry.type);
  }
}

/*** Collect ZORA component types from every screen root, nested child, declared slot, and repeat-empty fallback. */
function collectManifestComponentTypes(
  manifest: Partial<Pick<AppManifest, 'screens'>>,
): ReadonlySet<string> {
  return new Set(
    Object.values(manifest.screens ?? {}).flatMap(({ root }) => collectNodeTypes(root)),
  );
}

/*** Traverse the serializable UiNode references Runtime can render without treating arbitrary props as executable UI. */
function collectNodeTypes(node: UiNode): readonly string[] {
  return [
    node.type,
    ...(node.children?.flatMap(collectNodeTypes) ?? []),
    ...Object.values(node.slots ?? {}).flatMap((slotNodes) => slotNodes.flatMap(collectNodeTypes)),
    ...(node.repeat?.empty?.flatMap(collectNodeTypes) ?? []),
  ];
}

/*** Render one deterministic named import per published ZORA component entrypoint. */
function createComponentImports(
  components: readonly { readonly component: string; readonly entrypoint: string }[],
): string {
  const componentsByEntrypoint = components.reduce<ReadonlyMap<string, readonly string[]>>(
    (groups, { component, entrypoint }) =>
      new Map([...groups, [entrypoint, [...(groups.get(entrypoint) ?? []), component]]]),
    new Map(),
  );
  return Array.from(componentsByEntrypoint, ([entrypoint, names]) => {
    return `import { ${names.join(', ')} } from '@ankhorage/zora/${entrypoint}';`;
  }).join('\n');
}

/*** Render deterministic static imports for application-owned components without dynamic module loading. */
function createApplicationComponentImports(
  entries: readonly {
    readonly bindingName: string;
    readonly entry: ExpoRuntimeGeneratedAppComponentRegistryEntry;
  }[],
): string {
  return entries
    .map(
      ({ bindingName, entry: { exportName, moduleSpecifier } }) =>
        `import { ${exportName} as ${bindingName} } from '${moduleSpecifier}';`,
    )
    .join('\n');
}

const ZORA_COMPONENT_ENTRYPOINTS: Readonly<Record<string, string>> = {
  AbsoluteView: 'layout',
  Accordion: 'accordion',
  AccordionItem: 'accordion',
  ActionGroup: 'button',
  ActivityIndicator: 'activity-indicator',
  AppBar: 'app-bar',
  AppHeader: 'app-header',
  AppShell: 'layout',
  Audio: 'audio',
  AudioProgress: 'audio-progress',
  AudioWaveformProgress: 'audio-progress',
  AuthScreen: 'auth',
  Avatar: 'avatar',
  AvatarGroup: 'avatar',
  Badge: 'badge',
  BarcodeScannerView: 'scanner',
  BottomSheet: 'bottom-sheet',
  Breadcrumbs: 'breadcrumbs',
  Button: 'button',
  ButtonGroup: 'button',
  Calendar: 'calendar',
  CallToActionButton: 'button',
  CameraPermissionView: 'scanner',
  Card: 'card',
  CardBack: 'tabletop',
  CardHand: 'tabletop',
  Carousel: 'carousel',
  ChatListItem: 'chat',
  ChatMessageBubble: 'chat',
  Checkbox: 'checkbox',
  CheckboxGroup: 'checkbox',
  ChessBoard: 'chess',
  Chessboard: 'chess',
  ChessOpeningBook: 'chess',
  Chip: 'chip',
  ChipGroup: 'chip',
  CollectionEditor: 'collection-editor',
  ContentRail: 'content-rail',
  CTA: 'button',
  DataTable: 'data-table',
  DatePicker: 'date-picker',
  DescriptionList: 'description-list',
  Divider: 'layout',
  EmptyState: 'empty-state',
  Explorer: 'explorer',
  Field: 'field',
  FileExplorer: 'explorer',
  FlatList: 'list',
  FontGlyph: 'font-glyph',
  ForgotPasswordForm: 'auth',
  Form: 'form',
  FormActions: 'form',
  FormError: 'form',
  Game: 'game',
  GameEntity: 'game',
  GameField: 'game',
  GameInputZone: 'game',
  GameMeasurementProbe: 'game',
  GameOverlay: 'game',
  GameTabletop: 'tabletop',
  Gantt: 'gantt',
  Gradient: 'gradient',
  Grid: 'layout',
  GridInteractions: 'grid-interactions',
  GridLineOverlay: 'grid-rulers',
  GridRuler: 'grid-rulers',
  GridView: 'grid-view',
  Heading: 'text',
  Hero: 'hero',
  Icon: 'icon',
  IconButton: 'button',
  Image: 'image',
  KeyboardAvoidingView: 'keyboard-avoiding-view',
  LevelMeter: 'level-meter',
  LineChart: 'chart',
  Link: 'link',
  List: 'list',
  ListItem: 'list',
  ListSection: 'list',
  Map: 'map',
  MasterDetail: 'master-detail',
  MatrixGrid: 'matrix-grid',
  MediaCard: 'card',
  MediaExplorer: 'explorer',
  MessageBubble: 'chat',
  MetricCard: 'card',
  MissingElement: 'missing-element',
  Modal: 'modal',
  OAuthProviderButton: 'auth',
  OAuthProviderList: 'auth',
  OpeningBook: 'chess',
  OtpForm: 'auth',
  Pagination: 'pagination',
  PaletteIcon: 'button',
  PaletteIconButton: 'button',
  PaletteItem: 'palette-item',
  Planner: 'planner',
  PlayingCard: 'tabletop',
  PlayingCardBack: 'tabletop',
  PlayingCardHand: 'tabletop',
  PokerTrainingTable: 'tabletop',
  Popover: 'popover',
  PopoverMenu: 'popover-menu',
  PostCard: 'card',
  Pressable: 'pressable',
  ProductCard: 'card',
  Progress: 'progress',
  ProgressBar: 'progress',
  ProgressRing: 'progress',
  Radio: 'radio',
  RadioButton: 'radio',
  RadioGroup: 'radio',
  Rating: 'rating',
  Reader: 'reader',
  RichText: 'rich-text',
  ScannerOverlay: 'scanner',
  ScanOverlay: 'scanner',
  Scheduler: 'scheduler',
  Screen: 'layout',
  ScreenSection: 'section',
  ScrollView: 'layout',
  SearchInput: 'search-input',
  SectionHeader: 'section',
  SectionList: 'list',
  SegmentedControl: 'segmented-control',
  Select: 'select',
  SelectableItem: 'selection',
  SelectionProvider: 'selection',
  SignInForm: 'auth',
  SignUpForm: 'auth',
  Skeleton: 'skeleton',
  SkeletonCard: 'skeleton',
  SkeletonList: 'skeleton',
  SkeletonText: 'skeleton',
  SpatialGrid: 'spatial-grid',
  Spectrogram: 'spectrogram',
  SpectrumAnalyzer: 'spectrum-analyzer',
  Surface: 'surface',
  Switch: 'switch',
  Tab: 'tabs',
  TabletopTable: 'tabletop',
  TabList: 'tabs',
  TabPanel: 'tabs',
  Tabs: 'tabs',
  Text: 'text',
  TextInput: 'text-input',
  ThemeModeToggle: 'theme-mode-toggle',
  TileGrid: 'grid-view',
  TimeGrid: 'time-grid',
  Timeline: 'timeline',
  TimePicker: 'time-picker',
  Toast: 'toast',
  ToastProvider: 'toast',
  Toolbar: 'toolbar',
  Tooltip: 'tooltip',
  TreeItem: 'tree-view',
  TreeView: 'tree-view',
  Uploader: 'uploader',
  Video: 'video',
  View: 'view',
  ViewTransition: 'view-transition',
  Waveform: 'waveform',
};

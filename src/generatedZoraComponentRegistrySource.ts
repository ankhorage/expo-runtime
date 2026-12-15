import type { AppManifest, UiNode } from '@ankhorage/contracts';

export interface GeneratedZoraComponentRegistrySource {
  readonly imports: string;
  readonly registry: string;
}

/*** Render static ZORA entrypoint imports and a selected registry for every component reachable from an AppManifest. */
export function createGeneratedZoraComponentRegistrySource(
  manifest: Partial<Pick<AppManifest, 'screens'>>,
): GeneratedZoraComponentRegistrySource {
  const components = Array.from(collectManifestComponentTypes(manifest))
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

  return {
    imports: createComponentImports(components),
    registry:
      components.length === 0
        ? 'createZoraComponentRegistry({})'
        : `createZoraComponentRegistry({ ${components.map(({ component }) => component).join(', ')} })`,
  };
}

/*** Collect ZORA component types from every screen root, nested child, and repeat-empty fallback. */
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

const ZORA_COMPONENT_ENTRYPOINTS: Readonly<Record<string, string>> = {
  Accordion: 'accordion',
  AccordionItem: 'accordion',
  ActionGroup: 'button',
  ActivityIndicator: 'activity-indicator',
  AppBar: 'app-bar',
  AppHeader: 'app-header',
  AppShell: 'layout',
  Audio: 'audio',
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
  CameraPermissionView: 'scanner',
  Card: 'card',
  CardBack: 'tabletop',
  CardHand: 'tabletop',
  ChatListItem: 'chat',
  Checkbox: 'checkbox',
  CheckboxGroup: 'checkbox',
  ChessBoard: 'chess',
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
  PaletteItem: 'palette-item',
  PlayingCard: 'tabletop',
  PokerTrainingTable: 'tabletop',
  Popover: 'popover',
  PopoverMenu: 'popover-menu',
  PostCard: 'card',
  Pressable: 'pressable',
  ProductCard: 'card',
  Progress: 'progress',
  ProgressRing: 'progress',
  Radio: 'radio',
  RadioGroup: 'radio',
  Rating: 'rating',
  Reader: 'reader',
  RichText: 'rich-text',
  ScanOverlay: 'scanner',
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
  TreeItem: 'tree-view',
  TreeView: 'tree-view',
  Uploader: 'uploader',
  Video: 'video',
  View: 'view',
  ViewTransition: 'view-transition',
};

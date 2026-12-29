import type {
  AppManifest,
  MediaAssetReference,
  ThemeColorSwatchReference,
  ThemeConfig,
} from '@ankhorage/contracts';
import type { NavigationThemeRoleReference } from '@ankhorage/contracts/navigator';
import { compileZoraTheme, resolveZoraThemeSwatchPaint } from '@ankhorage/zora/theme';

import {
  createExpoBundledMediaResolver,
  type ExpoBundledMediaRegistry,
} from './bundledMedia/index';

/*** Resolve Navigator's supported semantic colors and branding media for one manifest. */
export function createNavigatorAppearanceResolvers(
  manifest: AppManifest,
  bundledMediaRegistry: ExpoBundledMediaRegistry,
) {
  const theme = manifest.themes[manifest.activeThemeId];
  if (theme === undefined)
    throw new Error(`Navigator active theme is missing: '${manifest.activeThemeId}'.`);
  const mode = manifest.activeThemeMode ?? 'light';
  const computedTheme = compileZoraTheme(theme);
  const activeTheme = (mode === 'light' ? computedTheme.light : computedTheme.dark).surfaceTheme;
  const resolveBundledMedia = createExpoBundledMediaResolver(bundledMediaRegistry);
  const navigationThemeRoles: Readonly<Record<string, string>> = {
    'navigation.background': activeTheme.semantics.brand.strong,
    'navigation.disabled': activeTheme.semantics.content.disabled,
    'navigation.divider': activeTheme.semantics.brand.outline,
    'navigation.focus': activeTheme.semantics.border.focus,
    'navigation.foreground': activeTheme.semantics.brand.onStrongText,
    'navigation.hover': activeTheme.semantics.brand.hover,
    'navigation.pressed': activeTheme.semantics.brand.strong,
    'navigation.selected': activeTheme.semantics.brand.base,
  };

  return {
    resolveNavigatorThemeRole: ({ themeRole }: NavigationThemeRoleReference): string => {
      const color = Object.entries(navigationThemeRoles).find(([role]) => role === themeRole)?.[1];
      if (color === undefined)
        throw new Error(`Navigator theme role is unsupported: '${themeRole}'.`);
      const authoredReference = resolveAuthoredNavigationReference(theme, mode, themeRole);
      return authoredReference === undefined
        ? color
        : resolveZoraThemeSwatchPaint(computedTheme, mode, authoredReference);
    },
    resolveNavigatorBrandingMedia: ({ mediaId }: MediaAssetReference) => {
      const asset = Object.entries(manifest.media?.assets ?? {}).find(
        ([id]) => id === mediaId,
      )?.[1];
      if (asset === undefined)
        throw new Error(`Navigator branding media is missing: '${mediaId}'.`);
      const source = resolveBundledMedia({ asset });
      if (source === null)
        throw new Error(`Navigator branding media is not bundled: '${mediaId}'.`);
      return source;
    },
  };
}

/*** Find a mode-specific authored swatch for a supported Navigator role. */
function resolveAuthoredNavigationReference(
  theme: ThemeConfig,
  mode: 'dark' | 'light',
  themeRole: string,
): ThemeColorSwatchReference | undefined {
  const roles = mode === 'light' ? theme.navigation?.light : theme.navigation?.dark;
  const references: Readonly<Record<string, ThemeColorSwatchReference | undefined>> = {
    'navigation.background': roles?.background,
    'navigation.disabled': roles?.disabled,
    'navigation.divider': roles?.divider,
    'navigation.focus': roles?.focus,
    'navigation.foreground': roles?.foreground,
    'navigation.hover': roles?.hover,
    'navigation.pressed': roles?.pressed,
    'navigation.selected': roles?.selected,
  };
  return Object.entries(references).find(([role]) => role === themeRole)?.[1];
}

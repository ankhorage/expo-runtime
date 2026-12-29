import type { AppManifest, MediaAssetReference } from '@ankhorage/contracts';
import type { NavigationThemeRoleReference } from '@ankhorage/contracts/navigator';
import { compileZoraTheme } from '@ankhorage/zora/theme';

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
  const activeTheme = compileZoraTheme(theme)[manifest.activeThemeMode ?? 'light'].surfaceTheme;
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
      return color;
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

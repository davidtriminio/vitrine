/**
 * Canonical default theme (Atelier Floral: blush pink + sage green). Mirrors the token values
 * declared in styles.css `@theme`. This is the frontend-owned source of defaults:
 *
 *  - Cloning the repo for a new brand = editing these values (and styles.css).
 *  - The backend stores only the brand's *overrides* (BrandSettings.ThemeTokens),
 *    which are layered on top of these defaults at runtime.
 *  - "Restore to defaults" (future admin panel) = clear overrides and re-apply this.
 *
 * Keys are semantic token names; they become CSS custom properties `--color-<key>`.
 */
export const DEFAULT_THEME: Readonly<Record<string, string>> = {
  surface: '#fffaf7',
  'surface-2': '#f7efec',
  muted: '#e8dcd8',
  fg: '#2f2a28',
  'fg-muted': '#6f6562',
  primary: '#f5bec8',
  'primary-strong': '#b5586a',
  'primary-fg': '#3a2a2d',
  accent: '#678c7d',
  'accent-strong': '#4d6e60',
  'accent-fg': '#ffffff',
  ring: '#678c7d',
};

/** Merges brand overrides over the defaults to produce the effective palette. */
export function resolveTheme(overrides: Record<string, string> | null | undefined): Record<string, string> {
  return { ...DEFAULT_THEME, ...(overrides ?? {}) };
}

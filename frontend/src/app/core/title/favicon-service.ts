import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject } from '@angular/core';
import { SettingsStore } from '../settings/settings-store';

/** Bundled default mark, used until (or unless) the brand's own logo loads. */
const DEFAULT_FAVICON = '/brand/logo-mark.png';

/**
 * Keeps the browser tab icon in sync with the brand's logo. A missing or unreachable logo
 * URL falls back to the bundled mark, so the tab never shows a broken icon.
 */
@Injectable({ providedIn: 'root' })
export class FaviconService {
  private readonly document = inject(DOCUMENT);
  private readonly settings = inject(SettingsStore);

  constructor() {
    effect((onCleanup) => {
      const logo = this.settings.brand()?.logoUrl?.trim() ?? '';
      if (!logo) {
        this.apply(DEFAULT_FAVICON);
        return;
      }

      // Only switch to the brand logo once it is known to load.
      const probe = new Image();
      let cancelled = false;
      probe.onload = () => !cancelled && this.apply(logo);
      probe.onerror = () => !cancelled && this.apply(DEFAULT_FAVICON);
      probe.src = logo;
      onCleanup(() => {
        cancelled = true;
      });
    });
  }

  private apply(href: string): void {
    const head = this.document.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'icon';
      head.appendChild(link);
    }
    // The previous type (e.g. image/x-icon) would be wrong for a PNG/SVG logo.
    link.removeAttribute('type');
    link.href = href;
  }
}

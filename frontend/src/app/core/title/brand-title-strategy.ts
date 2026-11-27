import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslationKey } from '../i18n/es';
import { TranslationService } from '../i18n/translation-service';
import { SettingsStore } from '../settings/settings-store';

/**
 * Builds the tab title as "<Brand> — <Page>" from the route's `title` (an i18n key).
 * An empty page title (home) shows only the brand. Routes without a `title` are left
 * alone so pages can set their own dynamically (e.g. the product detail).
 *
 * The title is also rebuilt whenever the brand name changes (e.g. after editing it in the
 * admin settings), so the tab never shows a stale brand.
 */
@Injectable({ providedIn: 'root' })
export class BrandTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly settings = inject(SettingsStore);
  private readonly translations = inject(TranslationService);

  // i18n key of the current route's page title; null while a page sets its own title.
  private readonly pageKey = signal<string | null>(null);

  constructor() {
    super();
    effect(() => {
      const key = this.pageKey();
      if (key === null) {
        return;
      }
      const brand = this.settings.brand()?.brandName || this.translations.t('app.brandFallback');
      const page = key ? this.translations.t(key as TranslationKey) : '';
      this.title.setTitle(page ? `${brand} — ${page}` : brand);
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    // undefined: the route has no title, so the page sets its own.
    this.pageKey.set(this.buildTitle(snapshot) ?? null);
  }
}

import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TPipe } from './core/i18n/t-pipe';
import { TranslationService } from './core/i18n/translation-service';
import { SettingsStore } from './core/settings/settings-store';
import { FaviconService } from './core/title/favicon-service';
import { EventsStore } from './features/events/application/events-store';

/** Bundled default brand mark, used until the brand configures its own logo. */
const DEFAULT_LOGO_MARK = '/brand/logo-mark.png';
const DEFAULT_LOGO_FULL = '/brand/logo.png';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TPipe],
  template: `
    <div class="flex min-h-screen flex-col bg-surface text-fg">
      <header class="sticky top-0 z-20 bg-accent text-accent-fg shadow-sm">
        <div
          class="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-2 sm:px-6"
        >
          <nav class="hidden items-center gap-6 text-[13px] font-medium uppercase tracking-[0.16em] sm:flex">
            <a
              routerLink="/"
              routerLinkActive="underline underline-offset-8"
              [routerLinkActiveOptions]="{ exact: true }"
              class="hover:underline hover:underline-offset-8"
            >
              {{ 'nav.catalog' | t }}
            </a>
            @if (events.events().length > 0) {
              <a
                routerLink="/eventos"
                routerLinkActive="underline underline-offset-8"
                class="hover:underline hover:underline-offset-8"
              >
                {{ 'nav.events' | t }}
              </a>
            }
          </nav>
          <span class="sm:hidden"></span>

          <a routerLink="/" class="flex items-center gap-3" [attr.aria-label]="brandName()">
            <img [src]="logoMark()" alt="" class="h-14 w-auto sm:h-16" />
            <span
              class="hidden font-serif text-2xl font-medium uppercase tracking-[0.18em] md:inline"
            >
              {{ brandName() }}
            </span>
          </a>

          <div class="flex justify-end">
            <a
              routerLink="/admin"
              class="text-[13px] font-medium uppercase tracking-[0.16em] hover:underline hover:underline-offset-8"
            >
              {{ 'nav.admin' | t }}
            </a>
          </div>
        </div>
      </header>

      <main class="flex-1">
        <router-outlet />
      </main>

      <footer class="mt-16 bg-accent py-10 text-center text-accent-fg">
        <img [src]="logoFull()" alt="" class="mx-auto h-28 w-auto" />
        <p class="mt-4 font-serif text-xl uppercase tracking-[0.2em]">{{ brandName() }}</p>
        <p class="mt-1 text-xs opacity-90">{{ 'app.tagline' | t }}</p>
      </footer>
    </div>
  `,
})
export class App {
  protected readonly events = inject(EventsStore);

  constructor() {
    // Instantiated for its side effect: keeps the tab icon in sync with the brand logo.
    inject(FaviconService);
    // Drives whether the header shows the "Eventos" link.
    this.events.load();
  }

  protected readonly settings = inject(SettingsStore);
  private readonly translations = inject(TranslationService);

  protected readonly brandName = computed(
    () => this.settings.brand()?.brandName || this.translations.t('app.brandFallback'),
  );
  protected readonly logoMark = computed(
    () => this.settings.brand()?.logoUrl || DEFAULT_LOGO_MARK,
  );
  protected readonly logoFull = computed(
    () => this.settings.brand()?.logoUrl || DEFAULT_LOGO_FULL,
  );
}

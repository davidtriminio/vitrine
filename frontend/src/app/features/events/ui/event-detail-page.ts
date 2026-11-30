import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { LucideArrowLeft } from '@lucide/angular';
import { AppError } from '../../../core/errors/app-error';
import { TPipe } from '../../../core/i18n/t-pipe';
import { TranslationService } from '../../../core/i18n/translation-service';
import { SettingsStore } from '../../../core/settings/settings-store';
import { SafeImageComponent } from '../../../shared/ui/safe-image/safe-image';
import { Product } from '../../catalog/domain/catalog-models';
import { ProductCardComponent } from '../../catalog/ui/product-card';
import { EventSummary } from '../domain/event-models';
import { EventRepository } from '../infrastructure/event-repository';

/** One event: its cover and description, then the products curated for it (paged). */
@Component({
  selector: 'app-event-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideArrowLeft, SafeImageComponent, ProductCardComponent, TPipe],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <a routerLink="/eventos" class="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg">
        <svg lucideArrowLeft [size]="16" aria-hidden="true"></svg>
        {{ 'events.back' | t }}
      </a>

      @if (notFound()) {
        <div class="mt-6 rounded-2xl border border-muted bg-surface-2 p-10 text-center">
          <p class="text-sm text-fg-muted">{{ 'events.notFound' | t }}</p>
        </div>
      } @else {
        <!-- Header: cover with the event name; keeps its height while loading. -->
        <section class="relative mt-4 min-h-56 overflow-hidden rounded-2xl bg-surface-2 sm:min-h-72">
          @if (event(); as e) {
            @if (e.coverImageUrl) {
              <div class="absolute inset-0">
                <app-safe-image [src]="e.coverImageUrl" [alt]="e.name" [compact]="true" [eager]="true" />
              </div>
              <div class="absolute inset-0 bg-black/40"></div>
            } @else {
              <!-- No cover: a soft brand tint instead of a placeholder behind the title. -->
              <div class="absolute inset-0 bg-primary/40"></div>
            }
            <div
              class="relative flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center sm:min-h-72"
              [class]="e.coverImageUrl ? 'text-white' : 'text-fg'"
            >
              <h1 class="text-4xl uppercase tracking-[0.12em] sm:text-6xl">{{ e.name }}</h1>
              @if (e.description) {
                <p
                  class="mt-4 max-w-2xl text-sm leading-relaxed"
                  [class]="e.coverImageUrl ? 'text-white/90' : 'text-fg-muted'"
                >
                  {{ e.description }}
                </p>
              }
            </div>
          } @else {
            <div class="absolute inset-0 animate-pulse bg-surface-2" aria-hidden="true"></div>
          }
        </section>

        <div class="mt-8">
          @if (loading()) {
            <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              @for (skeleton of skeletons; track $index) {
                <div class="aspect-[4/5] animate-pulse rounded-lg bg-surface-2"></div>
              }
            </div>
          } @else if (error()) {
            <div class="rounded-2xl border border-muted bg-surface-2 p-8 text-center">
              <p class="text-sm text-fg-muted">{{ 'events.error' | t }}</p>
            </div>
          } @else if (products().length === 0) {
            <div class="rounded-2xl border border-muted bg-surface-2 p-8 text-center">
              <p class="text-sm text-fg-muted">{{ 'events.noProducts' | t }}</p>
            </div>
          } @else {
            <div class="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              @for (product of products(); track product.id) {
                <app-product-card [product]="product" />
              }
            </div>

            @if (totalPages() > 1) {
              <div class="mt-10 flex items-center justify-center gap-4">
                <button
                  type="button"
                  (click)="go(page() - 1)"
                  [disabled]="page() === 1"
                  class="cursor-pointer rounded-full border border-muted px-5 py-2 text-sm text-fg hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {{ 'promotion.prev' | t }}
                </button>
                <span class="text-sm text-fg-muted">
                  {{ 'promotion.page' | t: { page: page(), total: totalPages() } }}
                </span>
                <button
                  type="button"
                  (click)="go(page() + 1)"
                  [disabled]="page() === totalPages()"
                  class="cursor-pointer rounded-full border border-muted px-5 py-2 text-sm text-fg hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {{ 'promotion.next' | t }}
                </button>
              </div>
            }
          }
        </div>
      }
    </div>
  `,
})
export class EventDetailPage implements OnInit {
  private readonly repository = inject(EventRepository);
  private readonly settings = inject(SettingsStore);
  private readonly translations = inject(TranslationService);
  private readonly title = inject(Title);

  /** Route param `:slug`. */
  readonly slug = input.required<string>();

  protected readonly event = signal<EventSummary | null>(null);
  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<AppError | null>(null);
  protected readonly notFound = signal(false);
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly skeletons = Array.from({ length: 8 });

  ngOnInit(): void {
    this.repository.getEventBySlug(this.slug()).subscribe({
      next: (event) => {
        this.event.set(event);
        const brand = this.settings.brand()?.brandName || this.translations.t('app.brandFallback');
        this.title.setTitle(`${brand} — ${event.name}`);
        this.load(1);
      },
      error: (error: AppError) => {
        this.loading.set(false);
        if (error.status === 404) {
          this.notFound.set(true);
        } else {
          this.error.set(error);
        }
      },
    });
  }

  protected go(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.load(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private load(page: number): void {
    const event = this.event();
    if (!event) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.repository.getProductsByEvent(event.id, page).subscribe({
      next: (paged) => {
        this.products.set(paged.items);
        this.page.set(paged.page);
        this.totalPages.set(Math.max(1, paged.totalPages));
        this.loading.set(false);
      },
      error: (error: AppError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}

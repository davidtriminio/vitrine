import { ChangeDetectionStrategy, Component, OnInit, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideSearch } from '@lucide/angular';
import { TPipe } from '../../../core/i18n/t-pipe';
import { SettingsStore } from '../../../core/settings/settings-store';
import { ButtonComponent } from '../../../shared/ui/button/button';
import { OfferBannerComponent } from '../../offers/ui/offer-banner';
import { OffersModalComponent } from '../../offers/ui/offers-modal';
import { ProductSort } from '../domain/catalog-models';
import { CatalogStore } from '../application/catalog-store';
import { ProductCardComponent } from './product-card';

const OFFERS_SEEN_KEY = 'vitrine.offersModalSeen';

/** Smart container for the public catalog: hero, offers, category tabs and product grid. */
@Component({
  selector: 'app-catalog-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ProductCardComponent,
    OfferBannerComponent,
    OffersModalComponent,
    ButtonComponent,
    LucideSearch,
    TPipe,
  ],
  template: `
    <!-- Hero: brand image when configured, otherwise a soft blush panel -->
    @if (settings.brand()?.hero?.title) {
      <section class="relative isolate overflow-hidden bg-primary/40">
        @if (settings.brand()?.hero?.imageUrl; as heroImage) {
          <img
            [src]="heroImage"
            alt=""
            (error)="$any($event.target).hidden = true"
            class="absolute inset-0 -z-10 h-full w-full object-cover opacity-70"
          />
        }
        <div class="mx-auto max-w-3xl px-6 py-16 text-center sm:py-24">
          @if (settings.brand()?.hero?.subtitle) {
            <p class="text-[13px] font-medium uppercase tracking-[0.28em] text-fg-muted">
              {{ settings.brand()?.hero?.subtitle }}
            </p>
          }
          <h1 class="mt-3 text-4xl leading-tight text-fg sm:text-6xl">
            {{ settings.brand()?.hero?.title }}
          </h1>
          <a
            href="#catalogo"
            class="mt-8 inline-block rounded-full bg-accent px-8 py-3 text-[13px] font-semibold uppercase tracking-[0.2em] text-accent-fg transition-colors hover:bg-accent-strong"
          >
            {{ 'catalog.heroCta' | t }}
          </a>
        </div>
      </section>
    }

    <div id="catalogo" class="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6">
      <!-- Offer banners -->
      @if (store.offers().length > 1) {
        <!-- Several offers: a compact trigger plus a modal (opened once per session). -->
        <div class="mb-10 flex justify-center">
          <button
            type="button"
            (click)="offersOpen.set(true)"
            class="cursor-pointer bg-primary-strong px-8 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white"
          >
            {{ 'catalog.offersButton' | t: { count: store.offers().length } }}
          </button>
        </div>
        <app-offers-modal [open]="offersOpen()" [offers]="store.offers()" (closed)="closeOffers()" />
      } @else if (store.offers().length === 1) {
        <div class="mb-10 grid gap-4">
          @for (offer of store.offers(); track offer.id) {
            <a
              [routerLink]="['/promocion', offer.id]"
              class="block overflow-hidden rounded-lg transition-transform hover:-translate-y-0.5 focus-visible:-translate-y-0.5"
            >
              <app-offer-banner [offer]="offer" [cta]="true" />
            </a>
          }
        </div>
      }

      <!-- Category navigation -->
      <nav [attr.aria-label]="'catalog.categoriesLabel' | t" class="border-b border-muted">
        <ul class="-mb-px flex flex-wrap justify-center gap-x-8 gap-y-1">
          <li>
            <button
              type="button"
              (click)="store.setCategory(null)"
              [class]="tabClass(store.filters().categoryId === null && !store.filters().onlyOnOffer)"
            >
              {{ 'catalog.allCategories' | t }}
            </button>
          </li>
          @for (category of store.categories(); track category.id) {
            <li>
              <button
                type="button"
                (click)="store.setCategory(category.id)"
                [class]="tabClass(store.filters().categoryId === category.id)"
              >
                {{ category.name }}
              </button>
            </li>
          }
          @if (store.offers().length > 0 || store.filters().onlyOnOffer) {
            <li>
              <button
                type="button"
                (click)="store.toggleOnlyOffer()"
                [class]="tabClass(store.filters().onlyOnOffer)"
              >
                {{ 'catalog.onlyOnOffer' | t }}
              </button>
            </li>
          }
        </ul>
      </nav>

      <!-- Search, count and ordering -->
      <div class="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label class="relative block sm:w-80">
          <span class="sr-only">{{ 'catalog.searchPlaceholder' | t }}</span>
          <svg
            lucideSearch
            [size]="16"
            class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted"
          ></svg>
          <input
            type="search"
            [placeholder]="'catalog.searchPlaceholder' | t"
            [value]="store.filters().search"
            (input)="onSearch($event)"
            class="w-full rounded-full border border-muted bg-surface py-2.5 pl-9 pr-4 text-sm text-fg placeholder:text-fg-muted focus-visible:border-accent"
          />
        </label>

        <div class="flex items-center justify-between gap-4 sm:justify-end">
          @if (!store.loading()) {
            <p class="text-sm text-fg-muted">
              {{ (store.totalItems() === 1 ? 'catalog.result' : 'catalog.results') | t: { count: store.totalItems() } }}
            </p>
          }
          @if (store.hasActiveFilters()) {
            <button
              type="button"
              (click)="store.clearFilters()"
              class="text-sm font-medium text-primary-strong hover:underline"
            >
              {{ 'catalog.clearFilters' | t }}
            </button>
          }
          <label class="flex items-center gap-2 text-sm text-fg-muted">
            <span class="sr-only">{{ 'catalog.sortLabel' | t }}</span>
            <select
              [value]="store.filters().sort"
              (change)="onSort($event)"
              class="rounded-full border border-muted bg-surface px-3 py-2 text-sm text-fg focus-visible:border-accent"
            >
              <option value="IdAsc">{{ 'catalog.sortId' | t }}</option>
              <option value="Newest">{{ 'catalog.sortNewest' | t }}</option>
              <option value="Oldest">{{ 'catalog.sortOldest' | t }}</option>
              <option value="PriceAsc">{{ 'catalog.sortPriceAsc' | t }}</option>
              <option value="PriceDesc">{{ 'catalog.sortPriceDesc' | t }}</option>
              <option value="Name">{{ 'catalog.sortName' | t }}</option>
            </select>
          </label>
        </div>
      </div>

      <!-- Grid / states -->
      <div class="mt-8">
        @if (store.loading()) {
          <div class="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            @for (skeleton of skeletons; track $index) {
              <div class="aspect-[4/5] animate-pulse rounded-lg bg-surface-2"></div>
            }
          </div>
        } @else if (store.error()) {
          <div class="rounded-lg bg-surface-2 p-8 text-center">
            <p class="text-sm text-fg-muted">{{ 'catalog.error' | t }}</p>
            <div class="mt-4 flex justify-center">
              <app-button (click)="store.loadProducts()">{{ 'catalog.retry' | t }}</app-button>
            </div>
          </div>
        } @else if (store.isEmpty()) {
          <div class="rounded-lg bg-surface-2 p-8 text-center">
            <p class="text-sm text-fg-muted">{{ 'catalog.empty' | t }}</p>
          </div>
        } @else {
          <div class="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            @for (product of store.products(); track product.id) {
              <app-product-card [product]="product" />
            }
          </div>

          @if (store.totalPages() > 1) {
            <div class="mt-12 flex items-center justify-center gap-4">
              <app-button
                variant="secondary"
                [disabled]="store.filters().page <= 1"
                (click)="store.setPage(store.filters().page - 1)"
              >
                ‹
              </app-button>
              <span class="text-sm text-fg-muted">
                {{ store.filters().page }} / {{ store.totalPages() }}
              </span>
              <app-button
                variant="secondary"
                [disabled]="store.filters().page >= store.totalPages()"
                (click)="store.setPage(store.filters().page + 1)"
              >
                ›
              </app-button>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class CatalogPage implements OnInit {
  protected readonly store = inject(CatalogStore);
  protected readonly settings = inject(SettingsStore);
  protected readonly skeletons = Array.from({ length: 8 });
  protected readonly offersOpen = signal(false);

  constructor() {
    // With several offers, show them once per browser session in a modal.
    effect(() => {
      if (this.store.offers().length > 1 && !sessionStorage.getItem(OFFERS_SEEN_KEY)) {
        sessionStorage.setItem(OFFERS_SEEN_KEY, '1');
        this.offersOpen.set(true);
      }
    });
  }

  closeOffers(): void {
    this.offersOpen.set(false);
  }

  ngOnInit(): void {
    this.store.loadReferenceData();
    this.store.loadProducts();
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.store.setSearch(value);
  }

  onSort(event: Event): void {
    this.store.setSort((event.target as HTMLSelectElement).value as ProductSort);
  }

  tabClass(active: boolean): string {
    const base =
      'border-b-2 px-1 py-3 text-[13px] font-medium uppercase tracking-[0.16em] transition-colors';
    return active
      ? `${base} border-accent text-fg`
      : `${base} border-transparent text-fg-muted hover:text-fg`;
  }
}

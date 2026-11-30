import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../../core/i18n/t-pipe';
import { SafeImageComponent } from '../../../shared/ui/safe-image/safe-image';
import { Product } from '../../catalog/domain/catalog-models';
import { ProductCardComponent } from '../../catalog/ui/product-card';
import { EventSummary } from '../domain/event-models';

/**
 * Home-page section for one event: a cover tile with the event name and a solid "Ver evento"
 * button, next to its products. All corners are square. The layout adapts to how many
 * products there are (1–4): the product columns and the tile/product split change so there
 * is never an empty gap, and the tile always takes the height of the product block (the
 * photo never dictates it). Presentational: the parent supplies the event and its products.
 */
@Component({
  selector: 'app-event-showcase',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SafeImageComponent, ProductCardComponent, TPipe],
  template: `
    <section
      class="grid gap-4 lg:grid-cols-[var(--showcase-cols)]"
      [style.--showcase-cols]="layout().outer"
      [attr.aria-label]="event().name"
    >
      <a
        [routerLink]="['/eventos', event().slug]"
        class="group relative block min-h-[22rem] overflow-hidden bg-primary/40"
      >
        @if (event().coverImageUrl) {
          <!-- Absolutely positioned so the photo never sets the tile's height. -->
          <div class="absolute inset-0">
            <app-safe-image
              [src]="event().coverImageUrl"
              [alt]="event().name"
              [compact]="true"
              fit="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </div>
          <span class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent"></span>
        }
        <span
          class="absolute inset-x-0 bottom-0 p-6 sm:p-8"
          [class]="event().coverImageUrl ? 'text-white' : 'text-fg'"
        >
          <span class="block font-serif text-4xl uppercase tracking-[0.08em] sm:text-5xl">
            {{ event().name }}
          </span>
          <span
            class="mt-5 inline-block bg-primary-strong px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white"
          >
            {{ 'events.cta' | t }}
          </span>
        </span>
      </a>

      <div
        class="grid grid-cols-[var(--inner-cols)] items-start gap-x-4 gap-y-8 lg:grid-cols-[var(--inner-cols-lg)]"
        [style.--inner-cols]="layout().inner"
        [style.--inner-cols-lg]="layout().innerLg"
      >
        @for (product of shown(); track product.id) {
          <app-product-card [product]="product" [square]="true" />
        }
      </div>
    </section>
  `,
})
export class EventShowcaseComponent {
  readonly event = input.required<EventSummary>();
  readonly products = input.required<Product[]>();

  /** At most four products: more would outgrow the block. */
  protected readonly shown = computed(() => this.products().slice(0, 4));

  /**
   * Grid templates per product count. `outer` splits tile vs. products on large screens;
   * `inner` / `innerLg` are the product columns on small / large screens.
   */
  protected readonly layout = computed(() => {
    switch (this.shown().length) {
      case 1:
        return { outer: 'minmax(0,2fr) minmax(0,1fr)', inner: 'minmax(0,1fr)', innerLg: 'minmax(0,1fr)' };
      case 2:
        return {
          outer: 'minmax(0,1fr) minmax(0,1fr)',
          inner: 'repeat(2,minmax(0,1fr))',
          innerLg: 'repeat(2,minmax(0,1fr))',
        };
      case 3:
        return {
          outer: 'minmax(0,2fr) minmax(0,3fr)',
          inner: 'repeat(2,minmax(0,1fr))',
          innerLg: 'repeat(3,minmax(0,1fr))',
        };
      default:
        return {
          outer: 'minmax(0,1fr) minmax(0,1fr)',
          inner: 'repeat(2,minmax(0,1fr))',
          innerLg: 'repeat(2,minmax(0,1fr))',
        };
    }
  });
}

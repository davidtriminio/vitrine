import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../../core/i18n/t-pipe';
import { SafeImageComponent } from '../../../shared/ui/safe-image/safe-image';
import { Product } from '../../catalog/domain/catalog-models';
import { ProductCardComponent } from '../../catalog/ui/product-card';
import { EventSummary } from '../domain/event-models';

/**
 * Home-page section for one event: a large cover tile with the event name and a solid
 * "Ver evento" button on one side, and a grid of its products on the other. All corners are
 * square. Presentational: the parent supplies the event and its first products.
 */
@Component({
  selector: 'app-event-showcase',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SafeImageComponent, ProductCardComponent, TPipe],
  template: `
    <section class="grid gap-4 lg:grid-cols-2" [attr.aria-label]="event().name">
      <a
        [routerLink]="['/eventos', event().slug]"
        class="group relative block min-h-[22rem] overflow-hidden bg-primary/40 lg:min-h-full"
      >
        @if (event().coverImageUrl) {
          <app-safe-image
            [src]="event().coverImageUrl"
            [alt]="event().name"
            [compact]="true"
            fit="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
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

      <div class="grid grid-cols-2 gap-x-4 gap-y-8">
        @for (product of products(); track product.id) {
          <app-product-card [product]="product" [square]="true" />
        }
      </div>
    </section>
  `,
})
export class EventShowcaseComponent {
  readonly event = input.required<EventSummary>();
  readonly products = input.required<Product[]>();
}

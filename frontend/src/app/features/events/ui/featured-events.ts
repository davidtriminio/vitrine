import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Product } from '../../catalog/domain/catalog-models';
import { EventsStore } from '../application/events-store';
import { EventRepository } from '../infrastructure/event-repository';
import { EventShowcaseComponent } from './event-showcase';

const HOME_PRODUCTS_PER_EVENT = 4;

/**
 * Events marked "show on home", each as a showcase section. Loads the first products of
 * every featured event once; an event whose products fail to load is simply skipped.
 */
@Component({
  selector: 'app-featured-events',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EventShowcaseComponent],
  template: `
    @for (event of featured(); track event.id) {
      @if (productsByEvent()[event.id]; as products) {
        @if (products.length > 0) {
          <div class="mb-10">
            <app-event-showcase [event]="event" [products]="products" />
          </div>
        }
      }
    }
  `,
})
export class FeaturedEventsComponent {
  private readonly store = inject(EventsStore);
  private readonly repository = inject(EventRepository);

  protected readonly featured = computed(() => this.store.events().filter((e) => e.showOnHome));
  protected readonly productsByEvent = signal<Record<string, Product[]>>({});

  constructor() {
    effect(() => {
      for (const event of this.featured()) {
        if (this.productsByEvent()[event.id]) {
          continue;
        }
        this.repository.getProductsByEvent(event.id, 1, HOME_PRODUCTS_PER_EVENT).subscribe({
          next: (paged) => this.productsByEvent.update((current) => ({ ...current, [event.id]: paged.items })),
          error: () => this.productsByEvent.update((current) => ({ ...current, [event.id]: [] })),
        });
      }
    });
  }
}

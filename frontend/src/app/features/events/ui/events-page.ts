import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../../core/i18n/t-pipe';
import { SafeImageComponent } from '../../../shared/ui/safe-image/safe-image';
import { EventsStore } from '../application/events-store';

/** Public list of events (occasions); each card leads to the products of that event. */
@Component({
  selector: 'app-events-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SafeImageComponent, TPipe],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header class="text-center">
        <h1 class="text-4xl uppercase tracking-[0.12em] text-fg sm:text-5xl">{{ 'events.title' | t }}</h1>
        <p class="mt-3 text-xs font-medium uppercase tracking-[0.2em] text-fg-muted">
          {{ 'events.subtitle' | t }}
        </p>
      </header>

      <div class="mt-10">
        @if (store.loading()) {
          <!-- Reserves the grid's space while loading. -->
          <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (skeleton of skeletons; track $index) {
              <div class="aspect-[4/3] animate-pulse rounded-2xl bg-surface-2"></div>
            }
          </div>
        } @else if (store.events().length === 0) {
          <div class="rounded-2xl border border-muted bg-surface-2 p-10 text-center">
            <p class="text-sm text-fg-muted">{{ 'events.empty' | t }}</p>
          </div>
        } @else {
          <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (event of store.events(); track event.id) {
              <a
                [routerLink]="['/eventos', event.slug]"
                class="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-surface-2"
              >
                <app-safe-image
                  [src]="event.coverImageUrl"
                  [alt]="event.name"
                  fit="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <span class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent"></span>
                <span class="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span class="block font-serif text-3xl uppercase tracking-[0.1em]">{{ event.name }}</span>
                  <span class="mt-1 block text-xs font-medium uppercase tracking-[0.18em] text-white/85">
                    {{ (event.productCount === 1 ? 'events.product' : 'events.products') | t: { count: event.productCount } }}
                  </span>
                </span>
              </a>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class EventsPage implements OnInit {
  protected readonly store = inject(EventsStore);
  protected readonly skeletons = Array.from({ length: 6 });

  ngOnInit(): void {
    // Always refresh here so the page reflects changes made in the admin.
    this.store.load(true);
  }
}

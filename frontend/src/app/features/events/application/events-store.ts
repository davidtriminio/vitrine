import { Injectable, inject, signal } from '@angular/core';
import { EventSummary } from '../domain/event-models';
import { EventRepository } from '../infrastructure/event-repository';

/**
 * Active events with products, loaded once for the whole storefront. The header shows the
 * "Eventos" link only when there is at least one, so an empty section never appears.
 */
@Injectable({ providedIn: 'root' })
export class EventsStore {
  private readonly repository = inject(EventRepository);

  private readonly eventsSignal = signal<EventSummary[]>([]);
  private readonly loadingSignal = signal(true);
  private loaded = false;

  readonly events = this.eventsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  /** Loads once; pass `force` to refresh (e.g. when opening the events page). */
  load(force = false): void {
    if (this.loaded && !force) {
      return;
    }
    this.loaded = true;
    this.repository.getEvents().subscribe({
      next: (events) => {
        this.eventsSignal.set(events);
        this.loadingSignal.set(false);
      },
      error: () => {
        this.eventsSignal.set([]);
        this.loadingSignal.set(false);
      },
    });
  }
}

import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { EventSummary } from '../domain/event-models';
import { EventRepository } from '../infrastructure/event-repository';
import { EventsStore } from './events-store';

const EVENT: EventSummary = {
  id: 'e1',
  name: 'Graduaciones',
  slug: 'graduaciones',
  description: '',
  coverImageUrl: null,
  showOnHome: false,
  productCount: 2,
};

function setup(getEvents: () => ReturnType<EventRepository['getEvents']>) {
  const spy = vi.fn(getEvents);
  TestBed.configureTestingModule({
    providers: [{ provide: EventRepository, useValue: { getEvents: spy } }],
  });
  return { store: TestBed.inject(EventsStore), spy };
}

describe('EventsStore', () => {
  it('starts loading and exposes the events once they arrive', () => {
    const { store } = setup(() => of([EVENT]));
    expect(store.loading()).toBe(true);

    store.load();

    expect(store.events()).toEqual([EVENT]);
    expect(store.loading()).toBe(false);
  });

  it('loads only once unless forced', () => {
    const { store, spy } = setup(() => of([EVENT]));

    store.load();
    store.load();
    expect(spy).toHaveBeenCalledTimes(1);

    store.load(true);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('falls back to no events when the request fails', () => {
    const { store } = setup(() => throwError(() => new Error('down')));

    store.load();

    expect(store.events()).toEqual([]);
    expect(store.loading()).toBe(false);
  });
});

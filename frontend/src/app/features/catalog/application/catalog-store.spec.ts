import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { CatalogRepository } from '../infrastructure/catalog-repository';
import { CatalogStore } from './catalog-store';

function createStore(): CatalogStore {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: CatalogRepository,
        useValue: {
          getProducts: () => of({ items: [], page: 1, pageSize: 12, totalItems: 0, totalPages: 1 }),
          getCategories: () =>
            of([
              { id: 'a', name: 'Con productos', slug: 'a', productCount: 3 },
              { id: 'b', name: 'Vacía', slug: 'b', productCount: 0 },
              { id: 'c', name: 'Sin dato', slug: 'c', productCount: null },
            ]),
          getActiveOffers: () => of([]),
        },
      },
    ],
  });
  return TestBed.inject(CatalogStore);
}

describe('CatalogStore', () => {
  it('leaves the offers tab when a category is selected', () => {
    const store = createStore();

    store.toggleOnlyOffer();
    expect(store.filters().onlyOnOffer).toBe(true);

    store.setCategory('cat-1');
    expect(store.filters().onlyOnOffer).toBe(false);
    expect(store.filters().categoryId).toBe('cat-1');
  });

  it('leaves the offers tab when "all" is selected', () => {
    const store = createStore();

    store.toggleOnlyOffer();
    store.setCategory(null);

    expect(store.filters().onlyOnOffer).toBe(false);
    expect(store.filters().categoryId).toBeNull();
  });

  it('clears the category when the offers tab is turned on', () => {
    const store = createStore();

    store.setCategory('cat-1');
    store.toggleOnlyOffer();

    expect(store.filters().onlyOnOffer).toBe(true);
    expect(store.filters().categoryId).toBeNull();
  });

  it('hides empty categories from the storefront menu', () => {
    const store = createStore();

    store.loadReferenceData();

    expect(store.categories().map((c) => c.id)).toEqual(['a', 'c']);
  });
});

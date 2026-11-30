import { Injectable, computed, inject, signal } from '@angular/core';
import { AppError } from '../../../core/errors/app-error';
import {
  Category,
  CatalogFilters,
  OfferBanner,
  Product,
  ProductSort,
} from '../domain/catalog-models';
import { CatalogRepository } from '../infrastructure/catalog-repository';

const INITIAL_FILTERS: CatalogFilters = {
  search: '',
  categoryId: null,
  onlyOnOffer: false,
  sort: 'IdAsc',
  page: 1,
};

/** Signals-based store for the public catalog screen. */
@Injectable({ providedIn: 'root' })
export class CatalogStore {
  private readonly repository = inject(CatalogRepository);

  private readonly filtersSignal = signal<CatalogFilters>(INITIAL_FILTERS);
  private readonly productsSignal = signal<Product[]>([]);
  private readonly categoriesSignal = signal<Category[]>([]);
  private readonly offersSignal = signal<OfferBanner[]>([]);
  private readonly offersLoadingSignal = signal<boolean>(true);
  private readonly totalPagesSignal = signal<number>(1);
  private readonly totalItemsSignal = signal<number>(0);
  private readonly loadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<AppError | null>(null);

  readonly filters = this.filtersSignal.asReadonly();
  readonly products = this.productsSignal.asReadonly();
  readonly categories = this.categoriesSignal.asReadonly();
  readonly offers = this.offersSignal.asReadonly();
  /** True until the first offers response, so the page can reserve the banner's space. */
  readonly offersLoading = this.offersLoadingSignal.asReadonly();
  readonly totalPages = this.totalPagesSignal.asReadonly();
  readonly totalItems = this.totalItemsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly isEmpty = computed(() => !this.loading() && this.products().length === 0);

  /** True when any narrowing filter (search/category/only-offer) is active. */
  readonly hasActiveFilters = computed(() => {
    const f = this.filtersSignal();
    return f.search.trim().length > 0 || f.categoryId !== null || f.onlyOnOffer;
  });

  loadReferenceData(): void {
    this.repository.getCategories().subscribe({
      // The storefront menu hides categories with nothing to show (unknown counts stay visible).
      next: (categories) =>
        this.categoriesSignal.set(categories.filter((c) => (c.productCount ?? 1) > 0)),
      error: () => this.categoriesSignal.set([]),
    });
    this.repository.getActiveOffers().subscribe({
      next: (offers) => {
        this.offersSignal.set(offers);
        this.offersLoadingSignal.set(false);
      },
      error: () => {
        this.offersSignal.set([]);
        this.offersLoadingSignal.set(false);
      },
    });
  }

  loadProducts(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    this.repository.getProducts(this.filtersSignal()).subscribe({
      next: (paged) => {
        this.productsSignal.set(paged.items);
        this.totalPagesSignal.set(paged.totalPages);
        this.totalItemsSignal.set(paged.totalItems);
        this.loadingSignal.set(false);
      },
      error: (error: AppError) => {
        this.errorSignal.set(error);
        this.loadingSignal.set(false);
      },
    });
  }

  setSearch(search: string): void {
    this.filtersSignal.update((f) => ({ ...f, search, page: 1 }));
    this.loadProducts();
  }

  /** Category tabs are mutually exclusive with the offers tab, so picking one leaves offers. */
  setCategory(categoryId: string | null): void {
    this.filtersSignal.update((f) => ({ ...f, categoryId, onlyOnOffer: false, page: 1 }));
    this.loadProducts();
  }

  /** Turns the offers tab on (clearing the category) or off (back to all products). */
  toggleOnlyOffer(): void {
    this.filtersSignal.update((f) => {
      const onlyOnOffer = !f.onlyOnOffer;
      return { ...f, onlyOnOffer, categoryId: onlyOnOffer ? null : f.categoryId, page: 1 };
    });
    this.loadProducts();
  }

  setSort(sort: ProductSort): void {
    this.filtersSignal.update((f) => ({ ...f, sort, page: 1 }));
    this.loadProducts();
  }

  /** Resets search, category and only-offer filters (keeps the chosen ordering). */
  clearFilters(): void {
    this.filtersSignal.update((f) => ({
      ...f,
      search: '',
      categoryId: null,
      onlyOnOffer: false,
      page: 1,
    }));
    this.loadProducts();
  }

  setPage(page: number): void {
    this.filtersSignal.update((f) => ({ ...f, page }));
    this.loadProducts();
  }
}

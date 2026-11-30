import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormField, form, maxLength, required } from '@angular/forms/signals';
import { AppError } from '../../../core/errors/app-error';
import { TranslationKey } from '../../../core/i18n/es';
import { TPipe } from '../../../core/i18n/t-pipe';
import { TranslationService } from '../../../core/i18n/translation-service';
import { Category } from '../../catalog/domain/catalog-models';
import { ButtonComponent } from '../../../shared/ui/button/button';
import { CheckboxComponent } from '../../../shared/ui/checkbox/checkbox';
import { PickerComponent, PickerItem } from '../../../shared/ui/picker/picker';
import { slugify } from '../../../shared/util/slugify';
import { AdminRepository } from '../infrastructure/admin-repository';
import { EventWriteRequest } from '../infrastructure/event-admin';
import { ImageInputComponent } from './image-input';

interface EventFormModel {
  name: string;
  slug: string;
  description: string;
  coverImageUrl: string;
  isActive: boolean;
  showOnHome: boolean;
  categoryIds: string[];
  productIds: string[];
}

interface ProductPick {
  id: string;
  name: string;
}

const PRODUCT_PICK_PAGE_SIZE = 8;

const ERROR_KEYS: Record<string, TranslationKey> = {
  'event.slug_exists': 'admin.event.error.slugExists',
};

/** Create / edit an event: its name, cover, description and the products ("ramos") it groups. */
@Component({
  selector: 'app-event-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FormField,
    ButtonComponent,
    CheckboxComponent,
    ImageInputComponent,
    PickerComponent,
    TPipe,
  ],
  template: `
    <div class="mx-auto max-w-2xl px-4 py-6">
      <h1 class="text-2xl font-bold text-fg">
        {{ (isEdit() ? 'admin.editEvent' : 'admin.newEvent') | t }}
      </h1>

      <div class="mt-6 space-y-5">
        <div>
          <label for="name" class="text-sm font-medium text-fg">{{ 'admin.name' | t }} *</label>
          <input
            id="name"
            [formField]="eventForm.name"
            (input)="onNameInput($event)"
            [placeholder]="'admin.event.namePlaceholder' | t"
            [class]="inputClass"
          />
        </div>

        <div>
          <label for="slug" class="text-sm font-medium text-fg">{{ 'admin.slug' | t }} *</label>
          <input
            id="slug"
            [formField]="eventForm.slug"
            (input)="slugTouched = true"
            [class]="inputClass"
          />
          <p class="mt-1 text-xs text-fg-muted">{{ 'admin.event.slugHint' | t }}</p>
        </div>

        <div>
          <label for="description" class="text-sm font-medium text-fg">{{ 'admin.event.description' | t }}</label>
          <textarea
            id="description"
            rows="3"
            [formField]="eventForm.description"
            [class]="inputClass"
          ></textarea>
        </div>

        <app-image-input
          [label]="'admin.event.cover' | t"
          [value]="eventForm.coverImageUrl().value()"
          (valueChange)="setCover($event)"
        />

        <!-- What the event shows: whole categories and/or specific products ("ramos"). -->
        <fieldset class="space-y-5 rounded-lg border border-muted p-4">
          <legend class="px-1 text-sm font-semibold text-fg-muted">{{ 'admin.event.target' | t }}</legend>

          <div>
            <p class="text-sm font-medium text-fg">{{ 'admin.event.categories' | t }}</p>
            <div class="mt-2">
              <app-picker
                [items]="categoryItems()"
                [selected]="selectedCategories()"
                [title]="'admin.event.categories' | t"
                (toggled)="toggleCategory($event)"
              />
            </div>
          </div>

          <div>
          <p class="text-sm font-medium text-fg">{{ 'admin.event.products' | t }}</p>
          <div class="mt-2">
            <app-picker
              [items]="productItems()"
              [previewItems]="previewProductItems()"
              [total]="productTotalItems()"
              [selected]="selectedProducts()"
              [title]="'admin.event.products' | t"
              [searchable]="true"
              [remoteSearch]="true"
              [searchPlaceholder]="'admin.searchProducts' | t"
              [loading]="productLoading()"
              [page]="productPage()"
              [totalPages]="productTotalPages()"
              (toggled)="toggleProduct($event)"
              (searched)="onProductSearch($event)"
              (pageChanged)="goToProductPage($event)"
            />
          </div>
          </div>

          <p class="text-xs text-fg-muted">{{ 'admin.event.targetHint' | t }}</p>
        </fieldset>

        <app-checkbox [switch]="true" [formField]="eventForm.isActive">
          {{ 'admin.active' | t }}
        </app-checkbox>

        <div>
          <app-checkbox [switch]="true" [formField]="eventForm.showOnHome">
            {{ 'admin.event.showOnHome' | t }}
          </app-checkbox>
          <p class="mt-1 text-xs text-fg-muted">{{ 'admin.event.showOnHomeHint' | t }}</p>
        </div>

        @if (errorMessage()) {
          <p class="text-sm text-danger" role="alert">{{ errorMessage() }}</p>
        }

        <div class="flex gap-2 pt-2">
          <app-button [loading]="submitting()" [disabled]="eventForm().invalid()" (click)="submit()">
            {{ 'admin.save' | t }}
          </app-button>
          <a
            routerLink="/admin/eventos"
            class="inline-flex cursor-pointer items-center rounded-md border border-muted px-4 py-2.5 text-sm text-fg-muted hover:text-fg"
          >
            {{ 'admin.cancel' | t }}
          </a>
        </div>
      </div>
    </div>
  `,
})
export class EventFormPage implements OnInit {
  private readonly repository = inject(AdminRepository);
  private readonly router = inject(Router);
  private readonly translations = inject(TranslationService);

  /** Route param `:id` (absent when creating). */
  readonly id = input<string>();

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly inputClass =
    'mt-1 w-full rounded-md border border-muted bg-surface-2 px-3 py-2.5 text-sm text-fg focus-visible:border-primary-strong';

  // Stops deriving the slug from the name once the admin edits it by hand.
  protected slugTouched = false;

  private readonly model = signal<EventFormModel>({
    name: '',
    slug: '',
    description: '',
    coverImageUrl: '',
    isActive: true,
    showOnHome: false,
    categoryIds: [],
    productIds: [],
  });

  protected readonly eventForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 120);
    required(path.slug);
    maxLength(path.slug, 140);
    maxLength(path.description, 2000);
  });

  // ---- category picker (few items, filtered locally) ----
  private readonly categories = signal<Category[]>([]);
  protected readonly categoryItems = computed<PickerItem[]>(() =>
    this.categories().map((c) => ({ id: c.id, label: c.name })),
  );
  protected readonly selectedCategories = computed<PickerItem[]>(() => {
    const ids = this.model().categoryIds;
    return this.categoryItems().filter((item) => ids.includes(item.id));
  });

  // ---- product picker (remote search + paging; names cached across pages) ----
  private readonly products = signal<ProductPick[]>([]);
  private readonly firstPageProducts = signal<ProductPick[]>([]);
  private readonly knownProducts = signal<Record<string, ProductPick>>({});
  protected readonly productSearch = signal('');
  protected readonly productPage = signal(1);
  protected readonly productTotalPages = signal(1);
  protected readonly productTotalItems = signal(0);
  protected readonly productLoading = signal(false);

  protected readonly productItems = computed<PickerItem[]>(() =>
    this.products().map((p) => ({ id: p.id, label: p.name })),
  );
  protected readonly previewProductItems = computed<PickerItem[]>(() =>
    this.firstPageProducts().map((p) => ({ id: p.id, label: p.name })),
  );
  protected readonly selectedProducts = computed<PickerItem[]>(() => {
    const known = this.knownProducts();
    return this.model().productIds.map((id) => ({ id, label: known[id]?.name ?? '…' }));
  });

  ngOnInit(): void {
    this.loadProducts();
    this.repository.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });

    const editId = this.id();
    if (editId) {
      this.slugTouched = true;
      this.repository.getEvent(editId).subscribe({
        next: (event) => {
          this.resolveProductNames(event.productIds);
          this.model.set({
            name: event.name,
            slug: event.slug,
            description: event.description,
            coverImageUrl: event.coverImageUrl ?? '',
            isActive: event.isActive,
            showOnHome: event.showOnHome,
            categoryIds: event.categoryIds,
            productIds: event.productIds,
          });
        },
        error: (error: AppError) => this.errorMessage.set(error.title),
      });
    }
  }

  protected onNameInput(event: Event): void {
    if (this.slugTouched) {
      return;
    }
    const name = (event.target as HTMLInputElement).value;
    this.model.update((m) => ({ ...m, slug: slugify(name) }));
  }

  protected setCover(url: string): void {
    this.model.update((m) => ({ ...m, coverImageUrl: url }));
  }

  protected toggleCategory(id: string): void {
    this.model.update((m) => ({
      ...m,
      categoryIds: m.categoryIds.includes(id) ? m.categoryIds.filter((x) => x !== id) : [...m.categoryIds, id],
    }));
  }

  protected toggleProduct(id: string): void {
    this.model.update((m) => ({
      ...m,
      productIds: m.productIds.includes(id) ? m.productIds.filter((x) => x !== id) : [...m.productIds, id],
    }));
  }

  protected onProductSearch(text: string): void {
    this.productSearch.set(text);
    this.productPage.set(1);
    this.loadProducts();
  }

  protected goToProductPage(page: number): void {
    if (page >= 1 && page <= this.productTotalPages()) {
      this.productPage.set(page);
      this.loadProducts();
    }
  }

  private loadProducts(): void {
    this.productLoading.set(true);
    this.repository
      .getProducts(this.productPage(), this.productSearch(), PRODUCT_PICK_PAGE_SIZE)
      .subscribe({
        next: (paged) => {
          const picks = paged.items.map((p) => ({ id: p.id, name: p.name }));
          this.products.set(picks);
          this.productTotalPages.set(Math.max(1, paged.totalPages));
          if (this.productPage() === 1 && !this.productSearch().trim()) {
            this.firstPageProducts.set(picks);
            this.productTotalItems.set(paged.totalItems);
          }
          this.knownProducts.update((known) => ({
            ...known,
            ...Object.fromEntries(picks.map((pick) => [pick.id, pick])),
          }));
          this.productLoading.set(false);
        },
        error: () => {
          this.products.set([]);
          this.productLoading.set(false);
        },
      });
  }

  /** Names for products chosen earlier that are not on the loaded page. */
  private resolveProductNames(ids: string[]): void {
    for (const id of ids) {
      if (this.knownProducts()[id]) {
        continue;
      }
      this.repository.getProduct(id).subscribe({
        next: (p) => this.knownProducts.update((known) => ({ ...known, [id]: { id, name: p.name } })),
        error: () => undefined,
      });
    }
  }

  protected submit(): void {
    if (this.eventForm().invalid()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const values = this.model();
    const request: EventWriteRequest = {
      name: values.name.trim(),
      slug: values.slug.trim(),
      description: values.description.trim(),
      coverImageUrl: values.coverImageUrl.trim() || null,
      isActive: values.isActive,
      showOnHome: values.showOnHome,
      categoryIds: values.categoryIds,
      productIds: values.productIds,
    };

    const editId = this.id();
    const request$ = editId
      ? this.repository.updateEvent(editId, request)
      : this.repository.createEvent(request);

    request$.subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/admin/eventos']);
      },
      error: (error: AppError) => {
        this.submitting.set(false);
        const key = (error.code && ERROR_KEYS[error.code]) || 'admin.event.error.generic';
        this.errorMessage.set(this.translations.t(key));
      },
    });
  }
}

import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormField, form, required } from '@angular/forms/signals';
import { AppError } from '../../../core/errors/app-error';
import { TPipe } from '../../../core/i18n/t-pipe';
import { TranslationService } from '../../../core/i18n/translation-service';
import { CheckboxComponent } from '../../../shared/ui/checkbox/checkbox';
import { ColorInputComponent } from '../../../shared/ui/color-input/color-input';
import { DatetimeInputComponent } from '../../../shared/ui/datetime-input/datetime-input';
import { NumberInputComponent } from '../../../shared/ui/number-input/number-input';
import { SelectComponent, SelectOption } from '../../../shared/ui/select/select';
import { PickerComponent, PickerItem } from '../../../shared/ui/picker/picker';
import { ButtonComponent } from '../../../shared/ui/button/button';
import { OfferIconComponent, OFFER_ICONS } from '../../../shared/ui/offer-icon/offer-icon';
import { Category } from '../../catalog/domain/catalog-models';
import { AdminRepository } from '../infrastructure/admin-repository';
import { OfferWriteRequest } from '../infrastructure/offer-admin';
import { ImageInputComponent } from './image-input';

interface ProductPick {
  id: string;
  name: string;
  image: string | null;
}

const PRODUCT_PICK_PAGE_SIZE = 8;

interface OfferFormModel {
  name: string;
  discountType: string;
  value: number;
  categoryIds: string[];
  productIds: string[];
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  iconName: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerBackgroundColor: string;
  bannerImageUrl: string;
  detailBackgroundImageUrl: string;
  detailBackgroundImageOpacity: number;
}

/** Converts an ISO instant to the value a datetime-local input expects. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number): string => `${n}`.padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultModel(): OfferFormModel {
  const now = new Date();
  const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    name: '',
    discountType: 'Percentage',
    value: 10,
    categoryIds: [],
    productIds: [],
    startsAt: toLocalInput(now.toISOString()),
    endsAt: toLocalInput(end.toISOString()),
    isActive: true,
    iconName: '',
    bannerTitle: '',
    bannerSubtitle: '',
    bannerBackgroundColor: '',
    bannerImageUrl: '',
    detailBackgroundImageUrl: '',
    detailBackgroundImageOpacity: 15,
  };
}

@Component({
  selector: 'app-offer-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormField, ButtonComponent, ImageInputComponent, OfferIconComponent, SelectComponent, NumberInputComponent, CheckboxComponent, DatetimeInputComponent, ColorInputComponent, PickerComponent, TPipe],
  template: `
    <div class="mx-auto max-w-2xl px-4 py-6">
      <h1 class="text-2xl font-bold text-fg">
        {{ (isEdit() ? 'admin.editOffer' : 'admin.newOffer') | t }}
      </h1>

      <div class="mt-6 space-y-4">
        <div>
          <label for="name" class="text-sm font-medium text-fg">{{ 'admin.offerName' | t }}</label>
          <input id="name" [formField]="offerForm.name" [class]="inputClass" />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="discountType" class="text-sm font-medium text-fg">
              {{ 'admin.discountType' | t }}
            </label>
            <div class="mt-1">
              <app-select
                inputId="discountType"
                [formField]="offerForm.discountType"
                [options]="discountOptions()"
              />
            </div>
          </div>
          <div>
            <label for="value" class="text-sm font-medium text-fg">{{ 'admin.value' | t }}</label>
            <div class="mt-1">
              <app-number-input inputId="value" [formField]="offerForm.value" [step]="5" />
            </div>
          </div>
        </div>

        <!-- Targets: whole categories and/or specific products ("ramos"). -->
        <fieldset class="rounded-lg border border-muted p-4">
          <legend class="px-1 text-sm font-semibold text-fg-muted">{{ 'admin.target' | t }}</legend>

          <div class="space-y-5">
            <div>
              <p class="text-sm font-medium text-fg">{{ 'admin.targetCategories' | t }}</p>
              <div class="mt-2">
                <app-picker
                  [items]="categoryItems()"
                  [selected]="selectedCategories()"
                  [title]="'admin.targetCategories' | t"
                  (toggled)="toggleCategory($event)"
                />
              </div>
            </div>

            <div>
              <p class="text-sm font-medium text-fg">{{ 'admin.targetProducts' | t }}</p>
              <div class="mt-2">
                <app-picker
                  [items]="productItems()"
                  [previewItems]="previewProductItems()"
                  [total]="productTotalItems()"
                  [selected]="selectedProducts()"
                  [title]="'admin.targetProducts' | t"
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
          </div>

          @if (!hasTarget()) {
            <p class="mt-2 text-xs text-danger">{{ 'admin.targetRequired' | t }}</p>
          }
        </fieldset>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="startsAt" class="text-sm font-medium text-fg">{{ 'admin.startsAt' | t }}</label>
            <div class="mt-1">
              <app-datetime-input inputId="startsAt" [formField]="offerForm.startsAt" />
            </div>
          </div>
          <div>
            <label for="endsAt" class="text-sm font-medium text-fg">{{ 'admin.endsAt' | t }}</label>
            <div class="mt-1">
              <app-datetime-input inputId="endsAt" [formField]="offerForm.endsAt" />
            </div>
          </div>
        </div>

        <fieldset class="rounded-lg border border-muted p-4">
          <legend class="px-1 text-sm font-semibold text-fg-muted">Banner</legend>
          <div class="space-y-4">
            <div>
              <p class="text-sm font-medium text-fg">{{ 'admin.offerIcon' | t }}</p>
              <div class="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="setIcon('')"
                  [class]="iconButtonClass(model().iconName === '')"
                  [attr.aria-label]="'admin.iconNone' | t"
                >
                  ✕
                </button>
                @for (icon of icons; track icon) {
                  <button
                    type="button"
                    (click)="setIcon(icon)"
                    [class]="iconButtonClass(model().iconName === icon)"
                    [attr.aria-label]="icon"
                  >
                    <app-offer-icon [name]="icon" [size]="18" />
                  </button>
                }
              </div>
            </div>

            <div>
              <label for="bannerTitle" class="text-sm font-medium text-fg">
                {{ 'admin.bannerTitle' | t }}
              </label>
              <input id="bannerTitle" [formField]="offerForm.bannerTitle" [class]="inputClass" />
            </div>
            <div>
              <label for="bannerSubtitle" class="text-sm font-medium text-fg">
                {{ 'admin.bannerSubtitle' | t }}
              </label>
              <input id="bannerSubtitle" [formField]="offerForm.bannerSubtitle" [class]="inputClass" />
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="bannerColor" class="text-sm font-medium text-fg">
                  {{ 'admin.bannerColor' | t }}
                </label>
                <div class="mt-1">
                  <app-color-input inputId="bannerColor" [formField]="offerForm.bannerBackgroundColor" />
                </div>
              </div>
              <app-image-input
                [label]="'admin.bannerImage' | t"
                [value]="offerForm.bannerImageUrl().value()"
                (valueChange)="setBannerImage($event)"
              />
            </div>

            <!-- Second image: distinct background for the offer detail page, tiled as a
                 translucent pattern so the detail view feels different from the home. -->
            <div class="rounded-md border border-dashed border-muted p-3">
              <app-image-input
                [label]="'admin.detailBackgroundImage' | t"
                [value]="offerForm.detailBackgroundImageUrl().value()"
                (valueChange)="setDetailBackgroundImage($event)"
              />
              <p class="mt-1 text-xs text-fg-muted">{{ 'admin.detailBackgroundHint' | t }}</p>

              @if (model().detailBackgroundImageUrl.trim()) {
                <div class="mt-3">
                  <div class="flex items-center justify-between">
                    <label for="detailBgOpacity" class="text-sm font-medium text-fg">
                      {{ 'admin.detailBackgroundOpacity' | t }}
                    </label>
                    <span class="text-sm tabular-nums text-fg-muted">
                      {{ model().detailBackgroundImageOpacity }}%
                    </span>
                  </div>
                  <input
                    id="detailBgOpacity"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    class="mt-2 w-full cursor-pointer accent-primary-strong"
                    [value]="model().detailBackgroundImageOpacity"
                    (input)="setDetailBackgroundOpacity($event)"
                  />
                </div>
              }
            </div>
          </div>
        </fieldset>

        <app-checkbox [switch]="true" [formField]="offerForm.isActive">
          {{ 'admin.active' | t }}
        </app-checkbox>

        @if (errorMessage()) {
          <p class="text-sm text-danger">{{ errorMessage() }}</p>
        }

        <div class="flex gap-2">
          <app-button [loading]="submitting()" [disabled]="offerForm().invalid() || !hasTarget()" (click)="submit()">
            {{ 'admin.save' | t }}
          </app-button>
          <a
            routerLink="/admin/ofertas"
            class="inline-flex cursor-pointer items-center rounded-md border border-muted px-4 py-2.5 text-sm text-fg-muted hover:text-fg"
          >
            {{ 'admin.cancel' | t }}
          </a>
        </div>
      </div>
    </div>
  `,
})
export class OfferFormPage implements OnInit {
  private readonly repository = inject(AdminRepository);
  private readonly router = inject(Router);
  private readonly translations = inject(TranslationService);

  readonly id = input<string>();

  protected readonly discountOptions = computed<SelectOption[]>(() => [
    { value: 'Percentage', label: this.translations.t('admin.discountPercentage') },
    { value: 'FixedAmount', label: this.translations.t('admin.discountFixed') },
  ]);

  protected readonly icons = OFFER_ICONS;
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly inputClass =
    'mt-1 w-full rounded-md border border-muted bg-surface-2 px-3 py-2.5 text-sm text-fg focus-visible:border-primary-strong';

  protected readonly categories = signal<Category[]>([]);
  protected readonly products = signal<ProductPick[]>([]);
  protected readonly productSearch = signal('');
  protected readonly productPage = signal(1);
  protected readonly productTotalPages = signal(1);
  protected readonly productLoading = signal(false);
  // Names of every product seen so far, so chips keep their label across pages/searches.
  private readonly knownProducts = signal<Record<string, ProductPick>>({});
  protected readonly categoryItems = computed<PickerItem[]>(() =>
    this.categories().map((category) => ({ id: category.id, label: category.name })),
  );
  protected readonly selectedCategories = computed<PickerItem[]>(() => {
    const ids = this.model().categoryIds;
    return this.categoryItems().filter((item) => ids.includes(item.id));
  });
  // First page with no search: keeps the inline pills stable while the modal searches/pages.
  private readonly firstPageProducts = signal<ProductPick[]>([]);
  protected readonly productTotalItems = signal(0);
  protected readonly previewProductItems = computed<PickerItem[]>(() =>
    this.firstPageProducts().map((p) => ({ id: p.id, label: p.name })),
  );
  protected readonly productItems = computed<PickerItem[]>(() =>
    this.products().map((p) => ({ id: p.id, label: p.name, image: p.image })),
  );
  protected readonly selectedProducts = computed<PickerItem[]>(() => {
    const known = this.knownProducts();
    return this.model().productIds.map((id) => ({
      id,
      label: known[id]?.name ?? '…',
    }));
  });

  protected readonly model = signal<OfferFormModel>(defaultModel());
  protected readonly offerForm = form(this.model, (path) => {
    required(path.name);
  });

  protected readonly hasTarget = computed(
    () => this.model().categoryIds.length > 0 || this.model().productIds.length > 0,
  );

  ngOnInit(): void {
    this.repository.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });
    this.loadProducts();

    const editId = this.id();
    if (editId) {
      this.repository.getOffer(editId).subscribe({
        next: (offer) => {
          this.resolveSelectedProductNames(offer.productIds);
          this.model.set({
            name: offer.name,
            discountType: offer.discountType,
            value: offer.value,
            categoryIds: offer.categoryIds,
            productIds: offer.productIds,
            startsAt: toLocalInput(offer.startsAt),
            endsAt: toLocalInput(offer.endsAt),
            isActive: offer.isActive,
            iconName: offer.iconName ?? '',
            bannerTitle: offer.bannerTitle ?? '',
            bannerSubtitle: offer.bannerSubtitle ?? '',
            bannerBackgroundColor: offer.bannerBackgroundColor ?? '',
            bannerImageUrl: offer.bannerImageUrl ?? '',
            detailBackgroundImageUrl: offer.detailBackgroundImageUrl ?? '',
            detailBackgroundImageOpacity:
              offer.detailBackgroundImageOpacity == null
                ? 15
                : Math.round(offer.detailBackgroundImageOpacity * 100),
          });
        },
        error: (error: AppError) => this.errorMessage.set(error.title),
      });
    }
  }

  /** Resolves names for products chosen earlier that are not on the loaded page. */
  private resolveSelectedProductNames(ids: string[]): void {
    for (const id of ids) {
      if (this.knownProducts()[id]) {
        continue;
      }
      this.repository.getProduct(id).subscribe({
        next: (p) =>
          this.knownProducts.update((known) => ({
            ...known,
            [id]: { id, name: p.name, image: p.images[0]?.url ?? null },
          })),
        error: () => undefined,
      });
    }
  }

  loadProducts(): void {
    this.productLoading.set(true);
    this.repository
      .getProducts(this.productPage(), this.productSearch(), PRODUCT_PICK_PAGE_SIZE)
      .subscribe({
        next: (paged) => {
          const picks = paged.items.map((p) => ({ id: p.id, name: p.name, image: p.images[0]?.url ?? null }));
          this.products.set(picks);
          if (this.productPage() === 1 && !this.productSearch().trim()) {
            this.firstPageProducts.set(picks);
            this.productTotalItems.set(paged.totalItems);
          }
          this.knownProducts.update((known) => ({
            ...known,
            ...Object.fromEntries(picks.map((pick) => [pick.id, pick])),
          }));
          this.productTotalPages.set(Math.max(1, paged.totalPages));
          this.productLoading.set(false);
        },
        error: () => {
          this.products.set([]);
          this.productLoading.set(false);
        },
      });
  }

  onProductSearch(text: string): void {
    this.productSearch.set(text);
    this.productPage.set(1);
    this.loadProducts();
  }

  goToProductPage(page: number): void {
    if (page >= 1 && page <= this.productTotalPages()) {
      this.productPage.set(page);
      this.loadProducts();
    }
  }

  protected iconButtonClass(selected: boolean): string {
    return [
      'inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border text-fg',
      selected ? 'border-primary-strong bg-primary/20' : 'border-muted bg-surface-2 hover:bg-muted/40',
    ].join(' ');
  }

  toggleCategory(id: string): void {
    this.model.update((m) => ({ ...m, categoryIds: toggle(m.categoryIds, id) }));
  }

  toggleProduct(id: string): void {
    this.model.update((m) => ({ ...m, productIds: toggle(m.productIds, id) }));
  }

  setIcon(icon: string): void {
    this.model.update((m) => ({ ...m, iconName: icon }));
  }

  setBannerImage(url: string): void {
    this.model.update((current) => ({ ...current, bannerImageUrl: url }));
  }

  setDetailBackgroundImage(url: string): void {
    this.model.update((current) => ({ ...current, detailBackgroundImageUrl: url }));
  }

  setDetailBackgroundOpacity(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.model.update((current) => ({ ...current, detailBackgroundImageOpacity: value }));
  }

  submit(): void {
    if (this.offerForm().invalid() || !this.hasTarget()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const values = this.model();
    const request: OfferWriteRequest = {
      name: values.name,
      discountType: values.discountType,
      value: Number(values.value),
      categoryIds: values.categoryIds,
      productIds: values.productIds,
      startsAt: new Date(values.startsAt).toISOString(),
      endsAt: new Date(values.endsAt).toISOString(),
      isActive: values.isActive,
      iconName: values.iconName.trim() || null,
      bannerTitle: values.bannerTitle.trim() || null,
      bannerSubtitle: values.bannerSubtitle.trim() || null,
      bannerBackgroundColor: values.bannerBackgroundColor.trim() || null,
      bannerImageUrl: values.bannerImageUrl.trim() || null,
      detailBackgroundImageUrl: values.detailBackgroundImageUrl.trim() || null,
      // Opacity only matters with a detail background; persist as a 0..1 fraction.
      detailBackgroundImageOpacity: values.detailBackgroundImageUrl.trim()
        ? values.detailBackgroundImageOpacity / 100
        : null,
    };

    const editId = this.id();
    const request$ = editId
      ? this.repository.updateOffer(editId, request)
      : this.repository.createOffer(request);

    request$.subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/admin/ofertas']);
      },
      error: (error: AppError) => {
        this.submitting.set(false);
        this.errorMessage.set(error.detail ?? error.title);
      },
    });
  }
}

/** Adds or removes an id from a string array (immutably). */
function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

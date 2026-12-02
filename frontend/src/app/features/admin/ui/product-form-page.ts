import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  FormField,
  applyEach,
  form,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  required,
} from '@angular/forms/signals';
import { AppError } from '../../../core/errors/app-error';
import { TranslationKey } from '../../../core/i18n/es';
import { TPipe } from '../../../core/i18n/t-pipe';
import { TranslationService } from '../../../core/i18n/translation-service';
import { ButtonComponent } from '../../../shared/ui/button/button';
import { Category, ProductAttribute } from '../../catalog/domain/catalog-models';
import { AdminRepository, ProductWriteRequest } from '../infrastructure/admin-repository';
import { CheckboxComponent } from '../../../shared/ui/checkbox/checkbox';
import { NumberInputComponent } from '../../../shared/ui/number-input/number-input';
import { SelectComponent, SelectOption } from '../../../shared/ui/select/select';
import { ImageInputComponent } from './image-input';

interface VariantFormModel {
  name: string;
  price: number | null;
}

interface ImageFormModel {
  url: string;
  label: string;
}

interface ProductFormModel {
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  variants: VariantFormModel[];
  images: ImageFormModel[];
  isActive: boolean;
}

const MAX_VARIANTS = 12;
const MAX_IMAGES = 10;

const EMPTY_MODEL: ProductFormModel = {
  name: '',
  sku: '',
  description: '',
  categoryId: '',
  variants: [{ name: '', price: null }],
  images: [{ url: '', label: '' }],
  isActive: true,
};

@Component({
  selector: 'app-product-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FormField,
    ButtonComponent,
    ImageInputComponent,
    SelectComponent,
    NumberInputComponent,
    CheckboxComponent,
    TPipe,
  ],
  template: `
    <div class="mx-auto max-w-2xl px-4 py-6">
      <h1 class="text-2xl font-bold text-fg">
        {{ (isEdit() ? 'admin.editProduct' : 'admin.newProduct') | t }}
      </h1>

      <div class="mt-6 space-y-4">
        <div>
          <label for="name" class="text-sm font-medium text-fg">{{ 'admin.name' | t }} *</label>
          <input id="name" [formField]="productForm.name" [class]="inputClass" />
          @if (errorOf(productForm.name())) {
            <p class="mt-1 text-xs text-danger">{{ errorOf(productForm.name()) }}</p>
          }
        </div>

        <div>
          <label for="sku" class="text-sm font-medium text-fg">{{ 'admin.sku' | t }} *</label>
          <input
            id="sku"
            inputmode="numeric"
            placeholder="001"
            [formField]="productForm.sku"
            [class]="inputClass"
          />
          @if (errorOf(productForm.sku())) {
            <p class="mt-1 text-xs text-danger">{{ errorOf(productForm.sku()) }}</p>
          } @else {
            <p class="mt-1 text-xs text-fg-muted">{{ 'admin.skuHint' | t }}</p>
          }
        </div>

        <fieldset class="rounded-lg border border-muted p-4">
          <legend class="px-1 text-sm font-medium text-fg">{{ 'admin.prices' | t }} *</legend>
          <p class="text-xs text-fg-muted">{{ 'admin.pricesHint' | t }}</p>

          <div class="mt-3 space-y-3">
            @for (variant of productForm.variants; track $index; let i = $index) {
              <div class="flex items-start gap-2">
                <div class="min-w-0 flex-1">
                  @if (i === 0) {
                    <label class="text-xs text-fg-muted" [for]="'variant-name-' + i">
                      {{ 'admin.variantName' | t }}
                    </label>
                  }
                  <input
                    [id]="'variant-name-' + i"
                    [formField]="variant.name"
                    [placeholder]="'admin.variantNamePlaceholder' | t"
                    [class]="inputClass"
                  />
                </div>
                <div class="w-32 shrink-0">
                  @if (i === 0) {
                    <label class="text-xs text-fg-muted" [for]="'variant-price-' + i">
                      {{ 'admin.variantPrice' | t }}
                    </label>
                  }
                  <app-number-input
                    [inputId]="'variant-price-' + i"
                    [formField]="variant.price"
                    [step]="50"
                  />
                  @if (errorOf(variant.price())) {
                    <p class="mt-1 text-xs text-danger">{{ errorOf(variant.price()) }}</p>
                  }
                </div>
                @if (variantCount() > 1) {
                  <button
                    type="button"
                    (click)="removeVariant(i)"
                    class="rounded-md border border-muted px-2 py-2.5 text-xs text-fg-muted hover:text-danger"
                    [class.mt-5]="i === 0"
                  >
                    {{ 'admin.removeVariant' | t }}
                  </button>
                }
              </div>
            }
          </div>

          @if (variantsError(); as message) {
            <p class="mt-2 text-xs text-danger">{{ message }}</p>
          }

          @if (variantCount() < maxVariants) {
            <button
              type="button"
              (click)="addVariant()"
              class="mt-3 rounded-md border border-muted px-3 py-2 text-sm text-fg hover:bg-surface-2"
            >
              + {{ 'admin.addVariant' | t }}
            </button>
          }
        </fieldset>

        <div>
          <label for="category" class="text-sm font-medium text-fg">
            {{ 'admin.category' | t }} *
          </label>
          <div class="mt-1">
            <app-select
              inputId="category"
              [formField]="productForm.categoryId"
              [options]="categoryOptions()"
            />
          </div>
          @if (errorOf(productForm.categoryId())) {
            <p class="mt-1 text-xs text-danger">{{ errorOf(productForm.categoryId()) }}</p>
          }
        </div>

        <div>
          <label for="description" class="text-sm font-medium text-fg">
            {{ 'admin.description' | t }} *
          </label>
          <textarea
            id="description"
            rows="3"
            [formField]="productForm.description"
            [class]="inputClass"
          ></textarea>
          @if (errorOf(productForm.description())) {
            <p class="mt-1 text-xs text-danger">{{ errorOf(productForm.description()) }}</p>
          }
        </div>

        <fieldset class="rounded-lg border border-muted p-4">
          <legend class="px-1 text-sm font-medium text-fg">{{ 'admin.images' | t }} *</legend>
          <p class="text-xs text-fg-muted">{{ 'admin.imagesHint' | t }}</p>

          <div class="mt-3 space-y-4">
            @for (image of model().images; track $index; let i = $index) {
              <div class="rounded-md border border-muted p-3">
                <app-image-input [value]="image.url" (valueChange)="setImageUrl(i, $event)" />
                <label class="mt-2 block text-xs text-fg-muted" [for]="'image-label-' + i">
                  {{ 'admin.imageLabel' | t }}
                </label>
                <input
                  [id]="'image-label-' + i"
                  maxlength="40"
                  [value]="image.label"
                  (input)="setImageLabel(i, $any($event.target).value)"
                  [placeholder]="'admin.imageLabelPlaceholder' | t"
                  [class]="inputClass"
                />
                <div class="mt-2 flex gap-2 text-xs">
                  <button
                    type="button"
                    [disabled]="i === 0"
                    (click)="moveImage(i, -1)"
                    class="rounded-md border border-muted px-2 py-1 text-fg-muted hover:text-fg disabled:opacity-40"
                  >
                    {{ 'admin.imageMoveUp' | t }}
                  </button>
                  <button
                    type="button"
                    [disabled]="i === model().images.length - 1"
                    (click)="moveImage(i, 1)"
                    class="rounded-md border border-muted px-2 py-1 text-fg-muted hover:text-fg disabled:opacity-40"
                  >
                    {{ 'admin.imageMoveDown' | t }}
                  </button>
                  @if (model().images.length > 1) {
                    <button
                      type="button"
                      (click)="removeImage(i)"
                      class="rounded-md border border-muted px-2 py-1 text-fg-muted hover:text-danger"
                    >
                      {{ 'admin.removeVariant' | t }}
                    </button>
                  }
                </div>
              </div>
            }
          </div>

          @if (imagesError(); as message) {
            <p class="mt-2 text-xs text-danger">{{ message }}</p>
          }

          @if (model().images.length < maxImages) {
            <button
              type="button"
              (click)="addImage()"
              class="mt-3 rounded-md border border-muted px-3 py-2 text-sm text-fg hover:bg-surface-2"
            >
              + {{ 'admin.addImage' | t }}
            </button>
          }
        </fieldset>

        <app-checkbox [switch]="true" [formField]="productForm.isActive">
          {{ 'admin.active' | t }}
        </app-checkbox>

        @if (errorMessage()) {
          <p class="text-sm text-danger">{{ errorMessage() }}</p>
        }

        <div class="flex gap-2">
          <app-button
            [loading]="submitting()"
            [disabled]="productForm().invalid() || !!variantsError() || !!imagesError()"
            (click)="submit()"
          >
            {{ 'admin.save' | t }}
          </app-button>
          <a
            routerLink="/admin"
            class="inline-flex items-center rounded-md border border-muted px-4 py-2.5 text-sm text-fg-muted hover:text-fg"
          >
            {{ 'admin.cancel' | t }}
          </a>
        </div>
      </div>
    </div>
  `,
})
export class ProductFormPage implements OnInit {
  private readonly repository = inject(AdminRepository);
  private readonly router = inject(Router);
  private readonly translations = inject(TranslationService);

  readonly id = input<string>();

  protected readonly categories = signal<Category[]>([]);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly inputClass =
    'mt-1 w-full rounded-md border border-muted bg-surface-2 px-3 py-2.5 text-sm text-fg focus-visible:border-primary-strong';

  protected readonly model = signal<ProductFormModel>({ ...EMPTY_MODEL });
  // Preserved from the loaded product so editing basic fields does not wipe them.
  private existingAttributes: ProductAttribute[] = [];

  protected readonly productForm = form(this.model, (path) => {
    required(path.name, { message: 'admin.field.required' });
    maxLength(path.name, 120, { message: 'admin.field.nameMax' });
    required(path.sku, { message: 'admin.field.required' });
    pattern(path.sku, /^\d+$/, { message: 'admin.skuInvalid' });
    required(path.categoryId, { message: 'admin.field.required' });
    applyEach(path.variants, (variant) => {
      maxLength(variant.name, 40, { message: 'admin.field.variantNameMax' });
      required(variant.price, { message: 'admin.field.required' });
      min(variant.price, 0.01, { message: 'admin.field.priceMin' });
      max(variant.price, 9_999_999.99, { message: 'admin.field.priceMax' });
    });
    required(path.description, { message: 'admin.field.required' });
    minLength(path.description, 10, { message: 'admin.field.descriptionMin' });
    maxLength(path.description, 2000, { message: 'admin.field.descriptionMax' });
  });

  protected readonly categoryOptions = computed<SelectOption[]>(() =>
    this.categories().map((category) => ({ value: category.id, label: category.name })),
  );

  protected readonly maxVariants = MAX_VARIANTS;
  protected readonly maxImages = MAX_IMAGES;

  /** At least one photo, and style names unique (case-insensitive). Null when valid. */
  protected readonly imagesError = computed<string | null>(() => {
    const images = this.model().images;
    if (!images.some((image) => image.url.trim())) {
      return this.translations.t('admin.field.imageRequired');
    }
    const labels = images
      .filter((image) => image.url.trim() && image.label.trim())
      .map((image) => image.label.trim().toLowerCase());
    return new Set(labels).size === labels.length
      ? null
      : this.translations.t('admin.imageLabelDuplicate');
  });
  protected readonly variantCount = computed(() => this.model().variants.length);

  /** Cross-field rule: several prices need unique names. Null when valid. */
  protected readonly variantsError = computed<string | null>(() => {
    const variants = this.model().variants;
    if (variants.length < 2) {
      return null;
    }
    const names = variants.map((variant) => variant.name.trim().toLowerCase());
    if (names.some((name) => name.length === 0)) {
      return this.translations.t('admin.variantNameRequired');
    }
    return new Set(names).size === names.length
      ? null
      : this.translations.t('admin.variantNameDuplicate');
  });

  addVariant(): void {
    this.model.update((current) =>
      current.variants.length >= MAX_VARIANTS
        ? current
        : { ...current, variants: [...current.variants, { name: '', price: null }] },
    );
  }

  removeVariant(index: number): void {
    this.model.update((current) =>
      current.variants.length <= 1
        ? current
        : { ...current, variants: current.variants.filter((_, i) => i !== index) },
    );
  }

  /** First validation message of a touched field (message holds an i18n key), or null. */
  protected errorOf(state: {
    touched(): boolean;
    errors(): readonly { message?: string }[];
  }): string | null {
    const message = state.touched() ? state.errors()[0]?.message : undefined;
    return message ? this.translations.t(message as TranslationKey) : null;
  }

  ngOnInit(): void {
    this.repository.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });

    const editId = this.id();
    if (editId) {
      this.repository.getProduct(editId).subscribe({
        next: (product) => {
          this.existingAttributes = product.attributes;
          this.model.set({
            name: product.name,
            sku: product.sku,
            description: product.description,
            categoryId: product.categoryId,
            variants: product.variants.map((variant) => ({
              name: variant.name ?? '',
              price: variant.price.basePrice,
            })),
            images: product.images.length
              ? product.images.map((image) => ({ url: image.url, label: image.label ?? '' }))
              : [{ url: '', label: '' }],
            isActive: product.isActive,
          });
        },
        error: (error: AppError) => this.errorMessage.set(error.title),
      });
    } else {
      // Suggest the next available numeric SKU for new products.
      this.repository.getNextSku().subscribe({
        next: (sku) => this.model.update((current) => ({ ...current, sku })),
        error: () => {
          /* leave SKU empty if the suggestion fails */
        },
      });
    }
  }

  addImage(): void {
    this.model.update((current) =>
      current.images.length >= MAX_IMAGES
        ? current
        : { ...current, images: [...current.images, { url: '', label: '' }] },
    );
  }

  removeImage(index: number): void {
    this.model.update((current) =>
      current.images.length <= 1
        ? current
        : { ...current, images: current.images.filter((_, i) => i !== index) },
    );
  }

  moveImage(index: number, delta: -1 | 1): void {
    this.model.update((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.images.length) {
        return current;
      }
      const images = [...current.images];
      [images[index], images[target]] = [images[target], images[index]];
      return { ...current, images };
    });
  }

  setImageUrl(index: number, url: string): void {
    this.updateImage(index, { url });
  }

  setImageLabel(index: number, label: string): void {
    this.updateImage(index, { label });
  }

  private updateImage(index: number, patch: Partial<ImageFormModel>): void {
    this.model.update((current) => ({
      ...current,
      images: current.images.map((image, i) => (i === index ? { ...image, ...patch } : image)),
    }));
  }

  submit(): void {
    if (this.productForm().invalid() || this.variantsError() || this.imagesError()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const values = this.model();
    const request: ProductWriteRequest = {
      name: values.name,
      sku: values.sku,
      description: values.description,
      categoryId: values.categoryId,
      basePrice: Number(values.variants[0]?.price ?? 0),
      variants: values.variants.map((variant) => ({
        name: variant.name.trim() || null,
        price: Number(variant.price ?? 0),
      })),
      images: values.images
        .filter((image) => image.url.trim())
        .map((image) => ({ url: image.url.trim(), label: image.label.trim() || null })),
      attributes: this.existingAttributes,
      isActive: values.isActive,
    };

    const editId = this.id();
    const request$ = editId
      ? this.repository.updateProduct(editId, request)
      : this.repository.createProduct(request);

    request$.subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/admin']);
      },
      error: (error: AppError) => {
        this.submitting.set(false);
        this.errorMessage.set(error.detail ?? error.title);
      },
    });
  }
}

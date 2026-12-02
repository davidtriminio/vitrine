import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../../core/i18n/t-pipe';
import { SafeImageComponent } from '../../../shared/ui/safe-image/safe-image';
import { BadgeComponent } from '../../../shared/ui/badge/badge';
import { OfferIconComponent } from '../../../shared/ui/offer-icon/offer-icon';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { Product, ProductImage, hasMultiplePrices } from '../domain/catalog-models';

const MAX_VISIBLE_STYLES = 5;

/** Presentational product card: image, name, reference, price (with discount) and offer badge. */
@Component({
  selector: 'app-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SafeImageComponent, BadgeComponent, OfferIconComponent, MoneyPipe, TPipe],
  template: `
    <article class="vibe-card group flex h-full flex-col">
      <a
        [routerLink]="['/producto', product().id]"
        [queryParams]="styleIndex() > 0 ? { style: styleIndex() } : null"
        class="flex cursor-pointer flex-col focus-visible:outline-offset-4"
      >
        <div
          class="relative aspect-[4/5] overflow-hidden bg-surface-2"
          [class.rounded-lg]="!square()"
        >
          <app-safe-image
            [src]="coverImage()?.url"
            [alt]="product().name"
            fit="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          @if (product().price.hasDiscount) {
            <div class="vibe-offer-badge absolute left-3 top-3">
              <app-badge tone="offer">
                @if (product().price.appliedOffer?.iconName; as icon) {
                  <app-offer-icon [name]="icon" [size]="13" />
                }
                {{ 'product.offerBadge' | t }}
              </app-badge>
            </div>
          }
        </div>

        <div class="flex flex-col items-center px-1 pt-4 text-center">
          <h3 class="line-clamp-2 text-[13px] font-medium uppercase leading-snug tracking-[0.12em] text-fg">
            {{ product().name }}
          </h3>
          <p class="mt-1 text-[11px] tabular-nums tracking-wide text-fg-muted">
            {{ 'product.reference' | t: { sku: product().sku } }}
          </p>
        </div>
      </a>

      <div class="mt-auto flex flex-col items-center px-1 pt-2 text-center">
        @if (styles().length > 1) {
          <!-- Labeled photos are styles: picking one swaps the card image. -->
          <div
            class="mb-2 flex flex-wrap justify-center gap-1.5"
            role="radiogroup"
            [attr.aria-label]="'product.chooseStyle' | t"
          >
            @for (style of visibleStyles(); track style.index) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="style.index === styleIndex()"
                [attr.aria-label]="style.image.label"
                [attr.title]="style.image.label"
                (click)="styleIndex.set(style.index)"
                class="h-8 w-8 overflow-hidden border-2 bg-surface-2 transition-colors"
                [class.rounded-md]="!square()"
                [class]="style.index === styleIndex() ? 'border-accent' : 'border-muted hover:border-fg-muted'"
              >
                <app-safe-image [src]="style.image.url" [alt]="style.image.label ?? ''" [compact]="true" />
              </button>
            }
            @if (hiddenStyleCount() > 0) {
              <span class="self-center text-xs text-fg-muted">+{{ hiddenStyleCount() }}</span>
            }
          </div>
        }
        @if (multiplePrices()) {
          <!-- One button per price option; picking one updates the price shown below. -->
          <div class="mb-2 flex flex-wrap justify-center gap-1.5" role="radiogroup" [attr.aria-label]="'product.chooseSize' | t">
            @for (variant of product().variants; track $index; let i = $index) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="i === selectedIndex()"
                (click)="selectedIndex.set(i)"
                class="border px-2.5 py-1 text-xs transition-colors"
                [class.rounded-md]="!square()"
                [class]="
                  i === selectedIndex()
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-muted bg-surface text-fg hover:bg-surface-2'
                "
              >
                {{ variant.name }}
              </button>
            }
          </div>
        }
        <div class="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5">
          <span class="text-base font-semibold text-fg">
            {{ selectedPrice().finalPrice | money }}
          </span>
          @if (selectedPrice().hasDiscount) {
            <span class="text-xs text-fg-muted line-through">
              {{ selectedPrice().basePrice | money }}
            </span>
          }
        </div>
      </div>
    </article>
  `,
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  /** Sharp corners (used by the events sections). */
  readonly square = input(false);
  protected readonly multiplePrices = computed(() => hasMultiplePrices(this.product()));
  protected readonly selectedIndex = signal(0);

  /** Index (in `images`) of the style shown on the card. */
  protected readonly styleIndex = signal(0);
  protected readonly coverImage = computed<ProductImage | undefined>(() => {
    const images = this.product().images;
    return images[this.styleIndex()] ?? images[0];
  });
  /** Labeled photos, keeping their position in the gallery. */
  protected readonly styles = computed(() =>
    this.product()
      .images.map((image, index) => ({ image, index }))
      .filter((style) => !!style.image.label),
  );
  protected readonly visibleStyles = computed(() => this.styles().slice(0, MAX_VISIBLE_STYLES));
  protected readonly hiddenStyleCount = computed(() => this.styles().length - this.visibleStyles().length);
  protected readonly selectedPrice = computed(
    () => this.product().variants[this.selectedIndex()]?.price ?? this.product().price,
  );
}

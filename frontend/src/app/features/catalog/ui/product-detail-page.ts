import { ChangeDetectionStrategy, Component, computed, inject, input, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { FormField, form } from '@angular/forms/signals';
import { LucideArrowLeft, LucideShare2 } from '@lucide/angular';
import { API_BASE_URL } from '../../../core/config/app-config';
import { AppError } from '../../../core/errors/app-error';
import { TPipe } from '../../../core/i18n/t-pipe';
import { TranslationService } from '../../../core/i18n/translation-service';
import { SettingsStore } from '../../../core/settings/settings-store';
import { BadgeComponent } from '../../../shared/ui/badge/badge';
import { WhatsappIconComponent } from '../../../shared/ui/whatsapp-icon/whatsapp-icon';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { AlertComponent } from '../../../shared/ui/alert/alert';
import { NumberInputComponent } from '../../../shared/ui/number-input/number-input';
import { SafeImageComponent } from '../../../shared/ui/safe-image/safe-image';
import { Product } from '../domain/catalog-models';
import { CatalogRepository } from '../infrastructure/catalog-repository';
import { WhatsappService } from '../application/whatsapp-service';

/** Smart container for a single product, with the WhatsApp contact form. */
@Component({
  selector: 'app-product-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FormField,
    LucideArrowLeft,
    LucideShare2,
    BadgeComponent,
    WhatsappIconComponent,
    SafeImageComponent,
    NumberInputComponent,
    AlertComponent,
    MoneyPipe,
    TPipe,
  ],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <a
        routerLink="/"
        class="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg"
      >
        <svg lucideArrowLeft [size]="16"></svg>
        {{ 'product.backToCatalog' | t }}
      </a>

      @if (loading()) {
        <div class="mt-6 grid gap-8 md:grid-cols-2">
          <div class="aspect-[4/5] animate-pulse rounded-lg bg-surface-2"></div>
          <div class="space-y-3">
            <div class="h-8 w-2/3 animate-pulse rounded bg-surface-2"></div>
            <div class="h-4 w-full animate-pulse rounded bg-surface-2"></div>
          </div>
        </div>
      } @else if (product(); as p) {
        <div class="mt-6 grid gap-8 md:grid-cols-2">
          <div>
            <div class="aspect-[4/5] w-full overflow-hidden rounded-lg bg-surface-2">
              <app-safe-image [src]="selectedImage()?.url" [alt]="p.name" [eager]="true" />
            </div>

            @if (p.images.length > 1) {
              <!-- Photos double as styles: the chosen one swaps the image and rides in the share link. -->
              <div class="mt-3" role="radiogroup" [attr.aria-label]="'product.chooseStyle' | t">
                <div class="flex flex-wrap gap-2">
                  @for (image of p.images; track $index; let i = $index) {
                    <button
                      type="button"
                      role="radio"
                      [attr.aria-checked]="i === styleIndex()"
                      [attr.aria-label]="image.label ?? p.name"
                      [attr.title]="image.label"
                      (click)="chooseStyle(i)"
                      class="h-16 w-16 overflow-hidden rounded-md border-2 bg-surface-2 transition-colors"
                      [class]="i === styleIndex() ? 'border-accent' : 'border-muted hover:border-fg-muted'"
                    >
                      <app-safe-image [src]="image.url" [alt]="image.label ?? ''" [compact]="true" />
                    </button>
                  }
                </div>
                @if (selectedImage()?.label; as styleName) {
                  <p class="mt-2 text-sm text-fg-muted">
                    {{ 'product.style' | t }}: <span class="font-medium text-fg">{{ styleName }}</span>
                  </p>
                }
              </div>
            }
          </div>

          <div>
            <p class="text-[13px] font-medium uppercase tracking-[0.2em] text-fg-muted">{{ p.categoryName }}</p>
            <h1 class="mt-1 text-3xl text-fg sm:text-5xl">{{ p.name }}</h1>
            <!-- Reference number: the primary identifier for buyer and seller. -->
            <span
              class="mt-3 inline-flex items-center rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular-nums tracking-wider text-fg-muted"
            >
              {{ 'product.reference' | t: { sku: p.sku } }}
            </span>

            <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              @if (customMode()) {
                <span class="text-2xl font-bold text-fg">
                  {{ customAmountValid() ? (customAmount()! | money) : ('product.otherPrice' | t) }}
                </span>
              } @else {
                <span class="text-2xl font-bold text-fg">{{ selectedPrice().finalPrice | money }}</span>
              }
              @if (!customMode() && selectedPrice().hasDiscount) {
                <span class="text-base text-fg-muted line-through">
                  {{ selectedPrice().basePrice | money }}
                </span>
                <app-badge tone="offer">{{ 'product.offerBadge' | t }}</app-badge>
              }
            </div>

            <div class="mt-4">
              <h2 class="text-sm font-semibold text-fg">
                {{ (p.variants.length > 1 ? 'product.chooseSize' : 'product.choosePrice') | t }}
              </h2>
              <div class="mt-2 flex flex-wrap gap-2" role="radiogroup">
                @if (p.variants.length > 1) {
                  @for (variant of p.variants; track $index; let i = $index) {
                    <button
                      type="button"
                      role="radio"
                      [attr.aria-checked]="!customMode() && i === selectedIndex()"
                      (click)="chooseVariant(i)"
                      class="rounded-md border px-3 py-2 text-sm transition-colors"
                      [class]="
                        !customMode() && i === selectedIndex()
                          ? 'border-accent bg-accent text-accent-fg'
                          : 'border-muted bg-surface text-fg hover:bg-surface-2'
                      "
                    >
                      <span class="font-medium">{{ variant.name }}</span>
                      <span class="ml-2 text-xs opacity-80">{{ variant.price.finalPrice | money }}</span>
                    </button>
                  }
                } @else {
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="!customMode()"
                    (click)="customMode.set(false)"
                    class="rounded-md border px-3 py-2 text-sm transition-colors"
                    [class]="
                      !customMode()
                        ? 'border-accent bg-accent text-accent-fg'
                        : 'border-muted bg-surface text-fg hover:bg-surface-2'
                    "
                  >
                    <span class="font-medium">{{ p.variants[0].price.finalPrice | money }}</span>
                  </button>
                }
                <button
                  type="button"
                  role="radio"
                  [attr.aria-checked]="customMode()"
                  (click)="customMode.set(true)"
                  class="rounded-md border border-dashed px-3 py-2 text-sm font-medium transition-colors"
                  [class]="
                    customMode()
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-fg-muted bg-surface text-fg hover:bg-surface-2'
                  "
                >
                  {{ 'product.otherPrice' | t }}
                </button>
              </div>

              <!-- Always warn: a buyer-proposed amount is only a reference until confirmed. -->
              @if (customMode()) {
                <div class="mt-3 max-w-xs">
                  <label for="customAmount" class="text-sm font-medium text-fg">
                    {{ 'product.otherPriceLabel' | t }}
                  </label>
                  <div class="mt-1">
                    <app-number-input
                      inputId="customAmount"
                      [value]="customAmount()"
                      (valueChange)="customAmount.set($event)"
                      [step]="50"
                      [min]="0.01"
                      [max]="9999999.99"
                    />
                  </div>
                </div>
                <div class="mt-3">
                  <app-alert tone="warning">{{ 'product.otherPriceWarning' | t }}</app-alert>
                </div>
                @if (!customAmountValid()) {
                  <p class="mt-2 text-xs text-danger">{{ 'product.otherPriceInvalid' | t }}</p>
                }
              }
            </div>

            @if (p.description) {
              <p class="mt-4 text-sm leading-relaxed text-fg-muted">{{ p.description }}</p>
            }

            @if (p.attributes.length > 0) {
              <div class="mt-5">
                <h2 class="text-sm font-semibold text-fg">{{ 'product.characteristics' | t }}</h2>
                <dl class="mt-2 grid grid-cols-2 gap-2 text-sm">
                  @for (attr of p.attributes; track attr.key) {
                    <div class="rounded-md border border-muted bg-surface-2 px-3 py-2">
                      <dt class="text-xs text-fg-muted">{{ attr.key }}</dt>
                      <dd class="font-medium text-fg">{{ attr.value }}</dd>
                    </div>
                  }
                </dl>
              </div>
            }

            <!-- WhatsApp contact form (Signal Forms) -->
            <div class="mt-6">
              <label for="message" class="text-sm font-semibold text-fg">
                {{ 'product.messageLabel' | t }}
              </label>
              <textarea
                id="message"
                [formField]="contactForm.message"
                [placeholder]="'product.messagePlaceholder' | t"
                rows="3"
                class="mt-2 w-full rounded-md border border-muted bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:border-primary-strong"
              ></textarea>

              <div class="mt-3 flex flex-col gap-2 sm:flex-row">
                <a
                  [href]="whatsappLink()"
                  [attr.aria-disabled]="customMode() && !customAmountValid()"
                  [class.pointer-events-none]="customMode() && !customAmountValid()"
                  [class.opacity-50]="customMode() && !customAmountValid()"
                  target="_blank"
                  rel="noopener"
                  class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-whatsapp px-4 py-3 text-sm font-semibold text-whatsapp-fg transition-colors hover:bg-whatsapp-strong sm:w-auto"
                >
                  <app-whatsapp-icon [size]="18" />
                  {{ 'product.contactWhatsapp' | t }}
                </a>

                <button
                  type="button"
                  (click)="share()"
                  class="inline-flex w-full items-center justify-center gap-2 rounded-md border border-muted px-4 py-3 text-sm font-semibold text-fg transition-colors hover:bg-surface-2 sm:w-auto"
                >
                  <svg lucideShare2 [size]="18"></svg>
                  {{ (copied() ? 'product.shareCopied' : 'product.share') | t }}
                </button>
              </div>
            </div>
          </div>
        </div>
      } @else {
        <div class="mt-10 rounded-lg border border-muted bg-surface-2 p-8 text-center">
          <p class="text-sm text-fg-muted">{{ 'product.notFound' | t }}</p>
        </div>
      }
    </div>
  `,
})
export class ProductDetailPage implements OnInit {
  private readonly repository = inject(CatalogRepository);
  private readonly settings = inject(SettingsStore);
  private readonly whatsapp = inject(WhatsappService);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly translations = inject(TranslationService);

  readonly id = input.required<string>();
  /** Optional `?style=N` query param (0-based photo index) from a shared link. */
  readonly style = input<string>();

  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<AppError | null>(null);
  protected readonly copied = signal<boolean>(false);
  protected readonly selectedIndex = signal(0);

  private readonly chosenStyle = signal<number | null>(null);

  /** Index of the shown photo/style: the buyer's pick, else the shared link's, else the cover. */
  protected readonly styleIndex = computed(() => {
    const count = this.product()?.images.length ?? 0;
    const fromLink = Number.parseInt(this.style() ?? '', 10);
    const wanted = this.chosenStyle() ?? (Number.isNaN(fromLink) ? 0 : fromLink);
    return count === 0 ? 0 : Math.min(Math.max(wanted, 0), count - 1);
  });
  protected readonly selectedImage = computed(
    () => this.product()?.images[this.styleIndex()] ?? null,
  );

  protected chooseStyle(index: number): void {
    this.chosenStyle.set(index);
  }

  /** "Otro precio": the buyer proposes an amount different from the listed options. */
  protected readonly customMode = signal(false);
  protected readonly customAmount = signal<number | null>(null);
  protected readonly customAmountValid = computed(() => {
    const amount = this.customAmount();
    return amount !== null && amount >= 0.01 && amount <= 9_999_999.99;
  });

  protected chooseVariant(index: number): void {
    this.selectedIndex.set(index);
    this.customMode.set(false);
  }

  /** The chosen price option (falls back to the headline price while loading). */
  protected readonly selectedVariant = computed(
    () => this.product()?.variants[this.selectedIndex()] ?? null,
  );
  protected readonly selectedPrice = computed(
    () => this.selectedVariant()?.price ?? this.product()!.price,
  );

  /**
   * Backend share URL: a server-rendered page carrying Open Graph tags so WhatsApp and
   * other scrapers (which don't run JS) build a preview with the product image. Humans
   * hitting it are redirected to this SPA page.
   */
  protected readonly shareUrl = computed(() => {
    const base = `${this.apiBaseUrl}/share/products/${this.id()}`;
    return this.styleIndex() > 0 ? `${base}?style=${this.styleIndex()}` : base;
  });

  private readonly messageModel = signal({ message: '' });
  protected readonly contactForm = form(this.messageModel);

  protected readonly whatsappLink = computed(() => {
    const currentProduct = this.product();
    if (!currentProduct) {
      return '#';
    }
    if (this.customMode() && !this.customAmountValid()) {
      return '#';
    }
    return this.whatsapp.buildLink(
      this.settings.whatsappNumber(),
      currentProduct,
      this.messageModel().message,
      currentProduct.variants.length > 1 ? this.selectedVariant() : null,
      this.customMode() ? this.customAmount() : null,
      this.shareUrl(),
      this.selectedImage(),
    );
  });

  ngOnInit(): void {
    this.repository.getProduct(this.id()).subscribe({
      next: (product) => {
        this.product.set(product);
        this.loading.set(false);
        this.updateMeta(product);
      },
      error: (error: AppError) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  /**
   * Shares the product via the native share sheet when available, otherwise copies the
   * OG-enabled share link to the clipboard. Uses the share URL so the pasted link renders
   * a rich preview.
   */
  async share(): Promise<void> {
    const currentProduct = this.product();
    if (!currentProduct) {
      return;
    }

    const url = this.shareUrl();
    const shareData: ShareData = { title: currentProduct.name, url };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User dismissed the share sheet, or it is unavailable — fall back to copy.
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 2000);
      } catch {
        // Clipboard blocked (e.g. insecure context); nothing else to do.
      }
    }
  }

  /** Sets the page title and Open Graph / Twitter meta for browsers and future SEO. */
  private updateMeta(product: Product): void {
    const brandName = this.settings.brand()?.brandName ?? this.translations.t('app.brandFallback');
    const description =
      product.description?.trim() || `${product.name} — ${brandName}`;
    const image = product.images[this.styleIndex()]?.url ?? '';

    this.title.setTitle(`${brandName} — ${product.name}`);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'product' });
    this.meta.updateTag({ property: 'og:site_name', content: brandName });
    this.meta.updateTag({ property: 'og:title', content: product.name });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: this.shareUrl() });
    if (image) {
      this.meta.updateTag({ property: 'og:image', content: image });
      this.meta.updateTag({ name: 'twitter:image', content: image });
    }
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: product.name });
    this.meta.updateTag({ name: 'twitter:description', content: description });
  }
}

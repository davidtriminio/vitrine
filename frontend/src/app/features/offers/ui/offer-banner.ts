import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { OfferBanner } from '../../catalog/domain/catalog-models';
import { TPipe } from '../../../core/i18n/t-pipe';
import { OfferIconComponent } from '../../../shared/ui/offer-icon/offer-icon';

/**
 * Landing-style offer banner: full-bleed cover photo, centered serif title, small uppercase
 * subtitle and a solid CTA, over a legibility scrim; background color/image come from the offer, so
 * each brand decorates promotions without touching this component.
 */
@Component({
  selector: 'app-offer-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OfferIconComponent, TPipe],
  template: `
    <div
      class="vibe-banner relative flex min-h-72 items-center justify-center overflow-hidden rounded-lg text-center sm:min-h-96"
      [style.background-color]="offer().bannerBackgroundColor || 'var(--color-primary)'"
    >
      @if (offer().bannerImageUrl) {
        <!-- Full-bleed cover photo with a light, even scrim so centered text stays legible. -->
        <img
          [src]="offer().bannerImageUrl"
          alt=""
          class="absolute inset-0 h-full w-full object-cover"
        />
        <div class="absolute inset-0 bg-black/30"></div>
      }

      <div class="relative flex max-w-3xl flex-col items-center px-6 py-10 sm:px-8">
        @if (offer().iconName; as icon) {
          <span class="vibe-banner-icon mb-3 inline-flex" [class]="titleColor()">
            <app-offer-icon [name]="icon" [size]="28" />
          </span>
        }
        <p
          class="font-serif text-4xl font-medium uppercase tracking-[0.12em] sm:text-6xl"
          [class]="titleColor()"
        >
          {{ offer().bannerTitle }}
        </p>
        @if (offer().bannerSubtitle) {
          <p class="mt-4 text-xs font-medium uppercase tracking-[0.18em] sm:text-sm" [class]="subtitleColor()">
            {{ offer().bannerSubtitle }}
          </p>
        }
        @if (cta()) {
          <span
            class="mt-7 inline-block bg-primary-strong px-8 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white"
          >
            {{ 'offer.viewProducts' | t }}
          </span>
        }
      </div>
    </div>
  `,
})
export class OfferBannerComponent {
  readonly offer = input.required<OfferBanner>();
  /** Shows the "see products" call-to-action (the whole banner is the link in the catalog). */
  readonly cta = input(false);

  // Over a photo we need light text; over a solid brand color we use the token pair.
  protected readonly titleColor = computed(() => (this.offer().bannerImageUrl ? 'text-white' : 'text-primary-fg'));
  protected readonly subtitleColor = computed(() =>
    this.offer().bannerImageUrl ? 'text-white/90' : 'text-primary-fg/80',
  );
}

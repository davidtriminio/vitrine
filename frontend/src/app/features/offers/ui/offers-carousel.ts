import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { TPipe } from '../../../core/i18n/t-pipe';
import { OfferBanner } from '../../catalog/domain/catalog-models';
import { OfferBannerComponent } from './offer-banner';

const AUTOPLAY_MS = 6000;

/**
 * Hero-style carousel of the active offers: one full-width banner at a time with arrows,
 * dots and autoplay (paused on hover/focus and when the user prefers reduced motion).
 * Presentational: it only receives the offers; each slide links to its promotion page.
 */
@Component({
  selector: 'app-offers-carousel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideChevronLeft, LucideChevronRight, OfferBannerComponent, TPipe],
  template: `
    <section
      class="relative overflow-hidden rounded-lg"
      role="region"
      aria-roledescription="carousel"
      [attr.aria-label]="'offers.carouselLabel' | t"
      (mouseenter)="paused.set(true)"
      (mouseleave)="paused.set(false)"
      (focusin)="paused.set(true)"
      (focusout)="paused.set(false)"
    >
      <div
        class="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
        [style.transform]="'translateX(-' + index() * 100 + '%)'"
      >
        @for (offer of offers(); track offer.id; let i = $index) {
          <a
            [routerLink]="['/promocion', offer.id]"
            class="block w-full shrink-0"
            role="group"
            aria-roledescription="slide"
            [attr.aria-label]="i + 1 + ' / ' + offers().length"
            [attr.aria-hidden]="i !== index()"
            [attr.tabindex]="i === index() ? 0 : -1"
          >
            <app-offer-banner [offer]="offer" [cta]="true" />
          </a>
        }
      </div>

      @if (offers().length > 1) {
        <button
          type="button"
          (click)="previous()"
          [attr.aria-label]="'offers.previous' | t"
          class="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/55"
        >
          <svg lucideChevronLeft [size]="22" aria-hidden="true"></svg>
        </button>
        <button
          type="button"
          (click)="next()"
          [attr.aria-label]="'offers.next' | t"
          class="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/55"
        >
          <svg lucideChevronRight [size]="22" aria-hidden="true"></svg>
        </button>

        <div class="absolute inset-x-0 bottom-3 flex justify-center gap-2">
          @for (offer of offers(); track offer.id; let i = $index) {
            <button
              type="button"
              (click)="goTo(i)"
              [attr.aria-label]="'offers.goTo' | t: { n: i + 1 }"
              [attr.aria-current]="i === index()"
              class="size-2.5 cursor-pointer rounded-full border border-white/80 transition-colors"
              [class]="i === index() ? 'bg-white' : 'bg-white/20'"
            ></button>
          }
        </div>
      }
    </section>
  `,
})
export class OffersCarouselComponent {
  readonly offers = input.required<OfferBanner[]>();

  protected readonly current = signal(0);
  protected readonly paused = signal(false);
  // Keeps the slide valid if the list shrinks after a reload.
  protected readonly index = computed(() => Math.min(this.current(), Math.max(this.offers().length - 1, 0)));

  constructor() {
    const destroyRef = inject(DestroyRef);
    const reducedMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    effect((onCleanup) => {
      if (reducedMotion || this.paused() || this.offers().length < 2) {
        return;
      }
      const timer = setInterval(() => this.next(), AUTOPLAY_MS);
      onCleanup(() => clearInterval(timer));
    });
    destroyRef.onDestroy(() => this.paused.set(true));
  }

  next(): void {
    this.current.set((this.index() + 1) % this.offers().length);
  }

  previous(): void {
    this.current.set((this.index() - 1 + this.offers().length) % this.offers().length);
  }

  goTo(position: number): void {
    this.current.set(position);
  }
}

import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../../core/i18n/t-pipe';
import { OfferBanner } from '../../catalog/domain/catalog-models';
import { OfferBannerComponent } from './offer-banner';

/**
 * Presentational modal listing every active offer as a landing-style banner. The parent
 * owns the open state; Escape, the backdrop and the close button emit (closed), and picking
 * a banner navigates to its promotion page.
 */
@Component({
  selector: 'app-offers-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, OfferBannerComponent, TPipe],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="'offers.modalTitle' | t"
      >
        <div class="absolute inset-0 bg-black/60" (click)="closed.emit()" aria-hidden="true"></div>
        <div class="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-surface p-4 shadow-xl sm:p-6">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="font-serif text-2xl uppercase tracking-[0.12em] text-fg">
              {{ 'offers.modalTitle' | t }}
            </h2>
            <button
              type="button"
              (click)="closed.emit()"
              class="cursor-pointer rounded-md border border-muted px-3 py-1.5 text-xs uppercase tracking-[0.14em] text-fg-muted hover:text-fg"
            >
              {{ 'offers.close' | t }}
            </button>
          </div>
          <div class="grid gap-4">
            @for (offer of offers(); track offer.id) {
              <a
                [routerLink]="['/promocion', offer.id]"
                (click)="closed.emit()"
                class="block overflow-hidden rounded-lg"
              >
                <app-offer-banner [offer]="offer" [cta]="true" />
              </a>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class OffersModalComponent {
  readonly open = input<boolean>(false);
  readonly offers = input.required<OfferBanner[]>();
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}

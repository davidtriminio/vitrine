import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { LucideImageOff } from '@lucide/angular';
import { TPipe } from '../../../core/i18n/t-pipe';

/**
 * Image that never shows a broken-image icon: with no URL, or when the URL fails to load
 * (dead link, 404, blocked host), it renders a neutral placeholder in the same box, so the
 * layout does not move. Fills its parent (give the parent a size or aspect ratio).
 */
@Component({
  selector: 'app-safe-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideImageOff, TPipe],
  host: { class: 'block h-full w-full' },
  template: `
    @if (showImage(); as url) {
      <img
        [src]="url"
        [alt]="alt()"
        [attr.loading]="eager() ? 'eager' : 'lazy'"
        decoding="async"
        [class]="'h-full w-full ' + fit()"
        (error)="failedUrl.set(url)"
      />
    } @else {
      <div
        class="flex h-full w-full flex-col items-center justify-center gap-1 bg-surface-2 text-fg-muted"
        role="img"
        [attr.aria-label]="(src() ? 'image.failed' : 'image.missing') | t"
      >
        <svg lucideImageOff [size]="compact() ? 16 : 28" aria-hidden="true"></svg>
        @if (!compact()) {
          <span class="px-2 text-center text-[11px] uppercase tracking-[0.14em]">
            {{ (src() ? 'image.failed' : 'image.missing') | t }}
          </span>
        }
      </div>
    }
  `,
})
export class SafeImageComponent {
  readonly src = input<string | null | undefined>('');
  readonly alt = input('');
  /** Tailwind object-fit class. */
  readonly fit = input('object-cover');
  /** Icon only (for thumbnails). */
  readonly compact = input(false);
  /** Skip lazy loading (above-the-fold images). */
  readonly eager = input(false);

  // Remembers which URL failed, so changing the src retries automatically.
  protected readonly failedUrl = signal<string | null>(null);
  protected readonly showImage = computed(() => {
    const url = this.src()?.trim() ?? '';
    return url && url !== this.failedUrl() ? url : null;
  });
}

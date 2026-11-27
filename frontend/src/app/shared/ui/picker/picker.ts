import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { TPipe } from '../../../core/i18n/t-pipe';
import { CheckboxComponent } from '../checkbox/checkbox';
import { SafeImageComponent } from '../safe-image/safe-image';

export interface PickerItem {
  id: string;
  label: string;
  image?: string | null;
}

/** Up to this many options are shown inline; more than this adds a "Ver más" modal. */
export const PICKER_INLINE_LIMIT = 5;

/**
 * Multi-select that keeps forms short. With up to 5 options they all show inline as
 * toggleable pills. With more, the first 5 (plus anything already chosen) show inline and a
 * "Ver más" pill opens a modal with the full list (search, optional pagination, "Listo").
 * Presentational: the parent owns the data and reacts to (toggled), (searched) and
 * (pageChanged). With `remoteSearch` the parent filters; otherwise the modal filters the
 * given items locally.
 */
@Component({
  selector: 'app-picker',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCheck, CheckboxComponent, SafeImageComponent, TPipe],
  template: `
    <div class="flex flex-wrap items-center gap-2" role="group" [attr.aria-label]="title()">
      @for (item of inlineItems(); track item.id) {
        <button
          type="button"
          role="checkbox"
          [attr.aria-checked]="isSelected(item.id)"
          (click)="toggled.emit(item.id)"
          class="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors"
          [class]="
            isSelected(item.id)
              ? 'border-primary-strong bg-primary-strong text-white'
              : 'border-muted bg-surface-2 text-fg hover:border-fg-muted'
          "
        >
          @if (isSelected(item.id)) {
            <svg lucideCheck [size]="14" [strokeWidth]="3" aria-hidden="true"></svg>
          }
          <span class="truncate">{{ item.label }}</span>
        </button>
      }

      @if (hasMore()) {
        <button
          type="button"
          (click)="open.set(true)"
          aria-haspopup="dialog"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-fg-muted px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-primary-strong hover:text-primary-strong"
        >
          {{ 'picker.more' | t }}
          @if (hiddenCount() > 0) {
            <span class="text-fg-muted">({{ hiddenCount() }})</span>
          }
        </button>
      }

      @if (inlineItems().length === 0 && !hasMore()) {
        <span class="text-xs text-fg-muted">{{ 'picker.empty' | t }}</span>
      }
    </div>

    @if (open()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <div class="absolute inset-0 bg-black/60" (click)="close()" aria-hidden="true"></div>
        <div class="relative flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-surface p-6 shadow-xl">
          <h2 class="text-center font-serif text-2xl uppercase tracking-[0.12em] text-fg">{{ title() }}</h2>

          @if (searchable()) {
            <input
              type="search"
              [value]="query()"
              (input)="onSearch($any($event.target).value)"
              [placeholder]="searchPlaceholder()"
              class="mt-4 w-full rounded-full border border-muted bg-surface-2 px-4 py-2.5 text-sm text-fg focus-visible:border-primary-strong"
            />
          }

          <!-- Fixed-height list so paging or filtering never resizes the modal. -->
          <div class="mt-4 h-72 space-y-1 overflow-y-auto rounded-xl border border-muted bg-surface-2 p-2">
            @for (item of visibleItems(); track item.id) {
              <div class="rounded-lg px-2 py-1.5 hover:bg-muted/40">
                <app-checkbox [checked]="isSelected(item.id)" (checkedChange)="toggled.emit(item.id)">
                  <span class="flex items-center gap-2">
                    @if (item.image !== undefined) {
                      <span class="block h-9 w-9 shrink-0 overflow-hidden rounded-lg">
                        <app-safe-image [src]="item.image" [compact]="true" />
                      </span>
                    }
                    <span class="line-clamp-2 leading-tight">{{ item.label }}</span>
                  </span>
                </app-checkbox>
              </div>
            } @empty {
              <p class="px-2 py-3 text-xs text-fg-muted">
                {{ loading() ? ('app.loading' | t) : ('picker.empty' | t) }}
              </p>
            }
          </div>

          @if (totalPages() > 1) {
            <div class="mt-3 flex items-center justify-between text-xs text-fg-muted">
              <button
                type="button"
                (click)="pageChanged.emit(page() - 1)"
                [disabled]="page() <= 1"
                class="cursor-pointer rounded-full border border-muted px-4 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹
              </button>
              <span>{{ page() }} / {{ totalPages() }}</span>
              <button
                type="button"
                (click)="pageChanged.emit(page() + 1)"
                [disabled]="page() >= totalPages()"
                class="cursor-pointer rounded-full border border-muted px-4 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ›
              </button>
            </div>
          }

          <div class="mt-5 flex items-center justify-between">
            <span class="text-xs text-fg-muted">
              {{ selected().length }} {{ 'admin.selectedCount' | t }}
            </span>
            <button
              type="button"
              (click)="close()"
              class="cursor-pointer rounded-full bg-primary-strong px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white"
            >
              {{ 'picker.done' | t }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class PickerComponent {
  /** Items shown in the modal (the parent pages/filters them when `remoteSearch`). */
  readonly items = input<PickerItem[]>([]);
  /** Items for the inline pills; defaults to `items`. Lets the parent keep them stable. */
  readonly previewItems = input<PickerItem[] | null>(null);
  /** Already-chosen items, resolved by the parent. */
  readonly selected = input<PickerItem[]>([]);
  /** Total options available; defaults to `items().length`. */
  readonly total = input<number | null>(null);
  readonly title = input('');
  readonly searchPlaceholder = input('');
  readonly searchable = input(false);
  /** The parent filters `items` itself (server-side search). */
  readonly remoteSearch = input(false);
  readonly loading = input(false);
  readonly page = input(1);
  readonly totalPages = input(1);

  readonly toggled = output<string>();
  readonly searched = output<string>();
  readonly pageChanged = output<number>();

  protected readonly open = signal(false);
  protected readonly query = signal('');

  private readonly selectedIds = computed(() => new Set(this.selected().map((i) => i.id)));
  private readonly totalCount = computed(() => this.total() ?? this.items().length);

  protected readonly hasMore = computed(() => this.totalCount() > PICKER_INLINE_LIMIT);

  /** First options, plus every chosen one so selections never disappear from view. */
  protected readonly inlineItems = computed<PickerItem[]>(() => {
    const base = (this.previewItems() ?? this.items()).slice(0, PICKER_INLINE_LIMIT);
    if (!this.hasMore()) {
      return base;
    }
    const shown = new Set(base.map((i) => i.id));
    return [...base, ...this.selected().filter((item) => !shown.has(item.id))];
  });

  protected readonly hiddenCount = computed(() =>
    Math.max(this.totalCount() - this.inlineItems().length, 0),
  );

  protected readonly visibleItems = computed(() => {
    const text = this.query().trim().toLowerCase();
    return this.remoteSearch() || !text
      ? this.items()
      : this.items().filter((item) => item.label.toLowerCase().includes(text));
  });

  protected isSelected(id: string): boolean {
    return this.selectedIds().has(id);
  }

  protected close(): void {
    this.open.set(false);
  }

  protected onSearch(text: string): void {
    this.query.set(text);
    if (this.remoteSearch()) {
      this.searched.emit(text);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.close();
    }
  }
}

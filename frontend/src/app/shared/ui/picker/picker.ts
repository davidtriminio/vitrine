import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { LucidePlus, LucideX } from '@lucide/angular';
import { TPipe } from '../../../core/i18n/t-pipe';
import { CheckboxComponent } from '../checkbox/checkbox';
import { SafeImageComponent } from '../safe-image/safe-image';

export interface PickerItem {
  id: string;
  label: string;
  image?: string | null;
}

/**
 * Multi-select that keeps forms short: the chosen items show as removable chips with a "+"
 * button, and the full list lives in a modal (search, optional pagination, "Listo").
 * Presentational: the parent owns the data and reacts to (toggled), (searched) and
 * (pageChanged). With `remoteSearch` the parent filters; otherwise the modal filters the
 * given items locally.
 */
@Component({
  selector: 'app-picker',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucidePlus, LucideX, CheckboxComponent, SafeImageComponent, TPipe],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      @for (item of selected(); track item.id) {
        <span class="inline-flex max-w-full items-center gap-1.5 border border-muted bg-surface-2 py-1 pl-3 pr-1 text-sm text-fg">
          <span class="truncate">{{ item.label }}</span>
          <button
            type="button"
            (click)="toggled.emit(item.id)"
            [attr.aria-label]="('picker.remove' | t) + ': ' + item.label"
            class="flex size-6 shrink-0 cursor-pointer items-center justify-center text-fg-muted hover:bg-muted/50 hover:text-fg"
          >
            <svg lucideX [size]="14" aria-hidden="true"></svg>
          </button>
        </span>
      }
      <button
        type="button"
        (click)="openModal()"
        [attr.aria-label]="addLabel()"
        class="inline-flex size-9 cursor-pointer items-center justify-center border border-dashed border-fg-muted text-fg hover:border-primary-strong hover:text-primary-strong"
      >
        <svg lucidePlus [size]="18" aria-hidden="true"></svg>
      </button>
      @if (selected().length === 0 && emptyLabel()) {
        <span class="text-xs text-fg-muted">{{ emptyLabel() }}</span>
      }
    </div>

    @if (open()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <div class="absolute inset-0 bg-black/60" (click)="close()" aria-hidden="true"></div>
        <div class="relative flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg bg-surface p-6 shadow-xl">
          <h2 class="text-center font-serif text-2xl uppercase tracking-[0.12em] text-fg">{{ title() }}</h2>

          @if (searchable()) {
            <input
              type="search"
              [value]="query()"
              (input)="onSearch($any($event.target).value)"
              [placeholder]="searchPlaceholder()"
              class="mt-4 w-full rounded-md border border-muted bg-surface-2 px-3 py-2.5 text-sm text-fg focus-visible:border-primary-strong"
            />
          }

          <!-- Fixed-height list so paging or filtering never resizes the modal. -->
          <div class="mt-4 h-72 space-y-1 overflow-y-auto border border-muted bg-surface-2 p-2">
            @for (item of visibleItems(); track item.id) {
              <div class="px-1 py-1 hover:bg-muted/40">
                <app-checkbox [checked]="isSelected(item.id)" (checkedChange)="toggled.emit(item.id)">
                  <span class="flex items-center gap-2">
                    @if (item.image !== undefined) {
                      <span class="block h-9 w-9 shrink-0 overflow-hidden rounded">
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
                class="cursor-pointer border border-muted px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹
              </button>
              <span>{{ page() }} / {{ totalPages() }}</span>
              <button
                type="button"
                (click)="pageChanged.emit(page() + 1)"
                [disabled]="page() >= totalPages()"
                class="cursor-pointer border border-muted px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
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
              class="cursor-pointer bg-primary-strong px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white"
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
  readonly items = input<PickerItem[]>([]);
  /** Already-chosen items, resolved by the parent (shown as chips). */
  readonly selected = input<PickerItem[]>([]);
  readonly title = input('');
  readonly addLabel = input('');
  readonly emptyLabel = input('');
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

  protected readonly visibleItems = computed(() => {
    const text = this.query().trim().toLowerCase();
    return this.remoteSearch() || !text
      ? this.items()
      : this.items().filter((item) => item.label.toLowerCase().includes(text));
  });

  protected isSelected(id: string): boolean {
    return this.selectedIds().has(id);
  }

  protected openModal(): void {
    this.open.set(true);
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

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { LucideCheck } from '@lucide/angular';
import { COLOR_PRESETS, HEX_COLOR } from './color-presets';

/**
 * Themed color field (replaces <input type="color">): a swatch + hex text box, and a popover
 * with preset swatches. Holds a `#rrggbb` string (or '' when unset). A Signal Forms custom
 * control; the popover is absolutely positioned so it never shifts the layout.
 */
@Component({
  selector: 'app-color-input',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCheck],
  template: `
    <div class="relative">
      <div
        class="flex items-stretch overflow-hidden rounded-md border bg-surface-2 transition-colors focus-within:border-primary-strong"
        [class]="invalid() ? 'border-danger' : 'border-muted'"
      >
        <button
          type="button"
          [disabled]="disabled()"
          [attr.aria-expanded]="open()"
          aria-haspopup="dialog"
          (click)="open.set(!open())"
          class="m-1.5 size-7 shrink-0 rounded border border-muted"
          [style.background-color]="isValid() ? value() : 'transparent'"
          aria-label="color"
        ></button>
        <input
          [id]="inputId()"
          type="text"
          autocomplete="off"
          spellcheck="false"
          maxlength="7"
          [disabled]="disabled()"
          [value]="value()"
          [placeholder]="placeholder()"
          (input)="onText($any($event.target).value)"
          (blur)="touched.set(true)"
          class="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm uppercase tabular-nums text-fg outline-none"
        />
      </div>

      @if (open()) {
        <div
          role="dialog"
          class="absolute left-0 z-30 mt-1 grid w-56 grid-cols-8 gap-1.5 rounded-lg border border-muted bg-surface p-3 shadow-lg"
          (keydown.escape)="open.set(false)"
        >
          @for (color of presets; track color) {
            <button
              type="button"
              (click)="pick(color)"
              [attr.aria-label]="color"
              [attr.aria-pressed]="color === normalized()"
              class="relative flex size-5 items-center justify-center rounded-full border border-muted"
              [style.background-color]="color"
            >
              @if (color === normalized()) {
                <svg lucideCheck [size]="12" [strokeWidth]="3" class="text-white mix-blend-difference" aria-hidden="true"></svg>
              }
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class ColorInputComponent implements FormValueControl<string> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = model('');
  readonly touched = model(false);
  readonly disabled = input(false);
  readonly invalid = input(false);
  readonly inputId = input('');
  readonly placeholder = input('#RRGGBB');

  protected readonly presets = COLOR_PRESETS;
  protected readonly open = signal(false);
  protected readonly isValid = computed(() => HEX_COLOR.test(this.value()));
  protected readonly normalized = computed(() => this.value().toLowerCase());

  protected onText(raw: string): void {
    const text = raw.trim();
    this.value.set(text === '' || text.startsWith('#') ? text : `#${text}`);
  }

  protected pick(color: string): void {
    this.value.set(color);
    this.touched.set(true);
    this.open.set(false);
  }

  @HostListener('document:pointerdown', ['$event'])
  onOutside(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}

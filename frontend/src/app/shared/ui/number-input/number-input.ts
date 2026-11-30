import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { LucideMinus, LucidePlus } from '@lucide/angular';

/**
 * Themed numeric field with − / + steppers (replaces <input type="number">: no native
 * spinners). Holds `number | null`; typing is free-form text parsed on input, and the text
 * is normalized on blur. A Signal Forms custom control.
 */
@Component({
  selector: 'app-number-input',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideMinus, LucidePlus],
  template: `
    <div
      class="flex items-stretch overflow-hidden rounded-md border bg-surface-2 transition-colors focus-within:border-primary-strong"
      [class]="invalid() ? 'border-danger' : 'border-muted'"
    >
      @if (prefix()) {
        <span class="flex items-center pl-3 text-sm text-fg-muted">{{ prefix() }}</span>
      }
      <input
        [id]="inputId()"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        [disabled]="disabled()"
        [value]="text()"
        [placeholder]="placeholder()"
        (input)="onInput($any($event.target).value)"
        (keydown.arrowUp)="$event.preventDefault(); bump(1)"
        (keydown.arrowDown)="$event.preventDefault(); bump(-1)"
        (blur)="onBlur()"
        class="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm tabular-nums text-fg outline-none"
      />
      @if (steppers()) {
        <button
          type="button"
          tabindex="-1"
          [disabled]="disabled()"
          (click)="bump(-1)"
          aria-label="−"
          class="flex w-9 items-center justify-center border-l border-muted text-fg-muted hover:bg-muted/40 hover:text-fg"
        >
          <svg lucideMinus [size]="14" aria-hidden="true"></svg>
        </button>
        <button
          type="button"
          tabindex="-1"
          [disabled]="disabled()"
          (click)="bump(1)"
          aria-label="+"
          class="flex w-9 items-center justify-center border-l border-muted text-fg-muted hover:bg-muted/40 hover:text-fg"
        >
          <svg lucidePlus [size]="14" aria-hidden="true"></svg>
        </button>
      }
    </div>
  `,
})
export class NumberInputComponent implements FormValueControl<number | null> {
  readonly value = model<number | null>(null);
  readonly touched = model(false);
  readonly disabled = input(false);
  readonly invalid = input(false);
  readonly inputId = input('');
  readonly placeholder = input('');
  readonly prefix = input('');
  readonly step = input(1);
  readonly min = input<number | undefined>(undefined);
  readonly max = input<number | undefined>(undefined);
  readonly steppers = input(true);

  // While typing we keep the raw text so "12." or "" are not rewritten under the cursor.
  private readonly typing = signal<string | null>(null);

  protected text(): string {
    const raw = this.typing();
    if (raw !== null) {
      return raw;
    }
    const current = this.value();
    return current === null || current === undefined ? '' : String(current);
  }

  protected onInput(raw: string): void {
    this.typing.set(raw);
    const normalized = raw.replace(',', '.').trim();
    if (normalized === '') {
      this.value.set(null);
      return;
    }
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      this.value.set(parsed);
    }
  }

  protected onBlur(): void {
    this.typing.set(null);
    this.touched.set(true);
  }

  protected bump(direction: 1 | -1): void {
    const base = this.value() ?? 0;
    const step = this.step();
    // Round to the step's precision to avoid 0.1 + 0.2 artifacts.
    const decimals = (String(step).split('.')[1] ?? '').length;
    let next = Number((base + direction * step).toFixed(decimals));
    const min = this.min();
    const max = this.max();
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    this.typing.set(null);
    this.value.set(next);
    this.touched.set(true);
  }
}

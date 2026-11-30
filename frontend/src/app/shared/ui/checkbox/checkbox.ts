import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormCheckboxControl } from '@angular/forms/signals';
import { LucideCheck } from '@lucide/angular';

/**
 * Themed checkbox / switch with a projected label (replaces the native checkbox).
 * A Signal Forms checkbox control: bind with `[formField]="form.flag"`, or use
 * `[checked]` + `(checkedChange)` for plain state.
 */
@Component({
  selector: 'app-checkbox',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCheck],
  template: `
    <label class="flex cursor-pointer items-center gap-2.5 text-sm text-fg" [class.opacity-60]="disabled()">
      <input
        type="checkbox"
        class="peer sr-only"
        [checked]="checked()"
        [disabled]="disabled()"
        (change)="checked.set($any($event.target).checked)"
        (blur)="touched.set(true)"
      />
      @if (switch()) {
        <span
          class="relative h-6 w-11 shrink-0 rounded-full border border-muted bg-muted transition-colors peer-checked:border-primary-strong peer-checked:bg-primary-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
          aria-hidden="true"
        >
          <span
            class="absolute left-0.5 top-0.5 size-5 rounded-full bg-surface shadow transition-transform"
            [class.translate-x-5]="checked()"
          ></span>
        </span>
      } @else {
        <span
          class="flex size-5 shrink-0 items-center justify-center rounded border border-fg-muted bg-surface-2 text-white transition-colors peer-checked:border-primary-strong peer-checked:bg-primary-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
          aria-hidden="true"
        >
          @if (checked()) {
            <svg lucideCheck [size]="14" [strokeWidth]="3"></svg>
          }
        </span>
      }
      <span class="min-w-0"><ng-content /></span>
    </label>
  `,
})
export class CheckboxComponent implements FormCheckboxControl {
  readonly checked = model(false);
  readonly touched = model(false);
  readonly disabled = input(false);
  /** Render as an on/off switch instead of a box. */
  readonly switch = input(false);
}

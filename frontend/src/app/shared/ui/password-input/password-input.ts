import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import { TPipe } from '../../../core/i18n/t-pipe';

/**
 * Password field with a show/hide toggle. A Signal Forms custom control:
 * bind it with `[formField]="form.password"`.
 */
@Component({
  selector: 'app-password-input',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideEye, LucideEyeOff, TPipe],
  template: `
    <div class="relative">
      <input
        [id]="inputId()"
        [type]="visible() ? 'text' : 'password'"
        [value]="value()"
        [disabled]="disabled()"
        [attr.autocomplete]="autocomplete()"
        (input)="value.set($any($event.target).value)"
        (blur)="touched.set(true)"
        class="w-full rounded-md border border-muted bg-surface-2 py-2.5 pl-3 pr-11 text-sm text-fg focus-visible:border-primary-strong"
      />
      <button
        type="button"
        (click)="visible.set(!visible())"
        [attr.aria-label]="(visible() ? 'admin.hidePassword' : 'admin.showPassword') | t"
        [attr.aria-pressed]="visible()"
        class="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-fg-muted hover:text-fg"
      >
        @if (visible()) {
          <svg lucideEyeOff [size]="18"></svg>
        } @else {
          <svg lucideEye [size]="18"></svg>
        }
      </button>
    </div>
  `,
})
export class PasswordInputComponent implements FormValueControl<string> {
  readonly value = model('');
  readonly touched = model(false);
  readonly disabled = input(false);
  readonly inputId = input('');
  readonly autocomplete = input('current-password');

  protected readonly visible = signal(false);
}

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

let dialogSeq = 0;

/**
 * Reusable confirmation modal for destructive actions. Presentational: the parent owns
 * the open state and the pending item, and reacts to (confirm)/(cancel). Accessible by
 * default — role="dialog", aria-modal, Escape and backdrop-click cancel, and focus moves
 * to the Cancel button when it opens (the safe default for a destructive action).
 */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="messageId"
      >
        <div class="absolute inset-0 bg-black/60" (click)="cancel.emit()" aria-hidden="true"></div>
        <div class="relative w-full max-w-md rounded-lg bg-surface p-8 text-center shadow-xl">
          <h2 [id]="titleId" class="font-serif text-3xl uppercase tracking-[0.12em] text-fg">{{ title() }}</h2>
          <p [id]="messageId" class="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-fg-muted">{{ message() }}</p>
          <div class="mt-8 flex justify-center gap-3">
            <button
              #cancelButton
              type="button"
              (click)="cancel.emit()"
              class="cursor-pointer border border-fg-muted px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-fg hover:bg-surface-2"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              [disabled]="loading()"
              [attr.aria-busy]="loading()"
              (click)="confirm.emit()"
              class="cursor-pointer bg-danger px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly message = input<string>('');
  readonly confirmLabel = input<string>('OK');
  readonly cancelLabel = input<string>('Cancel');
  readonly loading = input<boolean>(false);

  readonly confirm = output<void>();
  readonly cancel = output<void>();

  private readonly cancelButton = viewChild<ElementRef<HTMLButtonElement>>('cancelButton');

  protected readonly titleId = `confirm-title-${dialogSeq}`;
  protected readonly messageId = `confirm-message-${dialogSeq++}`;

  constructor() {
    // Move focus to the (safe) Cancel button whenever the dialog opens.
    effect(() => {
      if (this.open()) {
        const button = this.cancelButton();
        if (button) {
          setTimeout(() => button.nativeElement.focus());
        }
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.cancel.emit();
    }
  }
}

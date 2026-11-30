import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Inline status message (success / error) announced to screen readers. */
@Component({
  selector: 'app-alert',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p
      [attr.role]="tone() === 'error' ? 'alert' : 'status'"
      class="border-l-4 px-4 py-3 text-sm"
      [class]="toneClass()"
    >
      <ng-content />
    </p>
  `,
})
export class AlertComponent {
  readonly tone = input<'error' | 'success' | 'warning'>('error');

  protected toneClass(): string {
    switch (this.tone()) {
      case 'success':
        return 'border-success bg-success/10 text-success';
      case 'warning':
        return 'border-warning bg-warning/10 text-warning';
      default:
        return 'border-danger bg-danger/10 text-danger';
    }
  }
}

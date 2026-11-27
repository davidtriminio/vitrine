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
import { LucideCheck, LucideChevronDown } from '@lucide/angular';

export interface SelectOption {
  value: string;
  label: string;
}

let selectSeq = 0;

/**
 * Themed dropdown (replaces the native <select>). A Signal Forms custom control: bind with
 * `[formField]="form.field"`. Keyboard: Enter/Space/Arrows open, Arrows move, Enter picks,
 * Escape closes, Home/End jump. The panel is absolutely positioned, so opening it never
 * pushes the page content.
 */
@Component({
  selector: 'app-select',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCheck, LucideChevronDown],
  template: `
    <div class="relative">
      <button
        type="button"
        role="combobox"
        [id]="inputId()"
        [disabled]="disabled()"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="listId"
        aria-haspopup="listbox"
        [attr.aria-activedescendant]="open() ? optionId(active()) : null"
        (click)="toggle()"
        (keydown)="onKeydown($event)"
        (blur)="touched.set(true)"
        [class]="triggerClass()"
      >
        <span class="truncate" [class.text-fg-muted]="!selected()">
          {{ selected()?.label ?? placeholder() }}
        </span>
        <svg
          lucideChevronDown
          [size]="16"
          class="shrink-0 text-fg-muted transition-transform"
          [class.rotate-180]="open()"
          aria-hidden="true"
        ></svg>
      </button>

      @if (open()) {
        <ul
          role="listbox"
          [id]="listId"
          class="absolute left-0 right-0 z-30 max-h-60 overflow-y-auto rounded-md border border-muted bg-surface p-1 shadow-lg"
          [class.bottom-full]="dropUp()"
          [class.mb-1]="dropUp()"
          [class.mt-1]="!dropUp()"
        >
          @for (option of options(); track option.value; let i = $index) {
            <li
              role="option"
              [id]="optionId(i)"
              [attr.aria-selected]="option.value === value()"
              (click)="pick(option)"
              (mouseenter)="active.set(i)"
              class="flex cursor-pointer items-center justify-between gap-2 rounded px-3 py-2 text-sm text-fg"
              [class.bg-surface-2]="i === active()"
              [class.font-semibold]="option.value === value()"
            >
              <span class="truncate">{{ option.label }}</span>
              @if (option.value === value()) {
                <svg lucideCheck [size]="14" class="shrink-0 text-primary-strong" aria-hidden="true"></svg>
              }
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class SelectComponent implements FormValueControl<string> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = model('');
  readonly touched = model(false);
  readonly disabled = input(false);
  readonly invalid = input(false);
  readonly inputId = input('');
  readonly options = input<SelectOption[]>([]);
  readonly placeholder = input('—');
  readonly dropUp = input(false);

  protected readonly open = signal(false);
  protected readonly active = signal(0);
  protected readonly listId = `select-list-${selectSeq++}`;
  protected readonly selected = computed(
    () => this.options().find((o) => o.value === this.value()) ?? null,
  );

  protected triggerClass(): string {
    const base =
      'flex w-full items-center justify-between gap-2 rounded-md border bg-surface-2 px-3 py-2.5 text-left text-sm text-fg transition-colors focus-visible:border-primary-strong disabled:opacity-60';
    return `${base} ${this.invalid() ? 'border-danger' : 'border-muted'}`;
  }

  protected optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  protected toggle(): void {
    if (this.open()) {
      this.open.set(false);
      return;
    }
    const current = this.options().findIndex((o) => o.value === this.value());
    this.active.set(Math.max(current, 0));
    this.open.set(true);
  }

  protected pick(option: SelectOption): void {
    this.value.set(option.value);
    this.open.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.options().length;
    if (count === 0) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.open()) {
          this.toggle();
          return;
        }
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.active.set((this.active() + step + count) % count);
        break;
      }
      case 'Home':
        if (this.open()) {
          event.preventDefault();
          this.active.set(0);
        }
        break;
      case 'End':
        if (this.open()) {
          event.preventDefault();
          this.active.set(count - 1);
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (this.open()) {
          const option = this.options()[this.active()];
          if (option) {
            this.pick(option);
          }
        } else {
          this.toggle();
        }
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          this.open.set(false);
        }
        break;
      case 'Tab':
        this.open.set(false);
        break;
    }
  }

  @HostListener('document:pointerdown', ['$event'])
  onOutside(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}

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
import { LucideCalendar, LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { SelectComponent, SelectOption } from '../select/select';

const pad = (n: number): string => String(n).padStart(2, '0');

const HOURS: SelectOption[] = Array.from({ length: 24 }, (_, h) => ({ value: pad(h), label: pad(h) }));
const MINUTES: SelectOption[] = Array.from({ length: 12 }, (_, i) => ({
  value: pad(i * 5),
  label: pad(i * 5),
}));

/**
 * Themed date + time picker (replaces <input type="datetime-local">). Value format is the
 * same `YYYY-MM-DDTHH:mm` string, so models do not change. Calendar popover with month
 * navigation and hour/minute selectors; the popover is absolutely positioned (no layout
 * shift). A Signal Forms custom control.
 */
@Component({
  selector: 'app-datetime-input',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCalendar, LucideChevronLeft, LucideChevronRight, SelectComponent],
  template: `
    <div class="relative">
      <button
        type="button"
        [id]="inputId()"
        [disabled]="disabled()"
        aria-haspopup="dialog"
        [attr.aria-expanded]="open()"
        (click)="toggle()"
        (blur)="touched.set(true)"
        class="flex w-full items-center justify-between gap-2 rounded-md border bg-surface-2 px-3 py-2.5 text-left text-sm text-fg transition-colors focus-visible:border-primary-strong disabled:opacity-60"
        [class]="invalid() ? 'border-danger' : 'border-muted'"
      >
        <span class="truncate tabular-nums" [class.text-fg-muted]="!parts()">{{ display() }}</span>
        <svg lucideCalendar [size]="16" class="shrink-0 text-fg-muted" aria-hidden="true"></svg>
      </button>

      @if (open()) {
        <div
          role="dialog"
          aria-modal="false"
          class="absolute left-0 z-30 mt-1 w-72 rounded-lg border border-muted bg-surface p-3 shadow-lg"
          (keydown.escape)="open.set(false)"
        >
          <div class="mb-2 flex items-center justify-between">
            <button type="button" (click)="shiftMonth(-1)" aria-label="‹" class="rounded p-1.5 text-fg-muted hover:bg-surface-2 hover:text-fg">
              <svg lucideChevronLeft [size]="16" aria-hidden="true"></svg>
            </button>
            <span class="text-sm font-semibold text-fg first-letter:uppercase">{{ monthLabel() }}</span>
            <button type="button" (click)="shiftMonth(1)" aria-label="›" class="rounded p-1.5 text-fg-muted hover:bg-surface-2 hover:text-fg">
              <svg lucideChevronRight [size]="16" aria-hidden="true"></svg>
            </button>
          </div>

          <div class="grid grid-cols-7 gap-y-1 text-center text-[11px] uppercase text-fg-muted">
            @for (name of weekdays(); track $index) {
              <span>{{ name }}</span>
            }
          </div>
          <div class="mt-1 grid grid-cols-7 gap-y-1">
            @for (cell of cells(); track cell.key) {
              @if (cell.day === 0) {
                <span></span>
              } @else {
                <button
                  type="button"
                  (click)="pickDay(cell.day)"
                  class="mx-auto flex size-9 items-center justify-center rounded-full text-sm tabular-nums transition-colors"
                  [class]="
                    cell.selected
                      ? 'bg-primary-strong text-white'
                      : cell.today
                        ? 'border border-primary-strong text-fg hover:bg-surface-2'
                        : 'text-fg hover:bg-surface-2'
                  "
                >
                  {{ cell.day }}
                </button>
              }
            }
          </div>

          <div class="mt-3 flex items-center gap-2 border-t border-muted pt-3">
            <div class="w-20">
              <app-select [options]="hours" [dropUp]="true" [value]="hour()" (valueChange)="setTime($event, minute())" />
            </div>
            <span class="text-fg-muted">:</span>
            <div class="w-20">
              <app-select [options]="minutes" [dropUp]="true" [value]="minute()" (valueChange)="setTime(hour(), $event)" />
            </div>
            <button
              type="button"
              (click)="open.set(false)"
              class="ml-auto bg-primary-strong px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-white"
            >
              OK
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class DatetimeInputComponent implements FormValueControl<string> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = model('');
  readonly touched = model(false);
  readonly disabled = input(false);
  readonly invalid = input(false);
  readonly inputId = input('');
  readonly placeholder = input('—');

  protected readonly hours = HOURS;
  protected readonly minutes = MINUTES;
  protected readonly open = signal(false);
  // First day of the month being browsed.
  private readonly viewMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  protected readonly parts = computed(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(this.value());
    return match
      ? { y: +match[1], m: +match[2], d: +match[3], h: match[4], min: match[5] }
      : null;
  });

  protected readonly display = computed(() => {
    const p = this.parts();
    if (!p) {
      return this.placeholder();
    }
    const date = new Date(p.y, p.m - 1, p.d);
    const text = new Intl.DateTimeFormat('es', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
    return `${text} · ${p.h}:${p.min}`;
  });

  protected readonly hour = computed(() => this.parts()?.h ?? '09');
  protected readonly minute = computed(() => {
    const raw = this.parts()?.min ?? '00';
    // The selector steps by 5 minutes; snap odd values to the nearest lower step for display.
    return pad(Math.floor(+raw / 5) * 5);
  });

  protected readonly monthLabel = computed(() =>
    new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(this.viewMonth()),
  );

  protected readonly weekdays = computed(() => {
    const base = new Date(2024, 0, 1); // a Monday
    return Array.from({ length: 7 }, (_, i) =>
      new Intl.DateTimeFormat('es', { weekday: 'narrow' }).format(new Date(base.getTime() + i * 86_400_000)),
    );
  });

  protected readonly cells = computed(() => {
    const view = this.viewMonth();
    const year = view.getFullYear();
    const month = view.getMonth();
    const leading = (new Date(year, month, 1).getDay() + 6) % 7; // Monday-first
    const total = new Date(year, month + 1, 0).getDate();
    const p = this.parts();
    const now = new Date();
    const cells: { key: string; day: number; selected: boolean; today: boolean }[] = [];
    for (let i = 0; i < leading; i++) {
      cells.push({ key: `b${i}`, day: 0, selected: false, today: false });
    }
    for (let day = 1; day <= total; day++) {
      cells.push({
        key: `d${day}`,
        day,
        selected: !!p && p.y === year && p.m === month + 1 && p.d === day,
        today: now.getFullYear() === year && now.getMonth() === month && now.getDate() === day,
      });
    }
    return cells;
  });

  protected toggle(): void {
    if (this.open()) {
      this.open.set(false);
      return;
    }
    const p = this.parts();
    const anchor = p ? new Date(p.y, p.m - 1, 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    this.viewMonth.set(anchor);
    this.open.set(true);
  }

  protected shiftMonth(delta: number): void {
    const view = this.viewMonth();
    this.viewMonth.set(new Date(view.getFullYear(), view.getMonth() + delta, 1));
  }

  protected pickDay(day: number): void {
    const view = this.viewMonth();
    this.emit(view.getFullYear(), view.getMonth() + 1, day, this.hour(), this.minute());
  }

  protected setTime(hour: string, minute: string): void {
    const p = this.parts();
    const base = p ? new Date(p.y, p.m - 1, p.d) : new Date();
    this.emit(base.getFullYear(), base.getMonth() + 1, base.getDate(), hour, minute);
  }

  private emit(y: number, m: number, d: number, h: string, min: string): void {
    this.value.set(`${y}-${pad(m)}-${pad(d)}T${h}:${min}`);
    this.touched.set(true);
  }

  @HostListener('document:pointerdown', ['$event'])
  onOutside(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}

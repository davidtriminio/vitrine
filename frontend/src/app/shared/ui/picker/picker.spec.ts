import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PickerComponent, PickerItem } from './picker';

function items(count: number): PickerItem[] {
  return Array.from({ length: count }, (_, i) => ({ id: `id${i}`, label: `Opción ${i}` }));
}

function setup(all: PickerItem[], selected: PickerItem[] = []) {
  const fixture = TestBed.createComponent(PickerComponent);
  fixture.componentRef.setInput('items', all);
  fixture.componentRef.setInput('selected', selected);
  fixture.componentRef.setInput('title', 'Categorías');
  fixture.componentRef.setInput('searchable', true);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const pills = () => root.querySelectorAll<HTMLButtonElement>('button[role="checkbox"]');
  const more = () =>
    [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('Ver más'));
  return { fixture, root, pills, more };
}

describe('PickerComponent', () => {
  it('shows up to 5 options inline and no "Ver más" button', () => {
    const { pills, more, root } = setup(items(5));

    expect(pills().length).toBe(5);
    expect(more()).toBeUndefined();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
  });

  it('emits toggled when an inline pill is clicked', () => {
    const { fixture, pills } = setup(items(3));
    const toggled: string[] = [];
    fixture.componentInstance.toggled.subscribe((id) => toggled.push(id));

    pills()[1].click();

    expect(toggled).toEqual(['id1']);
  });

  it('with more than 5 shows 5 pills plus "Ver más", which opens the modal', () => {
    const { fixture, root, pills, more } = setup(items(8));

    expect(pills().length).toBe(5);
    expect(more()).toBeDefined();
    expect(more()!.textContent).toContain('(3)');
    expect(root.querySelector('[role="dialog"]')).toBeNull();

    more()!.click();
    fixture.detectChanges();

    const dialog = root.querySelector('[role="dialog"]')!;
    expect(dialog.querySelectorAll('input[type="checkbox"]').length).toBe(8);
  });

  it('keeps chosen options visible inline even when they are beyond the first 5', () => {
    const all = items(8);
    const { root, pills } = setup(all, [all[7]]);

    expect(pills().length).toBe(6);
    expect(root.textContent).toContain('Opción 7');
  });

  it('filters the modal list locally while typing', () => {
    const { fixture, root, more } = setup(items(8));
    more()!.click();
    fixture.detectChanges();

    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'Opción 3';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(root.querySelectorAll('[role="dialog"] input[type="checkbox"]').length).toBe(1);
  });
});

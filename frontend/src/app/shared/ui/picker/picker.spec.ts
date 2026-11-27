import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PickerComponent, PickerItem } from './picker';

const ITEMS: PickerItem[] = [
  { id: 'a', label: 'Ramos' },
  { id: 'b', label: 'Arreglos' },
  { id: 'c', label: 'Plantas' },
];

function setup(selected: PickerItem[] = []) {
  const fixture = TestBed.createComponent(PickerComponent);
  fixture.componentRef.setInput('items', ITEMS);
  fixture.componentRef.setInput('selected', selected);
  fixture.componentRef.setInput('title', 'Categorías');
  fixture.componentRef.setInput('searchable', true);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return { fixture, root };
}

describe('PickerComponent', () => {
  it('shows chosen items as chips and keeps the list in a closed modal', () => {
    const { root } = setup([ITEMS[0]]);

    expect(root.textContent).toContain('Ramos');
    expect(root.querySelector('[role="dialog"]')).toBeNull();
  });

  it('opens a modal with every item and emits toggled on pick', () => {
    const { fixture, root } = setup();
    const toggled: string[] = [];
    fixture.componentInstance.toggled.subscribe((id) => toggled.push(id));

    // The last button of the chip row is the "+" button.
    const add = root.querySelector<HTMLButtonElement>('button.border-dashed')!;
    add.click();
    fixture.detectChanges();

    const dialog = root.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog!.querySelectorAll('input[type="checkbox"]').length).toBe(3);

    dialog!.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[1].click();
    expect(toggled).toEqual(['b']);
  });

  it('filters items locally while typing in the search box', () => {
    const { fixture, root } = setup();
    root.querySelector<HTMLButtonElement>('button.border-dashed')!.click();
    fixture.detectChanges();

    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'plan';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const boxes = root.querySelectorAll('[role="dialog"] input[type="checkbox"]');
    expect(boxes.length).toBe(1);
  });
});

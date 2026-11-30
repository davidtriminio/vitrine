import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { Product } from '../../catalog/domain/catalog-models';
import { EventSummary } from '../domain/event-models';
import { EventShowcaseComponent } from './event-showcase';

const EVENT: EventSummary = {
  id: 'e1',
  name: 'Graduaciones',
  slug: 'graduaciones',
  description: '',
  coverImageUrl: null,
  showOnHome: true,
  productCount: 4,
};

const PRICE = {
  currency: 'LPS',
  basePrice: 100,
  finalPrice: 100,
  savings: 0,
  hasDiscount: false,
  appliedOffer: null,
};

function product(i: number): Product {
  return {
    id: `p${i}`,
    name: `Ramo ${i}`,
    sku: `00${i}`,
    description: '',
    categoryId: 'c1',
    categoryName: 'Ramos',
    images: [],
    attributes: [],
    price: PRICE,
    variants: [{ name: null, price: PRICE }],
    isActive: true,
  };
}

function render(count: number) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(EventShowcaseComponent);
  fixture.componentRef.setInput('event', EVENT);
  fixture.componentRef.setInput('products', Array.from({ length: count }, (_, i) => product(i + 1)));
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return {
    cards: root.querySelectorAll('app-product-card').length,
    section: root.querySelector('section') as HTMLElement,
    grid: root.querySelector('section > div') as HTMLElement,
  };
}

describe('EventShowcaseComponent layout', () => {
  it('adapts the tile/product split and product columns to the number of products', () => {
    const one = render(1);
    expect(one.cards).toBe(1);
    expect(one.section.style.getPropertyValue('--showcase-cols')).toBe('minmax(0,2fr) minmax(0,1fr)');
    expect(one.grid.style.getPropertyValue('--inner-cols-lg')).toBe('minmax(0,1fr)');
  });

  it('uses three product columns for three products on large screens', () => {
    TestBed.resetTestingModule();
    const three = render(3);
    expect(three.cards).toBe(3);
    expect(three.grid.style.getPropertyValue('--inner-cols-lg')).toBe('repeat(3,minmax(0,1fr))');
  });

  it('shows at most four products, in two columns', () => {
    TestBed.resetTestingModule();
    const many = render(7);
    expect(many.cards).toBe(4);
    expect(many.grid.style.getPropertyValue('--inner-cols-lg')).toBe('repeat(2,minmax(0,1fr))');
  });
});

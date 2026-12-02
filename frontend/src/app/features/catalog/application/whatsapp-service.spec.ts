import { describe, expect, it } from 'vitest';
import { Product } from '../domain/catalog-models';
import { WhatsappService } from './whatsapp-service';

const PRICE = {
  currency: 'LPS',
  basePrice: 850,
  finalPrice: 722.5,
  savings: 127.5,
  hasDiscount: true,
  appliedOffer: null,
};

function buildProduct(): Product {
  return {
    id: 'p1',
    name: 'Ramo primaveral',
    sku: 'FLR-001',
    description: '',
    categoryId: 'c1',
    categoryName: 'Ramos',
    images: [{ url: 'https://img/1.jpg', label: null }],
    attributes: [{ key: 'Color', value: 'Rosa' }],
    price: PRICE,
    variants: [{ name: null, price: PRICE }],
    isActive: true,
  };
}

describe('WhatsappService', () => {
  const service = new WhatsappService();

  it('builds a wa.me link to the given number', () => {
    const link = service.buildLink('50499998888', buildProduct(), '');
    expect(link.startsWith('https://wa.me/50499998888?text=')).toBe(true);
  });

  it('includes name, sku, attributes and the custom note', () => {
    const link = service.buildLink('50499998888', buildProduct(), 'Para el sábado');
    const text = decodeURIComponent(link.split('text=')[1]);
    expect(text).toContain('Ramo primaveral (FLR-001)');
    expect(text).toContain('Color: Rosa');
    expect(text).toContain('Para el sábado');
  });

  it('uses the chosen variant name and price', () => {
    const variant = { name: 'Grande', price: { ...PRICE, finalPrice: 1500 } };
    const link = service.buildLink('50499998888', buildProduct(), '', variant);
    const text = decodeURIComponent(link.split('text=')[1]);
    expect(text).toContain('Tamaño: Grande');
    expect(text).toContain('Precio: L 1500.00');
  });

  it('adds the product web link when given', () => {
    const link = service.buildLink('50499998888', buildProduct(), '', null, null, 'https://tienda.com/producto/p1');
    const text = decodeURIComponent(link.split('text=')[1]);
    expect(text).toContain('Ver en la web: https://tienda.com/producto/p1');
  });

  it('omits the web link line when not given', () => {
    const text = decodeURIComponent(service.buildLink('50499998888', buildProduct(), '').split('text=')[1]);
    expect(text).not.toContain('Ver en la web');
  });

  it('sends a buyer-proposed amount flagged for confirmation instead of the listed price', () => {
    const variant = { name: 'Grande', price: { ...PRICE, finalPrice: 1500 } };
    const link = service.buildLink('50499998888', buildProduct(), '', variant, 600);
    const text = decodeURIComponent(link.split('text=')[1]);
    expect(text).toContain('Otro precio propuesto: L 600.00 (sujeto a confirmación)');
    expect(text).not.toContain('Precio: L');
    expect(text).not.toContain('Tamaño: Grande');
  });

  it('never pastes the image URL; the product link carries the preview', () => {
    const link = service.buildLink('50499998888', buildProduct(), '', null, null, 'https://api.com/share/products/p1');
    const text = decodeURIComponent(link.split('text=')[1]);
    expect(text).not.toContain('https://img/1.jpg');
    expect(text).toContain('Ver en la web: https://api.com/share/products/p1');
  });

  it('adds the chosen style name when the photo has one', () => {
    const style = { url: 'https://img/2.jpg', label: 'Rosas rojas' };
    const text = decodeURIComponent(
      service.buildLink('50499998888', buildProduct(), '', null, null, null, style).split('text=')[1],
    );
    expect(text).toContain('Estilo: Rosas rojas');
    expect(text).not.toContain('https://img/2.jpg');
  });

  it('omits the style line for an unlabeled photo', () => {
    const style = { url: 'https://img/2.jpg', label: null };
    const text = decodeURIComponent(
      service.buildLink('50499998888', buildProduct(), '', null, null, null, style).split('text=')[1],
    );
    expect(text).not.toContain('Estilo');
  });
});

import { Injectable } from '@angular/core';
import { Product, ProductImage, ProductVariant } from '../domain/catalog-models';

/**
 * Builds a wa.me deep link with a pre-filled order message (product name, SKU/id,
 * characteristics, chosen style, product link and the customer's custom note). The destination number is
 * the brand's configurable WhatsApp number — never hardcoded.
 */
@Injectable({ providedIn: 'root' })
export class WhatsappService {
  buildLink(
    whatsappNumber: string,
    product: Product,
    customMessage: string,
    variant: ProductVariant | null = null,
    customPrice: number | null = null,
    productUrl: string | null = null,
    style: ProductImage | null = null,
  ): string {
    const lines: string[] = [];
    lines.push(`Hola, me interesa este producto:`);
    lines.push(`• ${product.name} (${product.sku})`);

    if (style?.label) {
      lines.push(`• Estilo: ${style.label}`);
    }

    if (customPrice === null && variant?.name) {
      lines.push(`• Tamaño: ${variant.name}`);
    }

    for (const attribute of product.attributes) {
      lines.push(`• ${attribute.key}: ${attribute.value}`);
    }

    if (customPrice !== null) {
      // A buyer-proposed amount: flagged so the store knows to confirm it.
      lines.push(`• Otro precio propuesto: L ${customPrice.toFixed(2)} (sujeto a confirmación)`);
    } else {
      const price = variant?.price ?? product.price;
      lines.push(`• Precio: L ${price.finalPrice.toFixed(2)}`);
    }

    // Only the product link goes in the message: WhatsApp builds the image preview from it
    // (see the backend share page), so the raw image URL is never pasted.
    if (productUrl) {
      lines.push(`• Ver en la web: ${productUrl}`);
    }

    const note = customMessage.trim();
    if (note.length > 0) {
      lines.push('');
      lines.push(note);
    }

    const text = encodeURIComponent(lines.join('\n'));
    return `https://wa.me/${whatsappNumber}?text=${text}`;
  }
}

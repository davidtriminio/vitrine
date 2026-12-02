export interface ProductAttribute {
  key: string;
  value: string;
}

export interface AppliedOffer {
  id: string;
  name: string;
  type: string;
  value: number;
  iconName: string | null;
}

export interface Price {
  currency: string;
  basePrice: number;
  finalPrice: number;
  savings: number;
  hasDiscount: boolean;
  appliedOffer: AppliedOffer | null;
}

/** A product photo. A labeled photo is also a selectable style (e.g. "Rosas rojas"). */
export interface ProductImage {
  url: string;
  label: string | null;
}

/** A price option of a product (name is optional for single-price products). */
export interface ProductVariant {
  name: string | null;
  price: Price;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  categoryName: string;
  /** Photos in display order; the first is the cover. */
  images: ProductImage[];
  attributes: ProductAttribute[];
  /** Lowest price option ("from" price). */
  price: Price;
  /** Every price option; always at least one. */
  variants: ProductVariant[];
  isActive: boolean;
}

/** True when the product has more than one price option. */
export function hasMultiplePrices(product: Product): boolean {
  return product.variants.length > 1;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  /** Active products in the category; null when the API did not report it. */
  productCount: number | null;
}

export interface OfferBanner {
  id: string;
  name: string;
  iconName: string | null;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  bannerBackgroundColor: string | null;
  /** Home banner image (rectangular, shown fully opaque). */
  bannerImageUrl: string | null;
  /** Separate image tiled as a translucent full-page background on the detail page. */
  detailBackgroundImageUrl: string | null;
  /** Opacity (0..1) for the tiled detail background. Null = fully opaque. */
  detailBackgroundImageOpacity: number | null;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/** Product ordering options (mirror of the API's ProductSort). */
export type ProductSort = 'IdAsc' | 'Newest' | 'Oldest' | 'PriceAsc' | 'PriceDesc' | 'Name';

export interface CatalogFilters {
  search: string;
  categoryId: string | null;
  onlyOnOffer: boolean;
  sort: ProductSort;
  page: number;
}

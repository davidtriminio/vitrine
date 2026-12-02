import {
  Category,
  OfferBanner,
  Paged,
  Price,
  Product,
} from '../domain/catalog-models';

/** DTO mirrors of the API contract. Kept separate from domain models on purpose. */
export interface PriceDto {
  currency: string;
  basePrice: number;
  finalPrice: number;
  savings: number;
  hasDiscount: boolean;
  appliedOffer: { id: string; name: string; type: string; value: number; iconName: string | null } | null;
}

export interface ProductImageDto {
  url: string;
  label: string | null;
}

export interface ProductVariantDto {
  name: string | null;
  price: PriceDto;
}

export interface ProductDto {
  id: string;
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  categoryName: string;
  images: ProductImageDto[];
  attributes: { key: string; value: string }[];
  price: PriceDto;
  variants?: ProductVariantDto[];
  isActive: boolean;
}

function mapPrice(dto: PriceDto): Price {
  return {
    currency: dto.currency,
    basePrice: dto.basePrice,
    finalPrice: dto.finalPrice,
    savings: dto.savings,
    hasDiscount: dto.hasDiscount,
    appliedOffer: dto.appliedOffer,
  };
}

export interface PagedDto<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  productCount?: number;
}

export interface OfferBannerDto {
  id: string;
  name: string;
  iconName: string | null;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  bannerBackgroundColor: string | null;
  bannerImageUrl: string | null;
  detailBackgroundImageUrl: string | null;
  detailBackgroundImageOpacity: number | null;
}

export function mapProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    name: dto.name,
    sku: dto.sku,
    description: dto.description,
    categoryId: dto.categoryId,
    categoryName: dto.categoryName,
    images: (dto.images ?? []).map((image) => ({ url: image.url, label: image.label ?? null })),
    attributes: dto.attributes ?? [],
    price: mapPrice(dto.price),
    // Older API responses carry no variants: treat them as a single unnamed price.
    variants: dto.variants?.length
      ? dto.variants.map((variant) => ({ name: variant.name, price: mapPrice(variant.price) }))
      : [{ name: null, price: mapPrice(dto.price) }],
    isActive: dto.isActive,
  };
}

export function mapPagedProducts(dto: PagedDto<ProductDto>): Paged<Product> {
  return {
    items: dto.items.map(mapProduct),
    page: dto.page,
    pageSize: dto.pageSize,
    totalItems: dto.totalItems,
    totalPages: dto.totalPages,
  };
}

export function mapCategory(dto: CategoryDto): Category {
  return { id: dto.id, name: dto.name, slug: dto.slug, productCount: dto.productCount ?? null };
}

export function mapOfferBanner(dto: OfferBannerDto): OfferBanner {
  return {
    id: dto.id,
    name: dto.name,
    iconName: dto.iconName,
    bannerTitle: dto.bannerTitle,
    bannerSubtitle: dto.bannerSubtitle,
    bannerBackgroundColor: dto.bannerBackgroundColor,
    bannerImageUrl: dto.bannerImageUrl,
    detailBackgroundImageUrl: dto.detailBackgroundImageUrl,
    detailBackgroundImageOpacity: dto.detailBackgroundImageOpacity,
  };
}

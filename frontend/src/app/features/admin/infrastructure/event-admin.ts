/** Event as the admin sees it (includes inactive events and the chosen product ids). */
export interface EventAdmin {
  id: string;
  name: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  isActive: boolean;
  showOnHome: boolean;
  categoryIds: string[];
  productIds: string[];
  /** Active products currently shown to the public. */
  productCount: number;
}

export interface EventWriteRequest {
  name: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  isActive: boolean;
  showOnHome: boolean;
  categoryIds: string[];
  productIds: string[];
}

export interface EventAdminDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  coverImageUrl?: string | null;
  isActive: boolean;
  showOnHome?: boolean;
  categoryIds?: string[] | null;
  productIds?: string[] | null;
  productCount: number;
}

export function mapEventAdmin(dto: EventAdminDto): EventAdmin {
  return {
    id: dto.id,
    name: dto.name,
    slug: dto.slug,
    description: dto.description ?? '',
    coverImageUrl: dto.coverImageUrl ?? null,
    isActive: dto.isActive,
    showOnHome: dto.showOnHome ?? false,
    categoryIds: dto.categoryIds ?? [],
    productIds: dto.productIds ?? [],
    productCount: dto.productCount,
  };
}

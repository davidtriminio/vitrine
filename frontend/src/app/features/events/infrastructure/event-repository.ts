import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/app-config';
import { Paged, Product } from '../../catalog/domain/catalog-models';
import { PagedDto, ProductDto, mapPagedProducts } from '../../catalog/infrastructure/catalog-dtos';
import { EventSummary } from '../domain/event-models';

export interface EventSummaryDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  coverImageUrl?: string | null;
  showOnHome?: boolean;
  productCount: number;
}

export function mapEventSummary(dto: EventSummaryDto): EventSummary {
  return {
    id: dto.id,
    name: dto.name,
    slug: dto.slug,
    description: dto.description ?? '',
    coverImageUrl: dto.coverImageUrl ?? null,
    showOnHome: dto.showOnHome ?? false,
    productCount: dto.productCount,
  };
}

const PAGE_SIZE = 12;

/** Public (storefront) access to events and the products they group. */
@Injectable({ providedIn: 'root' })
export class EventRepository {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getEvents(): Observable<EventSummary[]> {
    return this.http
      .get<EventSummaryDto[]>(`${this.apiBaseUrl}/api/v1/events`)
      .pipe(map((dtos) => dtos.map(mapEventSummary)));
  }

  getEventBySlug(slug: string): Observable<EventSummary> {
    return this.http
      .get<EventSummaryDto>(`${this.apiBaseUrl}/api/v1/events/by-slug/${encodeURIComponent(slug)}`)
      .pipe(map(mapEventSummary));
  }

  getProductsByEvent(eventId: string, page: number, pageSize = PAGE_SIZE): Observable<Paged<Product>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize).set('eventId', eventId);
    return this.http
      .get<PagedDto<ProductDto>>(`${this.apiBaseUrl}/api/v1/products`, { params })
      .pipe(map(mapPagedProducts));
  }
}

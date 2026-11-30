import '../../../core/http/api_client.dart';
import '../domain/catalog_event.dart';

/// DTO -> domain model.
CatalogEvent eventFromDto(Map<String, dynamic> dto) => CatalogEvent(
      id: dto['id'] as String,
      name: dto['name'] as String,
      slug: dto['slug'] as String,
      description: (dto['description'] as String?) ?? '',
      coverImageUrl: dto['coverImageUrl'] as String?,
      isActive: dto['isActive'] as bool,
      showOnHome: (dto['showOnHome'] as bool?) ?? false,
      categoryIds: ((dto['categoryIds'] as List<dynamic>?) ?? const []).cast<String>(),
      productIds: ((dto['productIds'] as List<dynamic>?) ?? const []).cast<String>(),
      productCount: (dto['productCount'] as num?)?.toInt() ?? 0,
    );

/// Draft -> request DTO.
Map<String, dynamic> eventDraftToDto(EventDraft d) => {
      'name': d.name,
      'slug': d.slug,
      'description': d.description,
      'coverImageUrl': d.coverImageUrl,
      'isActive': d.isActive,
      'showOnHome': d.showOnHome,
      'categoryIds': d.categoryIds,
      'productIds': d.productIds,
    };

class EventRepository {
  EventRepository(this._api);

  final ApiClient _api;

  Future<List<CatalogEvent>> list() async {
    final json = await _api.get('/api/v1/events/all') as List<dynamic>;
    return json.cast<Map<String, dynamic>>().map(eventFromDto).toList();
  }

  Future<void> create(EventDraft draft) =>
      _api.post('/api/v1/events', eventDraftToDto(draft));

  Future<void> update(String id, EventDraft draft) =>
      _api.put('/api/v1/events/$id', eventDraftToDto(draft));

  Future<void> delete(String id) => _api.delete('/api/v1/events/$id');
}

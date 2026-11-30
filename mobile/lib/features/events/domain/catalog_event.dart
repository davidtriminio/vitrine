/// A themed occasion (graduations, Valentine's, Mother's Day…) that groups what suits it:
/// whole categories and/or individual products. A product shows in an event when it is chosen
/// directly or its category is.
class CatalogEvent {
  const CatalogEvent({
    required this.id,
    required this.name,
    required this.slug,
    required this.description,
    required this.coverImageUrl,
    required this.isActive,
    required this.categoryIds,
    required this.productIds,
    required this.productCount,
    this.showOnHome = false,
  });

  final String id;
  final String name;
  final String slug;
  final String description;
  final String? coverImageUrl;
  final bool isActive;
  final List<String> categoryIds;
  final List<String> productIds;

  /// Also featured on the storefront home page.
  final bool showOnHome;

  /// Active products currently shown to the public.
  final int productCount;
}

/// Editable event payload (create or update); the id is assigned by the server.
class EventDraft {
  const EventDraft({
    required this.name,
    required this.slug,
    required this.description,
    required this.coverImageUrl,
    required this.isActive,
    required this.categoryIds,
    required this.productIds,
    this.showOnHome = false,
  });

  final String name;
  final String slug;
  final String description;
  final String? coverImageUrl;
  final bool isActive;
  final List<String> categoryIds;
  final List<String> productIds;
  final bool showOnHome;
}

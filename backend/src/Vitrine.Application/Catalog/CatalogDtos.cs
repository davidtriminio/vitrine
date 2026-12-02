namespace Vitrine.Application.Catalog;

/// <summary>A page of results with paging metadata.</summary>
public sealed record PagedResponse<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int TotalItems,
    int TotalPages);

public sealed record ProductAttributeDto(string Key, string Value);

/// <summary>Summary of the offer applied to a price (null when there is no discount).</summary>
public sealed record AppliedOfferDto(Guid Id, string Name, string Type, decimal Value, string? IconName);

/// <summary>Price block: list price plus the domain-calculated final price and savings.</summary>
public sealed record PriceDto(
    string Currency,
    decimal BasePrice,
    decimal FinalPrice,
    decimal Savings,
    bool HasDiscount,
    AppliedOfferDto? AppliedOffer);

/// <summary>A product photo; a non-empty <c>Label</c> makes it a selectable style.</summary>
public sealed record ProductImageDto(string Url, string? Label = null);

/// <summary>A price option of a product (name is optional) with its own offer-aware price.</summary>
public sealed record ProductVariantResponse(string? Name, PriceDto Price);

/// <summary>Variant input: an optional name and its list price.</summary>
public sealed record ProductVariantDto(string? Name, decimal Price);

/// <summary>
/// <c>Price</c> is the lowest price option ("from" price); <c>Variants</c> always lists every
/// option (a single-price product has one unnamed variant).
/// </summary>
public sealed record ProductResponse(
    Guid Id,
    string Name,
    string Sku,
    string Description,
    Guid CategoryId,
    string CategoryName,
    IReadOnlyList<ProductImageDto> Images,
    IReadOnlyList<ProductAttributeDto> Attributes,
    PriceDto Price,
    bool IsActive,
    IReadOnlyList<ProductVariantResponse> Variants);

/// <summary>
/// When <c>Variants</c> is provided it defines the prices and <c>BasePrice</c> is ignored;
/// otherwise the product is single-price at <c>BasePrice</c>.
/// </summary>
public sealed record CreateProductRequest(
    string Name,
    string Sku,
    string Description,
    Guid CategoryId,
    decimal BasePrice,
    IReadOnlyList<ProductImageDto>? Images,
    IReadOnlyList<ProductAttributeDto>? Attributes,
    bool IsActive = true,
    IReadOnlyList<ProductVariantDto>? Variants = null);

public sealed record UpdateProductRequest(
    string Name,
    string Sku,
    string Description,
    Guid CategoryId,
    decimal BasePrice,
    IReadOnlyList<ProductImageDto>? Images,
    IReadOnlyList<ProductAttributeDto>? Attributes,
    bool IsActive,
    IReadOnlyList<ProductVariantDto>? Variants = null);

public sealed record SkuSuggestionResponse(string Sku);

/// <summary><c>ProductCount</c> counts active products; it is filled by the list endpoint (0 elsewhere).</summary>
public sealed record CategoryResponse(Guid Id, string Name, string Slug, int ProductCount = 0);

public sealed record CreateCategoryRequest(string Name, string Slug);

public sealed record UpdateCategoryRequest(string Name, string Slug);

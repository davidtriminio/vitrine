using Vitrine.Application.Common;
using Vitrine.Domain.Catalog;
using Vitrine.Domain.Common;
using Vitrine.Domain.Pricing;

namespace Vitrine.Application.Catalog;

/// <summary>Maps domain catalog types to their public DTOs.</summary>
public static class CatalogMapper
{
    public static PriceDto ToPriceDto(PriceResult price)
    {
        var applied = price.AppliedOffer is null
            ? null
            : new AppliedOfferDto(
                price.AppliedOffer.Id,
                price.AppliedOffer.Name,
                price.AppliedOffer.DiscountType.ToString(),
                price.AppliedOffer.Value,
                price.AppliedOffer.IconName);

        return new PriceDto(
            EnumParsing.CurrencyCode(price.BasePrice.Currency),
            price.BasePrice.Amount,
            price.FinalPrice.Amount,
            price.Savings.Amount,
            price.HasDiscount,
            applied);
    }

    public static ProductResponse ToResponse(
        Product product,
        string categoryName,
        PriceResult price,
        IReadOnlyList<ProductVariantResponse> variants)
    {
        var priceDto = ToPriceDto(price);

        return new ProductResponse(
            product.Id,
            product.Name,
            product.Sku,
            product.Description,
            product.CategoryId,
            categoryName,
            product.Images.Select(i => new ProductImageDto(i.Url, i.Label)).ToList(),
            product.Attributes.Select(a => new ProductAttributeDto(a.Key, a.Value)).ToList(),
            priceDto,
            product.IsActive,
            variants);
    }

    public static IEnumerable<ProductVariant>? ToDomainVariants(IReadOnlyList<ProductVariantDto>? variants) =>
        variants?.Select(v => new ProductVariant(v.Name, Money.Of(v.Price)));

    public static IEnumerable<ProductImage> ToDomainImages(IReadOnlyList<ProductImageDto>? images) =>
        (images ?? new List<ProductImageDto>())
            .Where(i => !string.IsNullOrWhiteSpace(i.Url))
            .Select(i => new ProductImage(i.Url, i.Label));

    public static CategoryResponse ToResponse(Category category) =>
        new(category.Id, category.Name, category.Slug);

    public static IEnumerable<ProductAttribute> ToDomainAttributes(IReadOnlyList<ProductAttributeDto>? attributes) =>
        (attributes ?? new List<ProductAttributeDto>())
            .Select(a => new ProductAttribute(a.Key, a.Value));
}

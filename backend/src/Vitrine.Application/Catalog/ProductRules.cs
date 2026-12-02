using Vitrine.Domain.Common;

namespace Vitrine.Application.Catalog;

/// <summary>Input limits for products written through the admin API.</summary>
public static class ProductRules
{
    public const int NameMaxLength = 120;
    public const int DescriptionMinLength = 10;
    public const int DescriptionMaxLength = 2000;
    public const decimal MinPrice = 0.01m;
    public const decimal MaxPrice = 9_999_999.99m;
    public const int MaxVariants = 12;
    public const int MaxImages = 10;
    public const int ImageUrlMaxLength = 500;

    public static void Validate(
        string name,
        string description,
        decimal basePrice,
        IReadOnlyList<ProductImageDto>? images,
        IReadOnlyList<ProductVariantDto>? variants = null)
    {
        var trimmedName = (name ?? string.Empty).Trim();
        if (trimmedName.Length == 0 || trimmedName.Length > NameMaxLength)
        {
            throw new DomainException($"Product name is required (max {NameMaxLength} characters).");
        }

        var trimmedDescription = (description ?? string.Empty).Trim();
        if (trimmedDescription.Length < DescriptionMinLength || trimmedDescription.Length > DescriptionMaxLength)
        {
            throw new DomainException(
                $"Product description is required ({DescriptionMinLength}-{DescriptionMaxLength} characters).");
        }

        if (variants is { Count: > 0 })
        {
            if (variants.Count > MaxVariants)
            {
                throw new DomainException($"A product can have at most {MaxVariants} price options.");
            }

            if (variants.Any(v => v.Price < MinPrice || v.Price > MaxPrice))
            {
                throw new DomainException($"Variant prices must be between {MinPrice} and {MaxPrice}.");
            }
        }
        else if (basePrice < MinPrice || basePrice > MaxPrice)
        {
            throw new DomainException($"Product price must be between {MinPrice} and {MaxPrice}.");
        }

        var validImages = (images ?? Array.Empty<ProductImageDto>())
            .Where(i => !string.IsNullOrWhiteSpace(i.Url))
            .ToList();
        if (validImages.Count == 0 || validImages.Count > MaxImages)
        {
            throw new DomainException($"Product needs between 1 and {MaxImages} images.");
        }

        if (validImages.Any(i => !IsSafeImageUrl(i.Url.Trim())))
        {
            throw new DomainException("Image URLs must be http(s) links or uploaded paths.");
        }

        var labels = validImages
            .Select(i => i.Label?.Trim())
            .Where(l => !string.IsNullOrEmpty(l))
            .ToList();
        if (labels.Distinct(StringComparer.OrdinalIgnoreCase).Count() != labels.Count)
        {
            throw new DomainException("Image style names must be unique within a product.");
        }
    }

    // Blocks javascript:/data: URLs that could be rendered from the catalog.
    private static bool IsSafeImageUrl(string url)
    {
        if (url.Length > ImageUrlMaxLength)
        {
            return false;
        }

        if (url.StartsWith('/') && !url.StartsWith("//", StringComparison.Ordinal))
        {
            return true;
        }

        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
            && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }
}

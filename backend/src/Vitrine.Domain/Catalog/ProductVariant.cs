using Vitrine.Domain.Common;

namespace Vitrine.Domain.Catalog;

/// <summary>
/// One purchasable price option of a product (e.g. "Small" / "Large" or "SM" / "XL").
/// The name is optional: a product with a single unnamed variant is a plain, single-price product.
/// </summary>
public sealed record ProductVariant
{
    public const int NameMaxLength = 40;

    public string? Name { get; }
    public Money Price { get; }

    public ProductVariant(string? name, Money price)
    {
        var trimmed = string.IsNullOrWhiteSpace(name) ? null : name.Trim();
        if (trimmed is { Length: > NameMaxLength })
        {
            throw new DomainException($"Variant name must be at most {NameMaxLength} characters.");
        }

        Name = trimmed;
        Price = price;
    }
}

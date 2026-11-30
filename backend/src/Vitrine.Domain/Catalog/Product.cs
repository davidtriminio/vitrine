using Vitrine.Domain.Common;

namespace Vitrine.Domain.Catalog;

/// <summary>
/// A catalog product. Holds its list price (<see cref="BasePrice"/>); the final
/// price after offers is a pure calculation (see PricingService) and is never stored.
/// </summary>
public sealed class Product
{
    /// <summary>Minimum SKU width; shorter numeric codes are left-padded with zeros.</summary>
    public const int SkuWidth = 3;

    private readonly List<string> _images = new();
    private readonly List<ProductAttribute> _attributes = new();
    private readonly List<ProductVariant> _variants = new();

    public Guid Id { get; private set; }
    public string Name { get; private set; }
    public string Sku { get; private set; }
    public string Description { get; private set; }
    public Guid CategoryId { get; private set; }
    public Money BasePrice { get; private set; }
    public bool IsActive { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    public IReadOnlyList<string> Images => _images;
    public IReadOnlyList<ProductAttribute> Attributes => _attributes;

    /// <summary>
    /// Price options. Never empty: a product stored without explicit variants (legacy rows or
    /// single-price products) exposes one unnamed variant at <see cref="BasePrice"/>.
    /// </summary>
    public IReadOnlyList<ProductVariant> Variants =>
        _variants.Count > 0 ? _variants : new[] { new ProductVariant(null, BasePrice) };

    // EF Core materialization constructor.
    private Product()
    {
        Name = string.Empty;
        Sku = string.Empty;
        Description = string.Empty;
    }

    public Product(
        Guid id,
        string name,
        string sku,
        string description,
        Guid categoryId,
        Money basePrice,
        IEnumerable<string>? images = null,
        IEnumerable<ProductAttribute>? attributes = null,
        bool isActive = true,
        DateTimeOffset? createdAt = null,
        IEnumerable<ProductVariant>? variants = null)
    {
        Id = id == Guid.Empty ? Guid.NewGuid() : id;
        CategoryId = categoryId;
        CreatedAt = createdAt ?? DateTimeOffset.UtcNow;
        IsActive = isActive;
        Name = string.Empty;
        Sku = string.Empty;
        Description = string.Empty;
        SetDetails(name, sku, description, basePrice);
        SetVariants(variants);

        if (images is not null)
        {
            _images.AddRange(images.Where(i => !string.IsNullOrWhiteSpace(i)).Select(i => i.Trim()));
        }

        if (attributes is not null)
        {
            _attributes.AddRange(attributes);
        }
    }

    public void Update(
        string name,
        string sku,
        string description,
        Guid categoryId,
        Money basePrice,
        IEnumerable<string> images,
        IEnumerable<ProductAttribute> attributes,
        bool isActive,
        IEnumerable<ProductVariant>? variants = null)
    {
        SetDetails(name, sku, description, basePrice);
        SetVariants(variants);
        CategoryId = categoryId;
        IsActive = isActive;

        _images.Clear();
        _images.AddRange(images.Where(i => !string.IsNullOrWhiteSpace(i)).Select(i => i.Trim()));

        _attributes.Clear();
        _attributes.AddRange(attributes);
    }

    private void SetDetails(string name, string sku, string description, Money basePrice)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Product name is required.");
        }

        Name = name.Trim();
        Sku = NormalizeSku(sku);
        Description = (description ?? string.Empty).Trim();
        BasePrice = basePrice;
    }

    /// <summary>
    /// Replaces the price options. With no variants the product is single-price (the given
    /// base price). Otherwise <see cref="BasePrice"/> becomes the lowest variant price — a
    /// stored "from" price kept only so the database can sort and filter by price.
    /// </summary>
    private void SetVariants(IEnumerable<ProductVariant>? variants)
    {
        _variants.Clear();
        var list = variants?.ToList() ?? new List<ProductVariant>();
        if (list.Count == 0)
        {
            return;
        }

        var duplicated = list
            .Where(v => v.Name is not null)
            .GroupBy(v => v.Name!, StringComparer.OrdinalIgnoreCase)
            .Any(g => g.Count() > 1);
        if (duplicated)
        {
            throw new DomainException("Variant names must be unique within a product.");
        }

        if (list.Count > 1 && list.Any(v => v.Name is null))
        {
            throw new DomainException("Every variant needs a name when a product has several.");
        }

        _variants.AddRange(list);
        BasePrice = Money.Of(list.Min(v => v.Price.Amount));
    }

    /// <summary>Validates a strictly-numeric SKU and left-pads it to <see cref="SkuWidth"/>.</summary>
    public static string NormalizeSku(string sku)
    {
        if (string.IsNullOrWhiteSpace(sku))
        {
            throw new DomainException("Product SKU is required.");
        }

        var trimmed = sku.Trim();
        if (!trimmed.All(char.IsDigit))
        {
            throw new DomainException("Product SKU must be numeric (digits only).");
        }

        return trimmed.PadLeft(SkuWidth, '0');
    }
}

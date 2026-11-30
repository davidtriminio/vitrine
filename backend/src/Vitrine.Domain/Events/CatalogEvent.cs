using System.Text.RegularExpressions;
using Vitrine.Domain.Common;

namespace Vitrine.Domain.Events;

/// <summary>
/// A themed occasion ("Graduaciones", "San Valentín", "Día de la madre", "Flores amarillas"…)
/// that groups what suits it: whole categories and/or individual products ("ramos"), like an
/// offer's targets. A product shows in an event when it is chosen directly or its category is.
/// A product can belong to several events. It carries no pricing rule: it only curates.
/// </summary>
public sealed class CatalogEvent
{
    public const int NameMaxLength = 120;
    public const int DescriptionMaxLength = 2000;
    public const int MaxProducts = 200;
    public const int MaxCategories = 50;

    private static readonly Regex SlugPattern = new("^[a-z0-9]+(-[a-z0-9]+)*$", RegexOptions.Compiled);

    private readonly List<Guid> _categoryIds = new();
    private readonly List<Guid> _productIds = new();

    public Guid Id { get; private set; }
    public string Name { get; private set; }
    public string Slug { get; private set; }
    public string Description { get; private set; }

    /// <summary>Optional cover image for the event card and page header.</summary>
    public string? CoverImageUrl { get; private set; }

    public bool IsActive { get; private set; }

    /// <summary>Optional: also feature this event (cover + a few products) on the storefront home page.</summary>
    public bool ShowOnHome { get; private set; }

    /// <summary>Categories shown as a whole for this event.</summary>
    public IReadOnlyList<Guid> CategoryIds => _categoryIds;

    /// <summary>Individual products ("ramos") shown for this event.</summary>
    public IReadOnlyList<Guid> ProductIds => _productIds;

    /// <summary>True when this event shows the product, directly or through its category.</summary>
    public bool Includes(Guid productId, Guid categoryId) =>
        _productIds.Contains(productId) || _categoryIds.Contains(categoryId);

    // EF Core materialization constructor.
    private CatalogEvent()
    {
        Name = string.Empty;
        Slug = string.Empty;
        Description = string.Empty;
    }

    public CatalogEvent(
        Guid id,
        string name,
        string slug,
        string? description,
        string? coverImageUrl,
        bool isActive,
        IEnumerable<Guid> productIds,
        IEnumerable<Guid>? categoryIds = null,
        bool showOnHome = false)
    {
        Id = id == Guid.Empty ? Guid.NewGuid() : id;
        Name = string.Empty;
        Slug = string.Empty;
        Description = string.Empty;
        Apply(name, slug, description, coverImageUrl, isActive, productIds, categoryIds, showOnHome);
    }

    public void Update(
        string name,
        string slug,
        string? description,
        string? coverImageUrl,
        bool isActive,
        IEnumerable<Guid> productIds,
        IEnumerable<Guid>? categoryIds = null,
        bool showOnHome = false) =>
        Apply(name, slug, description, coverImageUrl, isActive, productIds, categoryIds, showOnHome);

    /// <summary>Normalizes free text into a URL-safe slug (lowercase, hyphen-separated).</summary>
    public static string NormalizeSlug(string slug) => (slug ?? string.Empty).Trim().ToLowerInvariant();

    private void Apply(
        string name,
        string slug,
        string? description,
        string? coverImageUrl,
        bool isActive,
        IEnumerable<Guid> productIds,
        IEnumerable<Guid>? categoryIds,
        bool showOnHome)
    {
        var trimmedName = (name ?? string.Empty).Trim();
        if (trimmedName.Length == 0 || trimmedName.Length > NameMaxLength)
        {
            throw new DomainException($"Event name is required (max {NameMaxLength} characters).");
        }

        var normalizedSlug = NormalizeSlug(slug);
        if (!SlugPattern.IsMatch(normalizedSlug))
        {
            throw new DomainException("Event slug must use lowercase letters, numbers and hyphens.");
        }

        var trimmedDescription = (description ?? string.Empty).Trim();
        if (trimmedDescription.Length > DescriptionMaxLength)
        {
            throw new DomainException($"Event description is too long (max {DescriptionMaxLength} characters).");
        }

        var ids = (productIds ?? Array.Empty<Guid>()).Where(id => id != Guid.Empty).Distinct().ToList();
        if (ids.Count > MaxProducts)
        {
            throw new DomainException($"An event can have at most {MaxProducts} products.");
        }

        var categories = (categoryIds ?? Array.Empty<Guid>()).Where(id => id != Guid.Empty).Distinct().ToList();
        if (categories.Count > MaxCategories)
        {
            throw new DomainException($"An event can have at most {MaxCategories} categories.");
        }

        Name = trimmedName;
        Slug = normalizedSlug;
        Description = trimmedDescription;
        CoverImageUrl = string.IsNullOrWhiteSpace(coverImageUrl) ? null : coverImageUrl.Trim();
        IsActive = isActive;
        ShowOnHome = showOnHome;
        _categoryIds.Clear();
        _categoryIds.AddRange(categories);
        _productIds.Clear();
        _productIds.AddRange(ids);
    }
}

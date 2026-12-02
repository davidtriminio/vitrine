using Vitrine.Domain.Common;

namespace Vitrine.Domain.Catalog;

/// <summary>
/// A product photo. When it carries a <see cref="Label"/> it doubles as a selectable style
/// (e.g. "Red roses"); an unlabeled photo is just part of the gallery. Price is shared by
/// every style of a product.
/// </summary>
public sealed record ProductImage
{
    public const int LabelMaxLength = 40;

    public string Url { get; }
    public string? Label { get; }

    public ProductImage(string url, string? label = null)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            throw new DomainException("Image URL is required.");
        }

        var trimmedLabel = string.IsNullOrWhiteSpace(label) ? null : label.Trim();
        if (trimmedLabel is { Length: > LabelMaxLength })
        {
            throw new DomainException($"Image label must be at most {LabelMaxLength} characters.");
        }

        Url = url.Trim();
        Label = trimmedLabel;
    }
}

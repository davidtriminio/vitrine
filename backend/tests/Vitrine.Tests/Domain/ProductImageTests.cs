using FluentAssertions;
using Vitrine.Domain.Catalog;
using Vitrine.Domain.Common;
using Xunit;

namespace Vitrine.Tests.Domain;

public sealed class ProductImageTests
{
    [Fact]
    public void Constructor_TrimsUrlAndLabel_AndTreatsBlankLabelAsNone()
    {
        var styled = new ProductImage("  /uploads/a.jpg ", "  Red roses ");
        var plain = new ProductImage("/uploads/b.jpg", "   ");

        styled.Url.Should().Be("/uploads/a.jpg");
        styled.Label.Should().Be("Red roses");
        plain.Label.Should().BeNull();
    }

    [Fact]
    public void Constructor_RejectsEmptyUrl()
    {
        var act = () => new ProductImage(" ");

        act.Should().Throw<DomainException>();
    }

    [Fact]
    public void Constructor_RejectsTooLongLabel()
    {
        var act = () => new ProductImage("/uploads/a.jpg", new string('x', ProductImage.LabelMaxLength + 1));

        act.Should().Throw<DomainException>();
    }

    [Fact]
    public void Product_KeepsImageOrder_FirstIsCover()
    {
        var product = new Product(Guid.NewGuid(), "Bouquet", "001", "A lovely bouquet", Guid.NewGuid(),
            Money.Of(500m),
            new[] { new ProductImage("/a.jpg", "A"), new ProductImage("/b.jpg", "B") });

        product.Images.Select(i => i.Label).Should().Equal("A", "B");
    }
}

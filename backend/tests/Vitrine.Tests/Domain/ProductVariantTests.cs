using FluentAssertions;
using Vitrine.Domain.Catalog;
using Vitrine.Domain.Common;
using Vitrine.Domain.Offers;
using Vitrine.Domain.Pricing;
using Xunit;

namespace Vitrine.Tests.Domain;

public sealed class ProductVariantTests
{
    private static Product Build(params ProductVariant[] variants) =>
        new(Guid.NewGuid(), "Bouquet", "001", "A lovely bouquet", Guid.NewGuid(), Money.Of(500m),
            variants: variants);

    [Fact]
    public void NoVariants_ExposesSingleUnnamedVariantAtBasePrice()
    {
        var product = Build();

        product.Variants.Should().ContainSingle();
        product.Variants[0].Name.Should().BeNull();
        product.Variants[0].Price.Amount.Should().Be(500m);
    }

    [Fact]
    public void Variants_SetBasePriceToTheLowest()
    {
        var product = Build(
            new ProductVariant("Large", Money.Of(900m)),
            new ProductVariant("Small", Money.Of(400m)));

        product.BasePrice.Amount.Should().Be(400m);
        product.Variants.Should().HaveCount(2);
    }

    [Fact]
    public void SeveralVariants_RequireNames()
    {
        var act = () => Build(
            new ProductVariant(null, Money.Of(400m)),
            new ProductVariant("XL", Money.Of(900m)));

        act.Should().Throw<DomainException>();
    }

    [Fact]
    public void DuplicateNames_AreRejected()
    {
        var act = () => Build(
            new ProductVariant("M", Money.Of(400m)),
            new ProductVariant("m", Money.Of(900m)));

        act.Should().Throw<DomainException>();
    }

    [Fact]
    public void Offer_IsAppliedPerVariantPrice()
    {
        var now = DateTimeOffset.UtcNow;
        var product = Build(
            new ProductVariant("M", Money.Of(1000m)),
            new ProductVariant("XL", Money.Of(2000m)));
        var offer = new Offer(Guid.NewGuid(), "10%", DiscountType.Percentage, 10m,
            categoryIds: Array.Empty<Guid>(), productIds: new[] { product.Id },
            now.AddDays(-1), now.AddDays(1));

        var medium = new PricingService().CalculatePrice(product, Money.Of(1000m), new[] { offer }, now);
        var extraLarge = new PricingService().CalculatePrice(product, Money.Of(2000m), new[] { offer }, now);

        medium.FinalPrice.Amount.Should().Be(900m);
        extraLarge.FinalPrice.Amount.Should().Be(1800m);
    }
}

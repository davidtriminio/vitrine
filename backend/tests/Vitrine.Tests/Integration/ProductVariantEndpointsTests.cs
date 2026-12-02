using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Xunit;
using Vitrine.Application.Catalog;
using Vitrine.Application.Identity;

namespace Vitrine.Tests.Integration;

public sealed class ProductVariantEndpointsTests : IClassFixture<VitrineApiFactory>
{
    private readonly VitrineApiFactory _factory;

    public ProductVariantEndpointsTests(VitrineApiFactory factory) => _factory = factory;

    private async Task<HttpClient> AdminAsync()
    {
        var client = _factory.CreateClient();
        var login = await client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("admin", "Admin123!"));
        var auth = await login.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    [Fact]
    public async Task Update_PersistsPriceAndVariants()
    {
        var client = await AdminAsync();
        var categories = await client.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories");
        var categoryId = categories![0].Id;
        // Unique per run: the test database may outlive a single run.
        var sku = Random.Shared.Next(100_000, 999_999).ToString();

        var created = await client.PostAsJsonAsync("/api/v1/products", new CreateProductRequest(
            "Bouquet", sku, "A long enough description", categoryId, 500m, new[] { new ProductImageDto("https://example.com/a.jpg") }, null, true,
            new[] { new ProductVariantDto(null, 500m) }));
        created.StatusCode.Should().Be(HttpStatusCode.Created);
        var product = await created.Content.ReadFromJsonAsync<ProductResponse>();

        var update = await client.PutAsJsonAsync($"/api/v1/products/{product!.Id}", new UpdateProductRequest(
            "Bouquet", sku, "A long enough description", categoryId, 600m, new[] { new ProductImageDto("https://example.com/a.jpg") }, null, true,
            new[] { new ProductVariantDto("Small", 600m), new ProductVariantDto("Large", 900m) }));
        update.StatusCode.Should().Be(HttpStatusCode.OK);

        var reloaded = await client.GetFromJsonAsync<ProductResponse>($"/api/v1/products/{product.Id}");
        reloaded!.Variants.Select(v => (v.Name, v.Price.BasePrice))
            .Should().BeEquivalentTo(new[] { ("Small", 600m), ("Large", 900m) });

        var single = await client.PutAsJsonAsync($"/api/v1/products/{product.Id}", new UpdateProductRequest(
            "Bouquet", sku, "A long enough description", categoryId, 750m, new[] { new ProductImageDto("https://example.com/a.jpg") }, null, true,
            new[] { new ProductVariantDto(null, 750m) }));
        single.StatusCode.Should().Be(HttpStatusCode.OK);
        var again = await client.GetFromJsonAsync<ProductResponse>($"/api/v1/products/{product.Id}");
        again!.Price.BasePrice.Should().Be(750m);
    }
}

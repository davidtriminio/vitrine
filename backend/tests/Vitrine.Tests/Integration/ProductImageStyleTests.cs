using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Vitrine.Application.Catalog;
using Vitrine.Application.Identity;
using Vitrine.Infrastructure.Persistence;
using Xunit;

namespace Vitrine.Tests.Integration;

public sealed class ProductImageStyleTests : IClassFixture<VitrineApiFactory>
{
    private readonly VitrineApiFactory _factory;

    public ProductImageStyleTests(VitrineApiFactory factory) => _factory = factory;

    private async Task<HttpClient> AdminAsync()
    {
        var client = _factory.CreateClient();
        var login = await client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("admin", "Admin123!"));
        var auth = await login.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    private static async Task<(HttpResponseMessage Response, string Sku)> CreateAsync(
        HttpClient client, params ProductImageDto[] images)
    {
        var categories = await client.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories");
        var sku = Random.Shared.Next(100_000, 999_999).ToString();
        var response = await client.PostAsJsonAsync("/api/v1/products", new CreateProductRequest(
            "Styled bouquet", sku, "A long enough description", categories![0].Id, 500m, images, null));
        return (response, sku);
    }

    [Fact]
    public async Task Create_PersistsLabelsAndOrder()
    {
        var client = await AdminAsync();

        var (created, _) = await CreateAsync(client,
            new ProductImageDto("/uploads/a.jpg", "Red roses"),
            new ProductImageDto("/uploads/b.jpg"));

        created.StatusCode.Should().Be(HttpStatusCode.Created);
        var product = await created.Content.ReadFromJsonAsync<ProductResponse>();
        var reloaded = await client.GetFromJsonAsync<ProductResponse>($"/api/v1/products/{product!.Id}");
        reloaded!.Images.Select(i => (i.Url, i.Label))
            .Should().Equal(("/uploads/a.jpg", "Red roses"), ("/uploads/b.jpg", null));
    }

    [Fact]
    public async Task Create_RejectsDuplicateStyleNames()
    {
        var client = await AdminAsync();

        var (response, _) = await CreateAsync(client,
            new ProductImageDto("/uploads/a.jpg", "Red"),
            new ProductImageDto("/uploads/b.jpg", "red"));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task LegacyStringArrayColumn_StillLoadsAsUnlabeledImages()
    {
        var client = await AdminAsync();
        var (created, _) = await CreateAsync(client, new ProductImageDto("/uploads/a.jpg"));
        var product = await created.Content.ReadFromJsonAsync<ProductResponse>();

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<VitrineDbContext>();
            await db.Database.ExecuteSqlRawAsync(
                "UPDATE Products SET Images = '[\"/uploads/old1.jpg\",\"/uploads/old2.jpg\"]' WHERE Id = {0}",
                product!.Id);
        }

        var reloaded = await client.GetFromJsonAsync<ProductResponse>($"/api/v1/products/{product.Id}");
        reloaded!.Images.Select(i => (i.Url, i.Label))
            .Should().Equal(("/uploads/old1.jpg", null), ("/uploads/old2.jpg", null));
    }

    [Fact]
    public async Task SharePage_WithStyle_UsesThatPhotoAndName()
    {
        var client = await AdminAsync();
        var (created, _) = await CreateAsync(client,
            new ProductImageDto("/uploads/cover.jpg", "Cover"),
            new ProductImageDto("/uploads/second.jpg", "Blue mix"));
        var product = await created.Content.ReadFromJsonAsync<ProductResponse>();

        var html = await (await client.GetAsync($"/share/products/{product!.Id}?style=1"))
            .Content.ReadAsStringAsync();

        html.Should().Contain("/uploads/second.jpg");
        html.Should().NotContain("/uploads/cover.jpg");
        html.Should().Contain("Styled bouquet — Blue mix");
        html.Should().Contain($"/producto/{product.Id}?style=1");
    }

    [Fact]
    public async Task SharePage_WithOutOfRangeStyle_FallsBackToCover()
    {
        var client = await AdminAsync();
        var (created, _) = await CreateAsync(client, new ProductImageDto("/uploads/cover.jpg", "Cover"));
        var product = await created.Content.ReadFromJsonAsync<ProductResponse>();

        var html = await (await client.GetAsync($"/share/products/{product!.Id}?style=9"))
            .Content.ReadAsStringAsync();

        html.Should().Contain("/uploads/cover.jpg");
        html.Should().NotContain("?style=");
    }
}

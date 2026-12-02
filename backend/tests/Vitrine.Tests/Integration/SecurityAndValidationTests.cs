using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Vitrine.Application.Catalog;
using Vitrine.Application.Identity;
using Xunit;

namespace Vitrine.Tests.Integration;

public sealed class SecurityAndValidationTests : IClassFixture<VitrineApiFactory>
{
    private readonly VitrineApiFactory _factory;

    public SecurityAndValidationTests(VitrineApiFactory factory) => _factory = factory;

    private async Task<HttpClient> AuthenticatedClientAsync(string password = "Admin123!")
    {
        var client = _factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("admin", password));
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    [Fact]
    public async Task Responses_IncludeSecurityHeaders()
    {
        var response = await _factory.CreateClient().GetAsync("/api/v1/products");

        response.Headers.GetValues("X-Content-Type-Options").Should().Contain("nosniff");
        response.Headers.GetValues("X-Frame-Options").Should().Contain("DENY");
    }

    [Fact]
    public async Task ChangePassword_WithoutToken_IsUnauthorized()
    {
        var response = await _factory.CreateClient().PostAsJsonAsync("/api/v1/auth/change-password",
            new ChangePasswordRequest("Admin123!", "NewPassword1"));

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ChangePassword_WithWrongCurrent_ReturnsBadRequest()
    {
        var client = await AuthenticatedClientAsync();

        var response = await client.PostAsJsonAsync("/api/v1/auth/change-password",
            new ChangePasswordRequest("wrong-password", "NewPassword1"));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var body = await response.Content.ReadAsStringAsync();
        body.Should().Contain("\"code\":\"password.current_incorrect\"");
    }

    [Fact]
    public async Task ChangePassword_WithWeakNewPassword_ReturnsBadRequest()
    {
        var client = await AuthenticatedClientAsync();

        var response = await client.PostAsJsonAsync("/api/v1/auth/change-password",
            new ChangePasswordRequest("Admin123!", "short"));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateProduct_MissingRequiredValues_ReturnsBadRequest()
    {
        var client = await AuthenticatedClientAsync();
        var categories = await client.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories");

        var response = await client.PostAsJsonAsync("/api/v1/products",
            new CreateProductRequest("Rose", "900", string.Empty, categories![0].Id, 0m, null, null));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    // SKUs are unique and the test database can outlive a run, so never reuse a fixed one.
    private static string UniqueSku() => Random.Shared.NextInt64(1_000_000, 999_999_999).ToString();

    [Fact]
    public async Task CreateProduct_WithVariants_ReturnsAllPricesAndLowestAsHeadline()
    {
        var client = await AuthenticatedClientAsync();
        var categories = await client.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories");
        var variants = new List<ProductVariantDto> { new("Grande", 900m), new("Pequeño", 400m) };

        var response = await client.PostAsJsonAsync("/api/v1/products",
            new CreateProductRequest("Variant bouquet", UniqueSku(), "A bouquet in two sizes", categories![0].Id,
                0m, new[] { new ProductImageDto("/uploads/a.jpg") }, null, true, variants));

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var product = await response.Content.ReadFromJsonAsync<ProductResponse>();
        product!.Variants.Should().HaveCount(2);
        product.Price.BasePrice.Should().Be(400m);

        var fetched = await client.GetFromJsonAsync<ProductResponse>($"/api/v1/products/{product.Id}");
        fetched!.Variants.Select(v => v.Name).Should().BeEquivalentTo("Grande", "Pequeño");
    }

    [Fact]
    public async Task CreateProduct_WithSeveralUnnamedVariants_ReturnsBadRequest()
    {
        var client = await AuthenticatedClientAsync();
        var categories = await client.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories");
        var variants = new List<ProductVariantDto> { new(null, 900m), new(null, 400m) };

        var response = await client.PostAsJsonAsync("/api/v1/products",
            new CreateProductRequest("Bad variants", UniqueSku(), "A bouquet in two sizes", categories![0].Id,
                0m, new[] { new ProductImageDto("/uploads/a.jpg") }, null, true, variants));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}

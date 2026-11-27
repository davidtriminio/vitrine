using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Vitrine.Application.Catalog;
using Vitrine.Application.Identity;
using Xunit;

namespace Vitrine.Tests.Integration;

public sealed class CategoryDeleteTests : IClassFixture<VitrineApiFactory>
{
    private readonly VitrineApiFactory _factory;

    public CategoryDeleteTests(VitrineApiFactory factory) => _factory = factory;

    [Fact]
    public async Task Delete_CategoryWithProducts_ReturnsConflictWithCode()
    {
        var client = _factory.CreateClient();
        var login = await client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("admin", "Admin123!"));
        var auth = await login.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);

        var categories = await client.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories");
        var withProducts = categories!.First(c => c.ProductCount > 0);

        var response = await client.DeleteAsync($"/api/v1/categories/{withProducts.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.Content.ReadAsStringAsync()).Should().Contain("\"code\":\"category.has_products\"");
    }
}

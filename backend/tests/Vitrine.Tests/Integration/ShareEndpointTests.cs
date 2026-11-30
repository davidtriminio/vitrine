using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Vitrine.Application.Catalog;
using Xunit;

namespace Vitrine.Tests.Integration;

public sealed class ShareEndpointTests : IClassFixture<VitrineApiFactory>
{
    private readonly VitrineApiFactory _factory;

    public ShareEndpointTests(VitrineApiFactory factory) => _factory = factory;

    private static async Task<Guid> FirstProductIdAsync(HttpClient client)
    {
        var page = await client.GetFromJsonAsync<PagedResponseDto>("/api/v1/products");
        return page!.Items[0].Id;
    }

    private sealed record PagedResponseDto(List<ProductResponse> Items);

    [Fact]
    public async Task SharePage_WithoutFrontendBaseUrl_RedirectsToDeployedStorefrontNotLocalhost()
    {
        var client = _factory.CreateClient();
        var id = await FirstProductIdAsync(client);

        var response = await client.GetAsync($"/share/products/{id}");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var html = await response.Content.ReadAsStringAsync();
        html.Should().Contain("og:title");
        html.Should().Contain($"https://vitrine-rho-navy.vercel.app/producto/{id}");
        html.Should().NotContain("localhost:4200/producto");
    }

    [Fact]
    public async Task SharePage_WithFrontendBaseUrl_UsesIt()
    {
        var factory = _factory.WithWebHostBuilder(builder =>
            builder.ConfigureAppConfiguration((_, config) =>
                config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Frontend:BaseUrl"] = "https://tienda.example.com/"
                })));
        var client = factory.CreateClient();
        var id = await FirstProductIdAsync(client);

        var html = await (await client.GetAsync($"/share/products/{id}")).Content.ReadAsStringAsync();

        html.Should().Contain($"https://tienda.example.com/producto/{id}");
    }
}

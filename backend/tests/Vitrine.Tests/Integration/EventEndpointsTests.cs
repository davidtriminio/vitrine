using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Vitrine.Application.Catalog;
using Vitrine.Application.Events;
using Vitrine.Application.Identity;
using Xunit;

namespace Vitrine.Tests.Integration;

public sealed class EventEndpointsTests : IClassFixture<VitrineApiFactory>
{
    private readonly VitrineApiFactory _factory;

    public EventEndpointsTests(VitrineApiFactory factory) => _factory = factory;

    private sealed record ProductPage(List<ProductResponse> Items, int TotalItems);

    private async Task<HttpClient> AdminAsync()
    {
        var client = _factory.CreateClient();
        var login = await client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("admin", "Admin123!"));
        var auth = await login.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    private static string UniqueSlug(string prefix) => $"{prefix}-{Random.Shared.Next(100_000, 999_999)}";

    [Fact]
    public async Task Event_GroupsItsProducts_AndAppearsOnTheStorefront()
    {
        var admin = await AdminAsync();
        var products = (await admin.GetFromJsonAsync<ProductPage>("/api/v1/products"))!.Items;
        var picked = products.Take(2).Select(p => p.Id).ToList();
        var slug = UniqueSlug("graduaciones");

        var created = await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Graduaciones", slug, "Flores para celebrar", null, true, picked));
        created.StatusCode.Should().Be(HttpStatusCode.Created);

        var anonymous = _factory.CreateClient();
        var list = await anonymous.GetFromJsonAsync<List<EventSummaryResponse>>("/api/v1/events");
        list!.Should().Contain(e => e.Slug == slug && e.ProductCount == 2);

        var bySlug = await anonymous.GetFromJsonAsync<EventSummaryResponse>($"/api/v1/events/by-slug/{slug}");
        bySlug!.Name.Should().Be("Graduaciones");

        var eventProducts = await anonymous.GetFromJsonAsync<ProductPage>(
            $"/api/v1/products?eventId={bySlug.Id}");
        eventProducts!.Items.Select(p => p.Id).Should().BeEquivalentTo(picked);
    }

    [Fact]
    public async Task Event_CanTargetWholeCategories_AndCombineWithProducts()
    {
        var admin = await AdminAsync();
        var categories = (await admin.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories"))!;
        var withProducts = categories.First(c => c.ProductCount > 0);
        var all = (await admin.GetFromJsonAsync<ProductPage>("/api/v1/products?pageSize=100"))!.Items;
        var inCategory = all.Where(p => p.CategoryId == withProducts.Id).Select(p => p.Id).ToList();
        var outside = all.First(p => p.CategoryId != withProducts.Id).Id;
        var slug = UniqueSlug("flores-amarillas");

        var created = await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Flores amarillas", slug, null, null, true, new[] { outside }, new[] { withProducts.Id }));
        created.StatusCode.Should().Be(HttpStatusCode.Created);
        var body = await created.Content.ReadFromJsonAsync<EventResponse>();
        body!.CategoryIds.Should().Equal(withProducts.Id);

        var anonymous = _factory.CreateClient();
        var summary = await anonymous.GetFromJsonAsync<EventSummaryResponse>($"/api/v1/events/by-slug/{slug}");
        summary!.ProductCount.Should().Be(inCategory.Count + 1);

        var shown = await anonymous.GetFromJsonAsync<ProductPage>($"/api/v1/products?eventId={body.Id}&pageSize=100");
        shown!.Items.Select(p => p.Id).Should().BeEquivalentTo(inCategory.Append(outside));
    }

    [Fact]
    public async Task EventWithOnlyACategory_IsListedPublicly_AndUnknownCategoryIsRejected()
    {
        var admin = await AdminAsync();
        var category = (await admin.GetFromJsonAsync<List<CategoryResponse>>("/api/v1/categories"))!
            .First(c => c.ProductCount > 0);
        var slug = UniqueSlug("solo-categoria");

        var created = await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Solo categoría", slug, null, null, true, null, new[] { category.Id }));
        created.StatusCode.Should().Be(HttpStatusCode.Created);

        (await _factory.CreateClient().GetFromJsonAsync<List<EventSummaryResponse>>("/api/v1/events"))!
            .Should().Contain(e => e.Slug == slug);

        var unknown = await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Categoría falsa", UniqueSlug("x"), null, null, true, null, new[] { Guid.NewGuid() }));
        unknown.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ShowOnHome_IsStoredAndExposedPublicly_AndDefaultsToFalse()
    {
        var admin = await AdminAsync();
        var productId = (await admin.GetFromJsonAsync<ProductPage>("/api/v1/products"))!.Items[0].Id;
        var featured = UniqueSlug("destacado");
        var plain = UniqueSlug("normal");

        await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Destacado", featured, null, null, true, new[] { productId }, null, true));
        await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Normal", plain, null, null, true, new[] { productId }));

        var list = (await _factory.CreateClient().GetFromJsonAsync<List<EventSummaryResponse>>("/api/v1/events"))!;
        list.Single(e => e.Slug == featured).ShowOnHome.Should().BeTrue();
        list.Single(e => e.Slug == plain).ShowOnHome.Should().BeFalse();
    }

    [Fact]
    public async Task InactiveEvent_IsHiddenFromThePublic()
    {
        var admin = await AdminAsync();
        var productId = (await admin.GetFromJsonAsync<ProductPage>("/api/v1/products"))!.Items[0].Id;
        var slug = UniqueSlug("oculto");

        var created = await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Oculto", slug, null, null, false, new[] { productId }));
        var body = await created.Content.ReadFromJsonAsync<EventResponse>();

        var anonymous = _factory.CreateClient();
        (await anonymous.GetFromJsonAsync<List<EventSummaryResponse>>("/api/v1/events"))!
            .Should().NotContain(e => e.Slug == slug);
        (await anonymous.GetAsync($"/api/v1/events/by-slug/{slug}")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await anonymous.GetAsync($"/api/v1/products?eventId={body!.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        // The admin still sees it.
        (await admin.GetFromJsonAsync<List<EventResponse>>("/api/v1/events/all"))!
            .Should().Contain(e => e.Id == body.Id);
    }

    [Fact]
    public async Task EventWithoutProducts_IsNotListedPublicly()
    {
        var admin = await AdminAsync();
        var slug = UniqueSlug("vacio");
        await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Vacío", slug, null, null, true, Array.Empty<Guid>()));

        (await _factory.CreateClient().GetFromJsonAsync<List<EventSummaryResponse>>("/api/v1/events"))!
            .Should().NotContain(e => e.Slug == slug);
    }

    [Fact]
    public async Task DuplicateSlug_ReturnsConflictWithCode()
    {
        var admin = await AdminAsync();
        var slug = UniqueSlug("san-valentin");
        await admin.PostAsJsonAsync("/api/v1/events", new CreateEventRequest("San Valentín", slug, null, null, true, null));

        var again = await admin.PostAsJsonAsync("/api/v1/events", new CreateEventRequest("Otro", slug, null, null, true, null));

        again.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await again.Content.ReadAsStringAsync()).Should().Contain("\"code\":\"event.slug_exists\"");
    }

    [Fact]
    public async Task InvalidSlugOrUnknownProduct_AreRejected()
    {
        var admin = await AdminAsync();

        var badSlug = await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Mal slug", "Con Espacios", null, null, true, null));
        badSlug.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var unknown = await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Desconocido", UniqueSlug("x"), null, null, true, new[] { Guid.NewGuid() }));
        unknown.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_And_Delete_Work_AndRequireAdmin()
    {
        var admin = await AdminAsync();
        var slug = UniqueSlug("madre");
        var created = await (await admin.PostAsJsonAsync("/api/v1/events",
            new CreateEventRequest("Día de la madre", slug, null, null, true, null))).Content.ReadFromJsonAsync<EventResponse>();

        var anonymous = _factory.CreateClient();
        (await anonymous.DeleteAsync($"/api/v1/events/{created!.Id}")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var updated = await admin.PutAsJsonAsync($"/api/v1/events/{created.Id}",
            new UpdateEventRequest("Día de las madres", slug, "Texto", null, true, null));
        updated.StatusCode.Should().Be(HttpStatusCode.OK);
        (await updated.Content.ReadFromJsonAsync<EventResponse>())!.Name.Should().Be("Día de las madres");

        (await admin.DeleteAsync($"/api/v1/events/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await admin.GetAsync($"/api/v1/events/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}

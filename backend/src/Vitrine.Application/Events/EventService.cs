using Vitrine.Application.Abstractions;
using Vitrine.Application.Common;
using Vitrine.Domain.Events;

namespace Vitrine.Application.Events;

public interface IEventService
{
    /// <summary>Public: active events that have at least one active product.</summary>
    Task<IReadOnlyList<EventSummaryResponse>> ListPublicAsync(CancellationToken ct = default);

    /// <summary>Public: one active event by slug.</summary>
    Task<EventSummaryResponse> GetPublicBySlugAsync(string slug, CancellationToken ct = default);

    /// <summary>Admin: every event, including inactive ones.</summary>
    Task<IReadOnlyList<EventResponse>> ListAsync(CancellationToken ct = default);

    Task<EventResponse> GetByIdAsync(Guid id, CancellationToken ct = default);

    Task<EventResponse> CreateAsync(CreateEventRequest request, CancellationToken ct = default);

    Task<EventResponse> UpdateAsync(Guid id, UpdateEventRequest request, CancellationToken ct = default);

    Task DeleteAsync(Guid id, CancellationToken ct = default);
}

public sealed class EventService : IEventService
{
    private readonly IEventRepository _events;
    private readonly IProductRepository _products;
    private readonly IUnitOfWork _unitOfWork;

    public EventService(IEventRepository events, IProductRepository products, IUnitOfWork unitOfWork)
    {
        _events = events;
        _products = products;
        _unitOfWork = unitOfWork;
    }

    public async Task<IReadOnlyList<EventSummaryResponse>> ListPublicAsync(CancellationToken ct = default)
    {
        var events = await _events.GetActiveAsync(ct);
        var result = new List<EventSummaryResponse>();
        foreach (var catalogEvent in events)
        {
            var count = await _products.CountActiveAsync(catalogEvent.ProductIds, ct);
            if (count > 0)
            {
                result.Add(ToSummary(catalogEvent, count));
            }
        }

        return result;
    }

    public async Task<EventSummaryResponse> GetPublicBySlugAsync(string slug, CancellationToken ct = default)
    {
        var catalogEvent = await _events.GetBySlugAsync(CatalogEvent.NormalizeSlug(slug), ct);
        if (catalogEvent is null || !catalogEvent.IsActive)
        {
            throw new NotFoundException($"Event '{slug}' was not found.");
        }

        var count = await _products.CountActiveAsync(catalogEvent.ProductIds, ct);
        return ToSummary(catalogEvent, count);
    }

    public async Task<IReadOnlyList<EventResponse>> ListAsync(CancellationToken ct = default)
    {
        var events = await _events.GetAllAsync(ct);
        var result = new List<EventResponse>();
        foreach (var catalogEvent in events)
        {
            result.Add(await ToResponseAsync(catalogEvent, ct));
        }

        return result;
    }

    public async Task<EventResponse> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        var catalogEvent = await _events.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Event '{id}' was not found.");
        return await ToResponseAsync(catalogEvent, ct);
    }

    public async Task<EventResponse> CreateAsync(CreateEventRequest request, CancellationToken ct = default)
    {
        var catalogEvent = new CatalogEvent(
            Guid.NewGuid(),
            request.Name,
            request.Slug,
            request.Description,
            request.CoverImageUrl,
            request.IsActive,
            request.ProductIds ?? Array.Empty<Guid>());

        if (await _events.SlugExistsAsync(catalogEvent.Slug, null, ct))
        {
            throw new ConflictException($"An event with slug '{catalogEvent.Slug}' already exists.", "event.slug_exists");
        }

        await EnsureProductsExistAsync(catalogEvent.ProductIds, ct);

        await _events.AddAsync(catalogEvent, ct);
        await _unitOfWork.SaveChangesAsync(ct);

        return await ToResponseAsync(catalogEvent, ct);
    }

    public async Task<EventResponse> UpdateAsync(Guid id, UpdateEventRequest request, CancellationToken ct = default)
    {
        var catalogEvent = await _events.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Event '{id}' was not found.");

        catalogEvent.Update(
            request.Name,
            request.Slug,
            request.Description,
            request.CoverImageUrl,
            request.IsActive,
            request.ProductIds ?? Array.Empty<Guid>());

        if (await _events.SlugExistsAsync(catalogEvent.Slug, id, ct))
        {
            throw new ConflictException($"An event with slug '{catalogEvent.Slug}' already exists.", "event.slug_exists");
        }

        await EnsureProductsExistAsync(catalogEvent.ProductIds, ct);

        _events.Update(catalogEvent);
        await _unitOfWork.SaveChangesAsync(ct);

        return await ToResponseAsync(catalogEvent, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var catalogEvent = await _events.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Event '{id}' was not found.");

        _events.Remove(catalogEvent);
        await _unitOfWork.SaveChangesAsync(ct);
    }

    private async Task EnsureProductsExistAsync(IReadOnlyCollection<Guid> productIds, CancellationToken ct)
    {
        if (productIds.Count == 0)
        {
            return;
        }

        var existing = await _products.CountExistingAsync(productIds, ct);
        if (existing != productIds.Count)
        {
            throw new NotFoundException("One or more products of the event were not found.");
        }
    }

    private async Task<EventResponse> ToResponseAsync(CatalogEvent catalogEvent, CancellationToken ct)
    {
        var count = await _products.CountActiveAsync(catalogEvent.ProductIds, ct);
        return new EventResponse(
            catalogEvent.Id,
            catalogEvent.Name,
            catalogEvent.Slug,
            catalogEvent.Description,
            catalogEvent.CoverImageUrl,
            catalogEvent.IsActive,
            catalogEvent.ProductIds.ToList(),
            count);
    }

    private static EventSummaryResponse ToSummary(CatalogEvent catalogEvent, int productCount) =>
        new(
            catalogEvent.Id,
            catalogEvent.Name,
            catalogEvent.Slug,
            catalogEvent.Description,
            catalogEvent.CoverImageUrl,
            productCount);
}

namespace Vitrine.Application.Events;

/// <summary>Full event shape for the admin (includes the chosen product ids).</summary>
public sealed record EventResponse(
    Guid Id,
    string Name,
    string Slug,
    string Description,
    string? CoverImageUrl,
    bool IsActive,
    IReadOnlyList<Guid> CategoryIds,
    IReadOnlyList<Guid> ProductIds,
    int ProductCount);

/// <summary>Public event shape: only active events, with how many active products they show.</summary>
public sealed record EventSummaryResponse(
    Guid Id,
    string Name,
    string Slug,
    string Description,
    string? CoverImageUrl,
    int ProductCount);

public sealed record CreateEventRequest(
    string Name,
    string Slug,
    string? Description,
    string? CoverImageUrl,
    bool IsActive,
    IReadOnlyList<Guid>? ProductIds,
    IReadOnlyList<Guid>? CategoryIds = null);

public sealed record UpdateEventRequest(
    string Name,
    string Slug,
    string? Description,
    string? CoverImageUrl,
    bool IsActive,
    IReadOnlyList<Guid>? ProductIds,
    IReadOnlyList<Guid>? CategoryIds = null);

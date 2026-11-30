using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Vitrine.Application.Events;
using Vitrine.Domain.Identity;

namespace Vitrine.Api.Controllers;

[ApiController]
[Route("api/v1/events")]
public sealed class EventsController : ControllerBase
{
    private readonly IEventService _events;

    public EventsController(IEventService events) => _events = events;

    /// <summary>Public: active events that have products (for the storefront menu and page).</summary>
    [HttpGet]
    [AllowAnonymous]
    public Task<IReadOnlyList<EventSummaryResponse>> ListPublic(CancellationToken ct) =>
        _events.ListPublicAsync(ct);

    /// <summary>Public: one active event by its slug.</summary>
    [HttpGet("by-slug/{slug}")]
    [AllowAnonymous]
    public Task<EventSummaryResponse> GetBySlug(string slug, CancellationToken ct) =>
        _events.GetPublicBySlugAsync(slug, ct);

    /// <summary>Admin: every event, including inactive ones.</summary>
    [HttpGet("all")]
    [Authorize(Roles = AdminUser.AdminRole)]
    public Task<IReadOnlyList<EventResponse>> ListAll(CancellationToken ct) => _events.ListAsync(ct);

    [HttpGet("{id:guid}")]
    [Authorize(Roles = AdminUser.AdminRole)]
    public Task<EventResponse> GetById(Guid id, CancellationToken ct) => _events.GetByIdAsync(id, ct);

    [HttpPost]
    [Authorize(Roles = AdminUser.AdminRole)]
    public async Task<ActionResult<EventResponse>> Create(CreateEventRequest request, CancellationToken ct)
    {
        var created = await _events.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = AdminUser.AdminRole)]
    public Task<EventResponse> Update(Guid id, UpdateEventRequest request, CancellationToken ct) =>
        _events.UpdateAsync(id, request, ct);

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = AdminUser.AdminRole)]
    public async Task<NoContentResult> Delete(Guid id, CancellationToken ct)
    {
        await _events.DeleteAsync(id, ct);
        return NoContent();
    }
}

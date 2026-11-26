namespace Vitrine.Domain.Common;

/// <summary>
/// Raised when a domain invariant is violated. Maps to an HTTP 400/422 at the API boundary.
/// </summary>
public sealed class DomainException : Exception
{
    public DomainException(string message, string? code = null) : base(message)
    {
        Code = code;
    }

    /// <summary>Stable machine-readable code so clients can show a localized message.</summary>
    public string? Code { get; }
}

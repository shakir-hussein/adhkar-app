namespace Adhkar.Api.Contracts;

// ---------- الحساب ----------
public sealed record RegisterRequest(string Name, string Email, string Password);
public sealed record LoginRequest(string Email, string Password);
public sealed record ForgotPasswordRequest(string Email);
public sealed record ResetPasswordRequest(string Email, string Code, string NewPassword);
public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);
public sealed record AuthResponse(string Token, Guid UserId, string Name, string Email);

// ---------- المزامنة ----------
public sealed record PersonDto(Guid Id, string Name, bool IsDeleted, DateTime UpdatedAt);

public sealed record EntryDto(
    Guid Id,
    Guid PersonId,
    DateOnly Date,
    Dictionary<string, long> Counts,
    bool IsDeleted,
    DateTime UpdatedAt,
    DateTime? CreatedAt);

/// <summary>
/// يرسل الجهاز ما تغيّر عنده منذ آخر مزامنة + آخر مؤشر (Cursor) استلمه،
/// ويستلم كل ما تغيّر في الخادم بعد ذلك المؤشر (من الأجهزة الأخرى).
/// </summary>
public sealed record SyncRequest(long Cursor, List<PersonDto>? Persons, List<EntryDto>? Entries);

public sealed record SyncResponse(long Cursor, List<PersonDto> Persons, List<EntryDto> Entries, DateTime ServerTime);

// ---------- الإحصائيات ----------
public sealed record StatsResponse(Guid PersonId, DateOnly? From, DateOnly? To, long Total, Dictionary<string, long> Totals, int Days);

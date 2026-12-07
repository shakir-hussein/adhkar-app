using System.Data;
using System.Data.Common;
using Adhkar.Api.Contracts;
using Adhkar.Api.Data;
using Adhkar.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Adhkar.Api.Features;

/// <summary>
/// محرك المزامنة (Offline-first):
/// 1) يقفل صف المستخدم داخل معاملة — فتتسلسل عمليات المزامنة لنفس المستخدم من كل أجهزته.
/// 2) إن كان مع الطلب تغييرات: يرفع SyncVersion بواحد ويختم بها كل صف مُعدَّل.
/// 3) يطبّق التغييرات بقاعدة "آخر تعديل يفوز" حسب UpdatedAt القادم من الجهاز.
/// 4) يُرجع كل الصفوف التي Version فيها أكبر من مؤشر الجهاز، مع المؤشر الجديد.
/// القفل يضمن أن المؤشر لا يتخطى أي صف لم يُثبَّت بعد، فلا تضيع تغييرات بين الأجهزة.
/// </summary>
public sealed class SyncService(AdhkarDbContext db)
{
    public const int MaxPersonsPerRequest = 500;
    public const int MaxEntriesPerRequest = 2000;

    public async Task<SyncResponse> SyncAsync(Guid userId, SyncRequest req, CancellationToken ct)
    {
        var persons = req.Persons ?? [];
        var entries = req.Entries ?? [];
        var hasChanges = persons.Count + entries.Count > 0;

        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);

        var version = await LockUserAsync(userId, increment: hasChanges, tx, ct)
                      ?? throw new UnauthorizedAccessException();

        if (hasChanges)
        {
            await ApplyPersonsAsync(userId, persons, version, ct);
            await ApplyEntriesAsync(userId, entries, version, ct);
            await db.SaveChangesAsync(ct);
        }

        var cursor = Math.Max(0, req.Cursor);

        var outPersons = await db.Persons.AsNoTracking()
            .Where(p => p.UserId == userId && p.Version > cursor)
            .Select(p => new PersonDto(p.Id, p.Name, p.IsDeleted, p.ClientUpdatedAt))
            .ToListAsync(ct);

        var outEntries = (await db.Entries.AsNoTracking()
                .Where(e => e.UserId == userId && e.Version > cursor)
                .ToListAsync(ct))
            .Select(ToDto)
            .ToList();

        await tx.CommitAsync(ct);
        return new SyncResponse(version, outPersons, outEntries, DateTime.UtcNow);
    }

    /// <summary>يقفل صف المستخدم (UPDLOCK) ويُرجع رقم النسخة الحالية أو الجديدة.</summary>
    private async Task<long?> LockUserAsync(Guid userId, bool increment, IDbContextTransaction tx, CancellationToken ct)
    {
        DbConnection conn = db.Database.GetDbConnection();
        await using var cmd = conn.CreateCommand();
        cmd.Transaction = tx.GetDbTransaction();
        cmd.CommandText = increment
            ? "UPDATE dbo.Users SET SyncVersion = SyncVersion + 1 OUTPUT inserted.SyncVersion WHERE Id = @id;"
            : "SELECT SyncVersion FROM dbo.Users WITH (UPDLOCK, HOLDLOCK) WHERE Id = @id;";
        var p = cmd.CreateParameter();
        p.ParameterName = "@id";
        p.Value = userId;
        cmd.Parameters.Add(p);

        var result = await cmd.ExecuteScalarAsync(ct);
        return result is null or DBNull ? null : Convert.ToInt64(result);
    }

    private async Task ApplyPersonsAsync(Guid userId, List<PersonDto> incoming, long version, CancellationToken ct)
    {
        var ids = incoming.Select(p => p.Id).Distinct().ToList();
        var existing = await db.Persons.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id, ct);

        foreach (var dto in incoming.GroupBy(p => p.Id).Select(g => g.MaxBy(x => x.UpdatedAt)!))
        {
            var name = (dto.Name ?? "").Trim();
            if (name.Length > 60) name = name[..60];
            if (name.Length == 0 && !dto.IsDeleted) continue;

            if (existing.TryGetValue(dto.Id, out var row))
            {
                if (row.UserId != userId) continue;                 // معرّف يخص مستخدمًا آخر: تجاهل
                if (dto.UpdatedAt < row.ClientUpdatedAt) continue;  // نسخة أقدم: الخادم يفوز
                if (name.Length > 0) row.Name = name;
                row.IsDeleted = dto.IsDeleted;
                row.ClientUpdatedAt = dto.UpdatedAt;
                row.Version = version;
            }
            else
            {
                db.Persons.Add(new Person
                {
                    Id = dto.Id, UserId = userId, Name = name.Length > 0 ? name : "—",
                    IsDeleted = dto.IsDeleted, ClientUpdatedAt = dto.UpdatedAt, Version = version,
                });
            }
        }
    }

    private async Task ApplyEntriesAsync(Guid userId, List<EntryDto> incoming, long version, CancellationToken ct)
    {
        if (incoming.Count == 0) return;

        var personIds = incoming.Select(e => e.PersonId).Distinct().ToList();
        var ownedPersons = (await db.Persons
                .Where(p => p.UserId == userId && personIds.Contains(p.Id))
                .Select(p => p.Id)
                .ToListAsync(ct))
            .ToHashSet();
        // الأسماء الجديدة في نفس الطلب أُضيفت للـ ChangeTracker قبل قليل
        foreach (var p in db.ChangeTracker.Entries<Person>().Where(x => x.Entity.UserId == userId))
            ownedPersons.Add(p.Entity.Id);

        var ids = incoming.Select(e => e.Id).Distinct().ToList();
        var existing = await db.Entries.Where(e => ids.Contains(e.Id)).ToDictionaryAsync(e => e.Id, ct);

        foreach (var dto in incoming.GroupBy(e => e.Id).Select(g => g.MaxBy(x => x.UpdatedAt)!))
        {
            if (!ownedPersons.Contains(dto.PersonId)) continue;

            if (existing.TryGetValue(dto.Id, out var row))
            {
                if (row.UserId != userId || dto.UpdatedAt < row.ClientUpdatedAt) continue;
                row.PersonId = dto.PersonId;
                row.Date = dto.Date;
                Worship.ApplyCounts(row, dto.Counts);
                row.IsDeleted = dto.IsDeleted;
                row.ClientUpdatedAt = dto.UpdatedAt;
                row.Version = version;
            }
            else
            {
                var e = new Entry
                {
                    Id = dto.Id, UserId = userId, PersonId = dto.PersonId, Date = dto.Date,
                    IsDeleted = dto.IsDeleted, ClientUpdatedAt = dto.UpdatedAt, Version = version,
                    CreatedAt = dto.CreatedAt ?? dto.UpdatedAt,
                };
                Worship.ApplyCounts(e, dto.Counts);
                db.Entries.Add(e);
            }
        }
    }

    public static EntryDto ToDto(Entry e) =>
        new(e.Id, e.PersonId, e.Date, Worship.ToCounts(e), e.IsDeleted, e.ClientUpdatedAt, e.CreatedAt);
}

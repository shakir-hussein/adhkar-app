using System.Security.Claims;
using Adhkar.Api.Contracts;
using Adhkar.Api.Data;
using Adhkar.Api.Domain;
using Adhkar.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Adhkar.Api.Features;

public static class SyncEndpoints
{
    public static void MapSync(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api").RequireAuthorization();

        // المزامنة: رفع التغييرات واستلام تغييرات الأجهزة الأخرى في طلب واحد
        g.MapPost("/sync", async (SyncRequest req, ClaimsPrincipal user, SyncService sync, CancellationToken ct) =>
        {
            if ((req.Persons?.Count ?? 0) > SyncService.MaxPersonsPerRequest ||
                (req.Entries?.Count ?? 0) > SyncService.MaxEntriesPerRequest)
                return Results.BadRequest(new { message = "عدد التغييرات في الطلب كبير؛ أرسلها على دفعات" });

            return Results.Ok(await sync.SyncAsync(user.GetUserId(), req, ct));
        });

        // إحصائيات اسم معيّن في فترة (لتقارير لوحة التحكم أو التصدير)
        g.MapGet("/stats/{personId:guid}", async (Guid personId, DateOnly? from, DateOnly? to,
            ClaimsPrincipal user, AdhkarDbContext db, CancellationToken ct) =>
        {
            var uid = user.GetUserId();
            var q = db.Entries.AsNoTracking().Where(e => e.UserId == uid && e.PersonId == personId && !e.IsDeleted);
            if (from is not null) q = q.Where(e => e.Date >= from);
            if (to is not null) q = q.Where(e => e.Date <= to);

            var t = await q.GroupBy(_ => 1).Select(x => new
            {
                Istighfar = x.Sum(e => e.Istighfar), Salat = x.Sum(e => e.Salat), Hawqala = x.Sum(e => e.Hawqala),
                Tasbih = x.Sum(e => e.Tasbih), Tahlil = x.Sum(e => e.Tahlil), Takbir = x.Sum(e => e.Takbir),
                Tahmid = x.Sum(e => e.Tahmid), Istirja = x.Sum(e => e.Istirja), Hasbala = x.Sum(e => e.Hasbala),
                QuranJuz = x.Sum(e => e.QuranJuz), QuranKhatma = x.Sum(e => e.QuranKhatma),
            }).FirstOrDefaultAsync(ct);
            var days = await q.Select(e => e.Date).Distinct().CountAsync(ct);

            var sum = new Entry();
            if (t is not null)
            {
                sum.Istighfar = t.Istighfar; sum.Salat = t.Salat; sum.Hawqala = t.Hawqala;
                sum.Tasbih = t.Tasbih; sum.Tahlil = t.Tahlil; sum.Takbir = t.Takbir;
                sum.Tahmid = t.Tahmid; sum.Istirja = t.Istirja; sum.Hasbala = t.Hasbala;
                sum.QuranJuz = t.QuranJuz; sum.QuranKhatma = t.QuranKhatma;
            }
            var totals = Worship.ToCounts(sum);
            var dhikrTotal = totals.Where(kv => !kv.Key.StartsWith("quran")).Sum(kv => kv.Value);
            return Results.Ok(new StatsResponse(personId, from, to, dhikrTotal, totals, days));
        });
    }
}

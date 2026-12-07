using System.Net.Mail;
using System.Security.Claims;
using Adhkar.Api.Contracts;
using Adhkar.Api.Data;
using Adhkar.Api.Domain;
using Adhkar.Api.Infrastructure;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Adhkar.Api.Features;

public static class AuthEndpoints
{
    public static RouteGroupBuilder MapAuth(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/auth").RequireRateLimiting("auth");

        g.MapPost("/register", async (RegisterRequest req, AdhkarDbContext db, TokenService tokens,
            IPasswordHasher<AppUser> hasher, CancellationToken ct) =>
        {
            var name = req.Name?.Trim() ?? "";
            var email = NormalizeEmail(req.Email);
            var errors = new Dictionary<string, string[]>();
            if (name.Length is < 2 or > 80) errors["name"] = ["الاسم مطلوب (من 2 إلى 80 حرفًا)"];
            if (email is null) errors["email"] = ["البريد الإلكتروني غير صحيح"];
            if ((req.Password ?? "").Length < 6) errors["password"] = ["كلمة المرور 6 أحرف على الأقل"];
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            if (await db.Users.AnyAsync(u => u.Email == email, ct))
                return Results.Conflict(new { message = "هذا البريد مسجّل مسبقًا، سجّل الدخول بدلًا من ذلك" });

            var user = new AppUser { Name = name, Email = email! };
            user.PasswordHash = hasher.HashPassword(user, req.Password!);
            db.Users.Add(user);
            await db.SaveChangesAsync(ct);

            return Results.Ok(new AuthResponse(tokens.Create(user), user.Id, user.Name, user.Email));
        });

        g.MapPost("/login", async (LoginRequest req, AdhkarDbContext db, TokenService tokens,
            IPasswordHasher<AppUser> hasher, CancellationToken ct) =>
        {
            var email = NormalizeEmail(req.Email);
            var user = email is null ? null : await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
            if (user is null || hasher.VerifyHashedPassword(user, user.PasswordHash, req.Password ?? "") == PasswordVerificationResult.Failed)
                return Results.Json(new { message = "البريد أو كلمة المرور غير صحيحة" }, statusCode: StatusCodes.Status401Unauthorized);

            return Results.Ok(new AuthResponse(tokens.Create(user), user.Id, user.Name, user.Email));
        });

        // ---------- نسيت كلمة المرور: إرسال رمز من 6 أرقام للبريد ----------
        g.MapPost("/forgot-password", async (ForgotPasswordRequest req, AdhkarDbContext db, IEmailSender mail,
            IWebHostEnvironment env, ILoggerFactory logs, CancellationToken ct) =>
        {
            var log = logs.CreateLogger("Auth");
            var ok = Results.Ok(new { message = "إذا كان البريد مسجّلًا فستصلك رسالة فيها رمز من 6 أرقام خلال دقيقة" });
            var email = NormalizeEmail(req.Email);
            if (email is null) return Results.ValidationProblem(new Dictionary<string, string[]> { ["email"] = ["البريد الإلكتروني غير صحيح"] });

            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
            if (user is null) return ok; // لا نكشف هل البريد مسجّل أم لا

            var hourAgo = DateTime.UtcNow.AddHours(-1);
            if (await db.PasswordResets.CountAsync(r => r.UserId == user.Id && r.CreatedAt > hourAgo, ct) >= 5)
                return Results.Json(new { message = "طلبت رموزًا كثيرة، حاول بعد ساعة" }, statusCode: StatusCodes.Status429TooManyRequests);

            // إلغاء أي رموز سابقة لم تُستخدم
            await db.PasswordResets.Where(r => r.UserId == user.Id && !r.Used)
                .ExecuteUpdateAsync(s => s.SetProperty(r => r.Used, true), ct);

            var code = PasswordCodes.NewCode();
            db.PasswordResets.Add(new PasswordReset
            {
                UserId = user.Id,
                CodeHash = PasswordCodes.Hash(user.Id, code),
                ExpiresAt = DateTime.UtcNow.AddMinutes(PasswordCodes.ValidMinutes),
            });
            await db.SaveChangesAsync(ct);

            if (!mail.IsConfigured)
            {
                if (env.IsDevelopment())
                {
                    // للتجربة فقط: يظهر الرمز في نافذة الخادم إذا لم يُضبط البريد بعد
                    log.LogWarning("رمز استرجاع كلمة المرور لـ {Email}: {Code} (اضبط قسم Smtp لإرساله بالبريد)", email, code);
                    return ok;
                }
                return Results.Json(new { message = "خدمة البريد غير مهيأة على الخادم" }, statusCode: StatusCodes.Status503ServiceUnavailable);
            }

            try
            {
                await mail.SendAsync(email, "رمز استرجاع كلمة المرور — سجل الأذكار",
                    EmailTemplates.ResetCode(user.Name, code, PasswordCodes.ValidMinutes), ct);
            }
            catch (Exception ex)
            {
                log.LogError(ex, "فشل إرسال بريد الاسترجاع إلى {Email}", email);
                return Results.Json(new { message = "تعذر إرسال البريد الآن، حاول لاحقًا" }, statusCode: StatusCodes.Status503ServiceUnavailable);
            }
            return ok;
        });

        // ---------- تعيين كلمة مرور جديدة بالرمز ----------
        g.MapPost("/reset-password", async (ResetPasswordRequest req, AdhkarDbContext db, TokenService tokens,
            IPasswordHasher<AppUser> hasher, CancellationToken ct) =>
        {
            var bad = Results.BadRequest(new { message = "الرمز غير صحيح أو انتهت صلاحيته" });
            if ((req.NewPassword ?? "").Length < 6)
                return Results.BadRequest(new { message = "كلمة المرور الجديدة 6 أحرف على الأقل" });

            var email = NormalizeEmail(req.Email);
            var user = email is null ? null : await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
            if (user is null) return bad;

            var now = DateTime.UtcNow;
            var reset = await db.PasswordResets
                .Where(r => r.UserId == user.Id && !r.Used && r.ExpiresAt > now)
                .OrderByDescending(r => r.CreatedAt)
                .FirstOrDefaultAsync(ct);
            if (reset is null) return bad;

            if (reset.Attempts >= PasswordCodes.MaxAttempts)
            {
                reset.Used = true;
                await db.SaveChangesAsync(ct);
                return Results.BadRequest(new { message = "تجاوزت عدد المحاولات، اطلب رمزًا جديدًا" });
            }

            if (!PasswordCodes.Matches(user.Id, (req.Code ?? "").Trim(), reset.CodeHash))
            {
                reset.Attempts++;
                await db.SaveChangesAsync(ct);
                return bad;
            }

            reset.Used = true;
            user.PasswordHash = hasher.HashPassword(user, req.NewPassword!);
            user.TokenVersion++; // تسجيل خروج كل الأجهزة الأخرى
            await db.SaveChangesAsync(ct);
            return Results.Ok(new AuthResponse(tokens.Create(user), user.Id, user.Name, user.Email));
        });

        // ---------- تغيير كلمة المرور (وأنت مسجّل الدخول) ----------
        g.MapPost("/change-password", async (ChangePasswordRequest req, ClaimsPrincipal principal, AdhkarDbContext db,
            TokenService tokens, IPasswordHasher<AppUser> hasher, CancellationToken ct) =>
        {
            var id = principal.GetUserId();
            var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);
            if (user is null) return Results.Unauthorized();

            if (hasher.VerifyHashedPassword(user, user.PasswordHash, req.CurrentPassword ?? "") == PasswordVerificationResult.Failed)
                return Results.BadRequest(new { message = "كلمة المرور الحالية غير صحيحة" });
            if ((req.NewPassword ?? "").Length < 6)
                return Results.BadRequest(new { message = "كلمة المرور الجديدة 6 أحرف على الأقل" });

            user.PasswordHash = hasher.HashPassword(user, req.NewPassword!);
            user.TokenVersion++;
            await db.SaveChangesAsync(ct);
            return Results.Ok(new AuthResponse(tokens.Create(user), user.Id, user.Name, user.Email));
        }).RequireAuthorization();

        app.MapGet("/api/me", async (ClaimsPrincipal principal, AdhkarDbContext db, CancellationToken ct) =>
        {
            var id = principal.GetUserId();
            var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
            return u is null ? Results.Unauthorized() : Results.Ok(new { u.Id, u.Name, u.Email });
        }).RequireAuthorization();

        return g;
    }

    internal static string? NormalizeEmail(string? raw)
    {
        var s = raw?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(s) || s.Length > 200) return null;
        return MailAddress.TryCreate(s, out _) ? s : null;
    }
}

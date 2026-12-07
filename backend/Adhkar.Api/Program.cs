using System.Threading.RateLimiting;
using Adhkar.Api.Data;
using Adhkar.Api.Domain;
using Adhkar.Api.Features;
using Adhkar.Api.Infrastructure;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ---------- الإعدادات ----------
var jwt = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
if (jwt.Key.Length < 32)
    throw new InvalidOperationException("Jwt:Key يجب أن يكون 32 حرفًا على الأقل (ضعه في appsettings أو متغير بيئة Jwt__Key).");

builder.Services.AddSingleton(jwt);
builder.Services.AddSingleton<TokenService>();
builder.Services.AddScoped<SyncService>();
builder.Services.AddScoped<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();

// البريد (لإرسال رمز استرجاع كلمة المرور)
var smtp = builder.Configuration.GetSection("Smtp").Get<SmtpOptions>() ?? new SmtpOptions();
builder.Services.AddSingleton(smtp);
builder.Services.AddSingleton<IEmailSender, SmtpEmailSender>();

builder.Services.AddDbContext<AdhkarDbContext>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("Default")));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false; // نُبقي "sub" كما هو
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true, ValidIssuer = jwt.Issuer,
            ValidateAudience = true, ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true, IssuerSigningKey = jwt.SigningKey(),
            ValidateLifetime = true, ClockSkew = TimeSpan.FromMinutes(2),
        };
        // التوكن يُرفض إذا تغيّرت كلمة المرور بعد إصداره (رقم النسخة tv لا يطابق)
        o.Events = new JwtBearerEvents
        {
            OnTokenValidated = async ctx =>
            {
                var sub = ctx.Principal?.FindFirst("sub")?.Value;
                if (!Guid.TryParse(sub, out var userId)) { ctx.Fail("invalid subject"); return; }
                var tv = int.TryParse(ctx.Principal!.FindFirst("tv")?.Value, out var v) ? v : 0;
                var db = ctx.HttpContext.RequestServices.GetRequiredService<AdhkarDbContext>();
                var current = await db.Users.AsNoTracking().Where(u => u.Id == userId)
                    .Select(u => (int?)u.TokenVersion).FirstOrDefaultAsync(ctx.HttpContext.RequestAborted);
                if (current is null || current.Value != tv) ctx.Fail("token revoked");
            },
        };
    });
builder.Services.AddAuthorization();

// تطبيق الويب (نسخة الكمبيوتر) يعمل من نطاق آخر؛ التوثيق بالتوكن وليس الكوكيز
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

// حماية تسجيل الدخول من التخمين
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "anon",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase);

var app = builder.Build();

// إنشاء قاعدة البيانات تلقائيًا أول مرة (أو استخدم Database/schema.sql يدويًا)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AdhkarDbContext>();
    if (app.Configuration.GetValue("Database:AutoCreate", true))
    {
        await db.Database.EnsureCreatedAsync();
        await DbUpgrade.RunAsync(db); // يضيف الجداول/الأعمدة الجديدة لقاعدة موجودة دون حذف بياناتها
    }
}

app.UseDefaultFiles();   // نسخة الكمبيوتر (ويب) داخل wwwroot
app.UseStaticFiles();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { app = "Adhkar.Api", status = "ok", time = DateTime.UtcNow }));
if (!File.Exists(Path.Combine(app.Environment.WebRootPath ?? "wwwroot", "index.html")))
    app.MapGet("/", () => Results.Ok(new { app = "Adhkar.Api", status = "ok", time = DateTime.UtcNow }));
app.MapAuth();
app.MapSync();
// رابط دائم لتحميل تطبيق الأندرويد: ضع الملف في مجلد downloads باسم adhkar.apk
app.MapGet("/adhkar.apk", (IWebHostEnvironment env) =>
{
    var path = Path.Combine(env.ContentRootPath, "downloads", "adhkar.apk");
    return File.Exists(path)
        ? Results.File(path, "application/vnd.android.package-archive", "adhkar.apk", enableRangeProcessing: true)
        : Results.NotFound(new { message = "ملف التطبيق غير موجود بعد" });
});

// مسار /api غير موجود: 404 (وليس صفحة التطبيق)
app.MapFallback("/api/{**rest}", () => Results.NotFound(new { message = "المسار غير موجود" }));
// أي مسار آخر يفتح تطبيق الويب
app.MapFallbackToFile("index.html");

app.Run();

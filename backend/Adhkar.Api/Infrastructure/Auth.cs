using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Adhkar.Api.Domain;
using Microsoft.IdentityModel.Tokens;

namespace Adhkar.Api.Infrastructure;

public sealed class JwtOptions
{
    public string Issuer { get; set; } = "Adhkar.Api";
    public string Audience { get; set; } = "Adhkar.App";
    /// <summary>مفتاح سري طويل (32 حرفًا على الأقل). غيّره في الإنتاج!</summary>
    public string Key { get; set; } = "";
    public int ExpiryDays { get; set; } = 90;

    public SymmetricSecurityKey SigningKey() => new(Encoding.UTF8.GetBytes(Key));
}

public sealed class TokenService(JwtOptions options)
{
    public string Create(AppUser user)
    {
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim("name", user.Name),
            new Claim("tv", user.TokenVersion.ToString()),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        };

        var token = new JwtSecurityToken(
            issuer: options.Issuer,
            audience: options.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddDays(options.ExpiryDays),
            signingCredentials: new SigningCredentials(options.SigningKey(), SecurityAlgorithms.HmacSha256));

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

public static class ClaimsExtensions
{
    public static Guid GetUserId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue(JwtRegisteredClaimNames.Sub) ?? user.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(raw, out var id) ? id : throw new UnauthorizedAccessException();
    }
}

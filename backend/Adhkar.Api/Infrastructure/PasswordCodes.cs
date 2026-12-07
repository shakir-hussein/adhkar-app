using System.Security.Cryptography;
using System.Text;

namespace Adhkar.Api.Infrastructure;

/// <summary>توليد رموز الاسترجاع ومقارنتها. الرمز لا يُخزَّن كما هو، بل بصمته (SHA-256).</summary>
public static class PasswordCodes
{
    public const int ValidMinutes = 15;
    public const int MaxAttempts = 5;

    public static string NewCode() => RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    public static string Hash(Guid userId, string code) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{userId:N}:{Normalize(code)}")));

    public static bool Matches(Guid userId, string code, string storedHash) =>
        CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(Hash(userId, code)),
            Encoding.ASCII.GetBytes(storedHash));

    /// <summary>يقبل الرمز بالأرقام العربية أو الإنجليزية.</summary>
    private static string Normalize(string code)
    {
        var sb = new StringBuilder(code.Length);
        foreach (var c in code)
        {
            if (c is >= '0' and <= '9') sb.Append(c);
            else if (c is >= '٠' and <= '٩') sb.Append((char)('0' + (c - '٠')));
            else if (c is >= '۰' and <= '۹') sb.Append((char)('0' + (c - '۰')));
        }
        return sb.ToString();
    }
}

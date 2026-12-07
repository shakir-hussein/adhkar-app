using System.Net;
using System.Net.Mail;
using System.Text;

namespace Adhkar.Api.Infrastructure;

/// <summary>إعدادات البريد (قسم "Smtp" في appsettings.json).</summary>
public sealed class SmtpOptions
{
    public string Host { get; set; } = "";
    public int Port { get; set; } = 587;
    public bool EnableSsl { get; set; } = true;
    public string User { get; set; } = "";
    public string Password { get; set; } = "";
    public string From { get; set; } = "";
    public string FromName { get; set; } = "سجل الأذكار والعبادات";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Host) && !string.IsNullOrWhiteSpace(From);
}

public interface IEmailSender
{
    bool IsConfigured { get; }
    Task SendAsync(string to, string subject, string html, CancellationToken ct);
}

public sealed class SmtpEmailSender(SmtpOptions o) : IEmailSender
{
    public bool IsConfigured => o.IsConfigured;

    public async Task SendAsync(string to, string subject, string html, CancellationToken ct)
    {
        using var client = new SmtpClient(o.Host, o.Port)
        {
            EnableSsl = o.EnableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Credentials = string.IsNullOrEmpty(o.User) ? null : new NetworkCredential(o.User, o.Password),
        };
        using var msg = new MailMessage(new MailAddress(o.From, o.FromName, Encoding.UTF8), new MailAddress(to))
        {
            Subject = subject,
            SubjectEncoding = Encoding.UTF8,
            Body = html,
            BodyEncoding = Encoding.UTF8,
            IsBodyHtml = true,
        };
        await client.SendMailAsync(msg, ct);
    }
}

public static class EmailTemplates
{
    public static string ResetCode(string name, string code, int minutes) => $"""
        <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#f8f6ef;padding:24px">
          <div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e4dccb">
            <div style="background:#0e4a36;color:#f6efd9;padding:22px;text-align:center">
              <div style="color:#e9cf87;font-size:16px">بسم الله الرحمن الرحيم</div>
              <div style="font-size:24px;font-weight:bold;margin-top:4px">سجل الأذكار والعبادات</div>
            </div>
            <div style="height:5px;background:#c9a24a"></div>
            <div style="padding:24px;color:#13261e;font-size:16px;line-height:1.8">
              <p>السلام عليكم {WebUtility.HtmlEncode(name)}،</p>
              <p>رمز استرجاع كلمة المرور:</p>
              <div style="font-size:34px;font-weight:bold;letter-spacing:8px;text-align:center;background:#f1ecdd;border-radius:12px;padding:14px;color:#0e4a36;direction:ltr">{code}</div>
              <p style="color:#5d6f66;font-size:14px">الرمز صالح لمدة {minutes} دقيقة. إذا لم تطلب استرجاع كلمة المرور فتجاهل هذه الرسالة.</p>
            </div>
            <div style="background:#0e4a36;color:#cfe0d5;text-align:center;padding:14px;font-size:13px">
              برمجة وتصميم المهندس شاكر حسين (أبو راشد) — 0550155368 — shukomn@gmail.com
            </div>
          </div>
        </div>
        """;
}

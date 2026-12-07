namespace Adhkar.Api.Domain;

/// <summary>صاحب الحساب — كل بياناته (الأسماء والقراءات) خاصة به.</summary>
public sealed class AppUser
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";

    /// <summary>عدّاد تزامن يزيد مع كل عملية رفع؛ كل صف يُختم برقم النسخة التي عُدِّل فيها.</summary>
    public long SyncVersion { get; set; }

    /// <summary>يزيد عند تغيير كلمة المرور، فتُلغى كل الجلسات (التوكنات) القديمة على الأجهزة الأخرى.</summary>
    public int TokenVersion { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>رمز استرجاع كلمة المرور (6 أرقام) — يُخزَّن مُجزّأً (Hash) وصالح لمدة محدودة.</summary>
public sealed class PasswordReset
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string CodeHash { get; set; } = "";
    public DateTime ExpiresAt { get; set; }
    public int Attempts { get; set; }
    public bool Used { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>اسم الشخص الذي تُسجَّل له الأذكار (مثلاً: أبو راشد، راشد…).</summary>
public sealed class Person : ISyncEntity
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Name { get; set; } = "";

    public long Version { get; set; }
    public DateTime ClientUpdatedAt { get; set; }
    public bool IsDeleted { get; set; }
}

/// <summary>قراءة واحدة: أعداد العبادات التسع لشخص في تاريخ معيّن.</summary>
public sealed class Entry : ISyncEntity
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid PersonId { get; set; }
    public DateOnly Date { get; set; }

    public long Istighfar { get; set; }   // الاستغفار
    public long Salat { get; set; }       // الصلاة على النبي ﷺ
    public long Hawqala { get; set; }     // الحوقلة
    public long Tasbih { get; set; }      // التسبيح
    public long Tahlil { get; set; }      // التهليل
    public long Takbir { get; set; }      // التكبير
    public long Tahmid { get; set; }      // التحميد
    public long Istirja { get; set; }     // الاسترجاع
    public long Hasbala { get; set; }     // الحسبلة
    public long QuranJuz { get; set; }    // قراءة القرآن (أجزاء)
    public long QuranKhatma { get; set; } // ختمات القرآن

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long Version { get; set; }
    public DateTime ClientUpdatedAt { get; set; }
    public bool IsDeleted { get; set; }
}

public interface ISyncEntity
{
    Guid Id { get; }
    Guid UserId { get; }
    long Version { get; set; }
    DateTime ClientUpdatedAt { get; set; }
    bool IsDeleted { get; set; }
}

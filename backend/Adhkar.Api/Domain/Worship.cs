namespace Adhkar.Api.Domain;

/// <summary>
/// قائمة العبادات الثابتة. المفتاح (Key) هو نفسه المستخدم في تطبيق الجوال،
/// والدالتان تنقلان القيم بين كائن Entry وقاموس المفاتيح.
/// </summary>
public static class Worship
{
    public const long MaxPerEntry = 10_000_000;

    public static readonly IReadOnlyList<(string Key, string Name)> All =
    [
        ("istighfar", "الاستغفار"),
        ("salat", "الصلاة على النبي"),
        ("hawqala", "الحوقلة"),
        ("tasbih", "التسبيح"),
        ("tahlil", "التهليل"),
        ("takbir", "التكبير"),
        ("tahmid", "التحميد"),
        ("istirja", "الاسترجاع"),
        ("hasbala", "الحسبلة"),
        ("quranJuz", "قراءة القرآن (أجزاء)"),
        ("quranKhatma", "ختمات القرآن"),
    ];

    public static Dictionary<string, long> ToCounts(Entry e) => new()
    {
        ["istighfar"] = e.Istighfar,
        ["salat"] = e.Salat,
        ["hawqala"] = e.Hawqala,
        ["tasbih"] = e.Tasbih,
        ["tahlil"] = e.Tahlil,
        ["takbir"] = e.Takbir,
        ["tahmid"] = e.Tahmid,
        ["istirja"] = e.Istirja,
        ["hasbala"] = e.Hasbala,
        ["quranJuz"] = e.QuranJuz,
        ["quranKhatma"] = e.QuranKhatma,
    };

    public static void ApplyCounts(Entry e, IReadOnlyDictionary<string, long>? counts)
    {
        long Get(string k) => counts is not null && counts.TryGetValue(k, out var v) ? Math.Clamp(v, 0, MaxPerEntry) : 0;
        e.Istighfar = Get("istighfar");
        e.Salat = Get("salat");
        e.Hawqala = Get("hawqala");
        e.Tasbih = Get("tasbih");
        e.Tahlil = Get("tahlil");
        e.Takbir = Get("takbir");
        e.Tahmid = Get("tahmid");
        e.Istirja = Get("istirja");
        e.Hasbala = Get("hasbala");
        e.QuranJuz = Get("quranJuz");
        e.QuranKhatma = Get("quranKhatma");
    }
}

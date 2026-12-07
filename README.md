# سجل الأذكار والعبادات — Adhkar Tracker

تطبيق لتسجيل الأذكار اليومية وقراءة القرآن الكريم ومتابعة مجاميعها، يعمل على **أندرويد** و**الويب/الكمبيوتر** مع **مزامنة تلقائية** بين الأجهزة ويعمل **بدون إنترنت**.

> هذا التطبيق صدقة جارية عن والدي **حسين عبد القادر** — رحمه الله وغفر له. لا تنسوه من صالح دعائكم.

🌐 **الموقع:** https://adhkar-aburashid.runasp.net
📱 **تطبيق الأندرويد:** https://adhkar-aburashid.runasp.net/adhkar.apk

---

## المزايا
- تسجيل ٩ أذكار: الاستغفار، الصلاة على النبي ﷺ، الحوقلة، التسبيح، التهليل، التكبير، التحميد، الاسترجاع، الحسبلة
- عدّادات القرآن الكريم: الأجزاء المقروءة، والختمات، وتقدّم الختمة الحالية
- عدة أسماء (أفراد العائلة)، لكل اسم سجله ومجاميعه
- مجاميع لليوم / آخر ٧ أيام / الشهر / الكل، والتاريخ الميلادي والهجري (أم القرى)
- يعمل بدون إنترنت (Offline-first) ويزامن تلقائيًا عند الاتصال
- حسابات مستخدمين، نسيت كلمة المرور (رمز بالبريد)، تغيير كلمة المرور مع إلغاء الجلسات الأخرى
- نسخ السجل بصيغة جدول للصقه في Excel
- واجهة عربية من اليمين لليسار بتصميم إسلامي (خط أميري وتجوّل)

## التقنيات

| الطبقة | التقنيات |
|---|---|
| **الواجهة (جوال + ويب)** | TypeScript · React Native · Expo · React Native Web · AsyncStorage · react-native-svg |
| **الخادم** | C# 12 · .NET 8 · ASP.NET Core Minimal APIs · Entity Framework Core 8 · JWT · Rate Limiting |
| **قاعدة البيانات** | SQL Server · T-SQL |
| **النشر** | EAS Build (APK) · WebDeploy · IIS (MonsterASP.NET) · Let's Encrypt |

```
TypeScript + React Native (Expo)  ←→  C# + ASP.NET Core 8 + EF Core  ←→  SQL Server
     Android + Web (PC)              REST API · JWT · Offline Sync         T-SQL
```

## خوارزمية المزامنة (باختصار)
- كل مستخدم له عدّاد `SyncVersion`؛ كل عملية رفع تزيده وتختم الصفوف المعدّلة بـ `Version`.
- الجهاز يرسل تغييراته المحلية (`dirty`) مع آخر مؤشر (`cursor`) ويستلم كل ما تغيّر بعده — في طلب واحد `POST /api/sync`.
- قفل صف المستخدم (`UPDLOCK`) داخل معاملة يضمن تسلسل مزامنة أجهزة المستخدم نفسه فلا تضيع تغييرات.
- حل التعارض: آخر تعديل يفوز (Last-Writer-Wins)، والحذف ناعم (`IsDeleted`) ليصل لكل الأجهزة.
- المعرّفات (GUID) يولّدها الجهاز → إنشاء بدون إنترنت + عمليات آمنة عند إعادة الإرسال (Idempotent).

التفاصيل في `backend/Adhkar.Api/Features/SyncService.cs` و `mobile/src/store.tsx`.

## هيكل المشروع
```
backend/
  Adhkar.sln
  Database/schema.sql            سكربت قاعدة البيانات + View للمجاميع اليومية
  Adhkar.Api/
    Domain/                      الكيانات وقائمة العبادات
    Data/                        DbContext + DbUpgrade (تحديث قاعدة موجودة)
    Contracts/                   DTOs
    Infrastructure/              JWT, البريد, رموز الاسترجاع
    Features/                    Auth, Sync, Stats
    downloads/                   مكان ملف adhkar.apk على الخادم
    Adhkar.postman_collection    (في مجلد backend) طلبات للتجربة
mobile/
  App.tsx
  scripts/build-web.js           يبني نسخة الويب ويضعها في wwwroot الخادم
  src/
    model.ts  store.tsx  api.ts  config.ts  theme.ts  MainScreen.tsx
    components/                  الترويسة، البطاقات، المجاميع، السجل، العدّاد، الحساب…
```

## التشغيل محليًا

### الخادم
1. ثبّت .NET 8 SDK و SQL Server.
2. عدّل `backend/Adhkar.Api/appsettings.json`: سلسلة الاتصال و `Jwt:Key` (32 حرفًا على الأقل).
3. ```bash
   cd backend/Adhkar.Api
   dotnet run
   ```
   يعمل على `http://0.0.0.0:5080` وينشئ قاعدة البيانات تلقائيًا.

### التطبيق
```bash
cd mobile
npm install
npx expo start          # الجوال عبر Expo Go، أو اضغط w للويب
npm run build:web       # بناء نسخة الويب داخل الخادم
eas build -p android --profile preview   # بناء APK
```
عنوان الخادم في `mobile/app.json` ← `expo.extra.apiUrl`.

### النشر
انسخ `appsettings.Production.example.json` إلى `appsettings.Production.json` وضع بيانات قاعدة الاستضافة (هذا الملف لا يُرفع على GitHub)، ثم انشر من Visual Studio.

---

**برمجة وتصميم:** المهندس شاكر حسين (أبو راشد) — Eng. Shakir Hussein (Abu Rashid)
📞 0550155368 · ✉️ shukomn@gmail.com

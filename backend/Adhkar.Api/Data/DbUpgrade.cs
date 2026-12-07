using Microsoft.EntityFrameworkCore;

namespace Adhkar.Api.Data;

/// <summary>
/// تحديث قاعدة موجودة مسبقًا بدون حذف بياناتها (لأن EnsureCreated لا يضيف أعمدة أو جداول جديدة).
/// كل أمر محمي بـ IF فيمكن تشغيله في كل مرة بأمان.
/// </summary>
public static class DbUpgrade
{
    public static Task RunAsync(AdhkarDbContext db) => db.Database.ExecuteSqlRawAsync("""
        IF COL_LENGTH('dbo.Users', 'TokenVersion') IS NULL
            ALTER TABLE dbo.Users ADD TokenVersion INT NOT NULL CONSTRAINT DF_Users_TokenVersion DEFAULT 0;

        IF COL_LENGTH('dbo.Entries', 'QuranJuz') IS NULL
            ALTER TABLE dbo.Entries ADD QuranJuz BIGINT NOT NULL CONSTRAINT DF_Entries_QuranJuz DEFAULT 0;
        IF COL_LENGTH('dbo.Entries', 'QuranKhatma') IS NULL
            ALTER TABLE dbo.Entries ADD QuranKhatma BIGINT NOT NULL CONSTRAINT DF_Entries_QuranKhatma DEFAULT 0;

        IF OBJECT_ID('dbo.PasswordResets', 'U') IS NULL
        BEGIN
            CREATE TABLE dbo.PasswordResets (
                Id        UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_PasswordResets PRIMARY KEY,
                UserId    UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_PasswordResets_Users_UserId REFERENCES dbo.Users(Id) ON DELETE CASCADE,
                CodeHash  NVARCHAR(128)    NOT NULL,
                ExpiresAt DATETIME2        NOT NULL,
                Attempts  INT              NOT NULL,
                Used      BIT              NOT NULL,
                CreatedAt DATETIME2        NOT NULL
            );
            CREATE INDEX IX_PasswordResets_UserId ON dbo.PasswordResets(UserId);
        END
        """);
}

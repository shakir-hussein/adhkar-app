/* =========================================================
   قاعدة بيانات سجل الأذكار والعبادات — SQL Server
   (اختياري: الـ API ينشئها تلقائيًا عند أول تشغيل)
   ========================================================= */
IF DB_ID(N'AdhkarAppDb') IS NULL CREATE DATABASE AdhkarAppDb;
GO
USE AdhkarAppDb;
GO

CREATE TABLE dbo.Users (
    Id            UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
    Name          NVARCHAR(80)     NOT NULL,
    Email         NVARCHAR(200)    NOT NULL,
    PasswordHash  NVARCHAR(500)    NOT NULL,
    SyncVersion   BIGINT           NOT NULL CONSTRAINT DF_Users_SyncVersion DEFAULT 0,
    TokenVersion  INT              NOT NULL CONSTRAINT DF_Users_TokenVersion DEFAULT 0,
    CreatedAt     DATETIME2        NOT NULL
);
CREATE UNIQUE INDEX IX_Users_Email ON dbo.Users(Email);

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

CREATE TABLE dbo.Persons (
    Id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Persons PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_Persons_Users REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    Name            NVARCHAR(60)     NOT NULL,
    Version         BIGINT           NOT NULL,
    ClientUpdatedAt DATETIME2        NOT NULL,
    IsDeleted       BIT              NOT NULL
);
CREATE INDEX IX_Persons_UserId_Version ON dbo.Persons(UserId, Version);

CREATE TABLE dbo.Entries (
    Id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Entries PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_Entries_Users REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    PersonId        UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_Entries_Persons REFERENCES dbo.Persons(Id),
    [Date]          DATE             NOT NULL,
    Istighfar       BIGINT NOT NULL,  -- الاستغفار
    Salat           BIGINT NOT NULL,  -- الصلاة على النبي
    Hawqala         BIGINT NOT NULL,  -- الحوقلة
    Tasbih          BIGINT NOT NULL,  -- التسبيح
    Tahlil          BIGINT NOT NULL,  -- التهليل
    Takbir          BIGINT NOT NULL,  -- التكبير
    Tahmid          BIGINT NOT NULL,  -- التحميد
    Istirja         BIGINT NOT NULL,  -- الاسترجاع
    Hasbala         BIGINT NOT NULL,  -- الحسبلة
    QuranJuz        BIGINT NOT NULL CONSTRAINT DF_Entries_QuranJuz DEFAULT 0,    -- قراءة القرآن (أجزاء)
    QuranKhatma     BIGINT NOT NULL CONSTRAINT DF_Entries_QuranKhatma DEFAULT 0, -- ختمات القرآن
    CreatedAt       DATETIME2        NOT NULL,
    Version         BIGINT           NOT NULL,
    ClientUpdatedAt DATETIME2        NOT NULL,
    IsDeleted       BIT              NOT NULL
);
CREATE INDEX IX_Entries_UserId_Version ON dbo.Entries(UserId, Version);
CREATE INDEX IX_Entries_UserId_PersonId_Date ON dbo.Entries(UserId, PersonId, [Date]);
GO

/* تقرير جاهز: مجموع كل عبادة لكل اسم في كل يوم (يشبه جدول Excel) */
CREATE OR ALTER VIEW dbo.vw_DailyTotals AS
SELECT e.UserId, p.Name AS PersonName, e.[Date],
       SUM(e.Istighfar) AS Istighfar, SUM(e.Salat) AS Salat, SUM(e.Hawqala) AS Hawqala,
       SUM(e.Tasbih) AS Tasbih, SUM(e.Tahlil) AS Tahlil, SUM(e.Takbir) AS Takbir,
       SUM(e.Tahmid) AS Tahmid, SUM(e.Istirja) AS Istirja, SUM(e.Hasbala) AS Hasbala,
       SUM(e.QuranJuz) AS QuranJuz, SUM(e.QuranKhatma) AS QuranKhatma,
       SUM(e.Istighfar + e.Salat + e.Hawqala + e.Tasbih + e.Tahlil + e.Takbir + e.Tahmid + e.Istirja + e.Hasbala) AS Total
FROM dbo.Entries e
JOIN dbo.Persons p ON p.Id = e.PersonId
WHERE e.IsDeleted = 0
GROUP BY e.UserId, p.Name, e.[Date];
GO

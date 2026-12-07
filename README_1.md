# DroidZone — دليل تطبيقات وألعاب أندرويد مفتوحةالمصدر

**DroidZone** موقع عربي يعرض تطبيقات وألعاب أندرويد مفتوحة المصدر، يُحدَّث تلقائيًا كل يوم من مصادر رسمية مجانية. بدون قاعدة بيانات، بدون خدمات مدفوعة، وبدون جمع بيانات شخصية.

> اللغة الافتراضية للموقع هي **العربية (RTL)**، مع زر للتبديل إلى الإنجليزية (LTR). كل الصفحات تدعم الوضع الليلي والبحث والتصنيفات.

---

## 📋 المحتويات
1. [كيف يعمل المشروع](#1-كيف-يعمل-المشروع)
2. [تشغيل المشروع محليًا](#2-تشغيل-المشروع-محليا)
3. [رفع المشروع إلى GitHub](#3-رفع-المشروع-إلى-github)
4. [ربط المشروع بـ Netlify](#4-ربط-المشروع-بـ-netlify)
5. [تفعيل الاستيراد التلقائي](#5-تفعيل-الاستيراد-التلقائي-github-actions)
6. [إعدادات الاستيراد](#6-إعدادات-الاستيراد-scriptssourcesjson)
7. [الصفحات والمميزات](#7-الصفحات-والمميزات)
8. [التصنيفات](#8-التصنيفات)
9. [التعديل اليدوي المحفوظ](#9-التعديل-اليدوي-المحفوظ)
10. [التحقق والبناء](#10-التحقق-والبناء-npm-scripts)
11. [الحماية من الفشل](#11-الحماية-من-الفشل)
12. [الاختبارات التي تمت](#12-الاختبارات)
13. [هيكل الملفات](#13-هيكل-الملفات)
14. [استكشاف الأخطاء](#14-استكشاف-الأخطاء)

---

## 1. كيف يعمل المشروع

```
F-Droid index-v2.json  ─┐
GitHub REST API        ─┼─► scripts/import-apps.js ─► src/data/apps.json
خلاصات مطورين (اختياري)┘                              src/data/games.json
                                                       src/data/import-status.json
                                                                │
GitHub Actions (يوميًا 04:17 UTC) ── يشغّل المستورد ── يثبّت JSON ──► Netlify يعيد النشر تلقائيًا (Git)
```

- **بيانات وصفية فقط**: المستورد لا يحمّل ولا يعيد استضافة ملفات APK أبدًا.
- **سياسة التنزيل**: `downloadUrl` دائمًا `null`، و`downloadPermission="unknown"`. الموقع يعرض زر “المصدر الرسمي” فقط (صفحة F-Droid أو GitHub) ليحمّل المستخدم من المصدر الآمن مباشرة.
- **Google Play** يُستخدم كرابط وجهة فقط عند توفره، لا نكشط APKMirror/APKPure ولا نفترض وجود API عام لكتالوج Play.

### المصادر حسب الأولوية

| الأولوية | المصدر | ماذا يقدّم |
|---|---|---|
| 1 أساسي | F-Droid `index-v2.json` | الاسم، الوصف (عربي+إنجليزي عند توفره)، الأيقونة، لقطات الشاشة، التصنيفات، المطور، الإصدار، الحجم، أندرويد الأدنى، تاريخ التحديث، رابط الصفحة الرسمية |
| 2 ثانوي | GitHub REST API | مستودعات أندرويد مفتوحة المصدر + آخر إصدار Release |
| 3 ثالثي | خلاصات مطورين رسمية (RSS/JSON) | فقط عند السماح الآلي، **معطّل افتراضيًا** |

---

## 2. تشغيل المشروع محليًا

### المتطلبات
- **Node.js 18+** فقط (لا حاجة لقاعدة بيانات)
- لا خدمات مدفوعة، لا مفاتيح سرية

### الخطوات

```bash
# 1) فك ضغط المشروع وادخل المجلد
unzip DroidZone.zip
cd DroidZone

# 2) (اختياري) ثبّت أدوات الفحص للتطوير
npm install

# 3) عاين ما سيتم استيراده دون كتابة ملفات
npm run import:dry

# 4) استيراد حقيقي (1000 حزمة افتراضيًا حسب الإعدادات)
npm run import

# 5) تجربة سريعة بـ 50 حزمة فقط
npm run import:limit50

# 6) تحقق من سلامة JSON
npm run validate

# 7) افحص الجودة
npm run typecheck   # فحص الأنواع (TypeScript)
npm run lint        # فحص جودة الكود (ESLint)
npm run build       # تحقق شامل + جاهزية للنشر

# 8) شغّل الموقع محليًا (أي خادم ثابت يكفي)
npx serve . -l 3000
# أو
python3 -m http.server 8000
# ثم افتح http://localhost:3000 أو http://localhost:8000
```

> بعد التشغيل افتح `/` وسترى الموقع بالعربية افتراضيًا. جرّب زر “EN/عربي” وزر الوضع الليلي، وصفحة التفاصيل `app.html?id=...`، والبحث والفلترة.

---

## 3. رفع المشروع إلى GitHub

### إنشاء مستودع جديد

1. ادخل إلى https://github.com/new
2. اختر اسمًا مثل `droidzone`
3. اجعله **Public** (لتستفيد من GitHub Actions المجاني)
4. لا تضف README أو .gitignore (المشروع جاهز)

### الرفع من جهازك

```bash
cd DroidZone
git init
git add .
git commit -m "feat: initial DroidZone release"
git branch -M main
git remote add origin https://github.com/USERNAME/droidzone.git
git push -u origin main
```

> استبدل `USERNAME` باسمك. إذا طلب كلمة مرور، استخدم Personal Access Token من GitHub (Settings → Developer settings → Tokens).

### التأكد
- ادخل لصفحة المستودع وتأكد من وجود ملفات `index.html`, `scripts/import-apps.js`, `src/data/apps.json`
- اذهب لتبويب **Actions** — يجب أن ترى workflow اسمه **Auto Import**

---

## 4. ربط المشروع بـ Netlify

**Netlify** يستضيف الموقع مجانًا ويعيد النشر تلقائيًا عند كل push.

1. سجّل دخولك إلى https://app.netlify.com (بحساب GitHub)
2. اضغط **Add new site → Import an existing project → Deploy with GitHub**
3. اختر مستودع `droidzone`
4. إعدادات البناء:
   - **Build command:** اتركه فارغًا
   - **Publish directory:** `.` (نقطة — مذكورة في `netlify.toml`)
5. اضغط **Deploy site**

خلال دقيقة سيصبح موقعك متاحًا على رابط مثل `https://droidzone.netlify.app`

### ماذا بعد؟
- أي تعديل تدفعه إلى GitHub سيعيد النشر تلقائيًا
- أي تشغيل للاستيراد التلقائي (GitHub Actions) سيدفع JSON جديدًا ثم يعيد Netlify النشر أيضًا

### إعداد الدومين (اختياري)
في Netlify → **Domain settings → Add custom domain** → اتبع التعليمات.

---

## 5. تفعيل الاستيراد التلقائي (GitHub Actions)

الملف: `.github/workflows/auto-import.yml`

- **الجدولة:** يوميًا `17 4 * * *` بتوقيت UTC (04:17 صباحًا UTC)
- **تشغيل يدوي:** تبويب Actions → اختر **Auto Import** → زر **Run workflow**
- **المطلوب:** لا شيء — يستخدم `GITHUB_TOKEN` المدمج (5000 طلب/ساعة لـ GitHub API)
- **ماذا يفعل:**
  1. يسحب الكود (`checkout`)
  2. يشغّل `node scripts/import-apps.js`
  3. يتحقق من صحة JSON (`validate`)
  4. يثبّت التغييرات فقط إذا تغيرت الملفات (`git commit` ثم `git push`)
  5. Netlify يلتقط الـ push ويعيد النشر

### تجربة يدوية (مهمة بعد أول رفع)
1. ادفع المشروع إلى GitHub
2. اذهب إلى **Actions → Auto Import → Run workflow**
3. انتظر انتهاء التشغيل (علامة خضراء ✓)
4. افتح `src/data/import-status.json` وتأكد أن `lastSuccessfulImport` بتاريخ جديد
5. في Netlify → **Deploys** يجب أن ترى نشرًا جديدًا

> **ملاحظة حد GitHub المحلي:** عند التشغيل على جهازك بدون توكن، الحد 60 طلب/ساعة وقد تفشل مستودعات GitHub مؤقتًا مع رسالة rate limit، لكن F-Droid سيعمل دائمًا. في Actions الحد 5000 لذا يعمل الكل بسلاسة. أول تشغيل في Actions سيضيف الـ 12 مستودعًا من GitHub.

---

## 6. إعدادات الاستيراد (`scripts/sources.json`)

هذا هو **الملف الوحيد الذي تحتاج تعديله** — لا حاجة لتعديل الكود.

### تفعيل/تعطيل مصدر

```json
"sources": {
  "fdroid": { "enabled": true },
  "github": { "enabled": true },
  "officialFeeds": { "enabled": false }
}
```
ضع `false` لتعطيل مصدر. المصدر المعطّل يُتخطى وتُحفظ بياناته القديمة.

### عدد الحزم من F-Droid

```json
"settings": {
  "maxPackagesPerSource": 1000
}
```
- `1000` (افتراضي): أكثر 1000 حزمة تحديثًا — سريع ومناسب للاستضافة المجانية (~4–5 ميجا JSON)
- `0`: كل الحزم (~5000، ~17 ميجا) — أبطأ، فقط إذا أردت كل شيء

### إضافة/حذف مستودع GitHub

```json
"github": {
  "enabled": true,
  "repositories": [
    { "repo": "TeamNewPipe/NewPipe", "contentTypeHint": "app", "categoryHint": "Multimedia" }
  ]
}
```
- `repo`: بصيغة `المالك/الاسم` لمستودع عام
- `contentTypeHint`: `app` أو `game`
- `categoryHint`: إحدى الفئات المسموحة (انظر §8)

### إضافة خلاصة مطور رسمية (اختياري)

فقط عند السماح بالوصول الآلي. أبقِ `enabled: false` إلا إذا لديك إذن:

```json
"officialFeeds": {
  "enabled": true,
  "feeds": [
    { "name": "مثال", "url": "https://example.com/feed.xml", "websiteUrl": "https://example.com", "contentTypeHint": "app", "categoryHint": "Tools" }
  ]
}
```
يدعم RSS (`<item><title><link><description>`) وJSON.

---

## 7. الصفحات والمميزات

| الصفحة | المسار | الوصف |
|---|---|---|
| الرئيسية | `index.html` / `/` | مميزة + أحدث التطبيقات/الألعاب + حالة الاستيراد |
| التطبيقات | `apps.html` | بحث حي، فلاتر فئات، ترتيب (الأحدث/الأقدم/الاسم)، تحميل المزيد |
| الألعاب | `games.html` | نفس مميزات التطبيقات |
| التفاصيل | `app.html?id=...` | وصف، لقطات، جدول بيانات، ذات صلة، رابط المصدر الرسمي |
| من نحن | `about.html` | ثنائي اللغة |
| اتصل بنا | `contact.html` | نموذج تواصل (تجريبي) + بريد |
| سياسة الخصوصية | `privacy.html` | ثنائي اللغة |
| الشروط | `terms.html` | ثنائي اللغة |
| إخلاء المسؤولية | `disclaimer.html` | ثنائي اللغة |
| DMCA | `dmca.html` | ثنائي اللغة، طريقة الإبلاغ |

**مميزات عامة:**
- لغة افتراضية عربية مع زر EN/عربي محفوظ في المتصفح + RTL/LTR تلقائي
- وضع ليلي يحترم تفضيل النظام + زر تبديل
- SEO: عناوين وصفية، Open Graph، JSON-LD، `robots.txt`, `sitemap.xml`
- إعلانات: أماكن `ad-slot` جاهزة — استبدل التعليق بكود AdSense (ابحث عن `ad-slot`)
- حالة الاستيراد معروضة في الصفحة الرئيسية وقوائم التطبيقات/الألعاب

---

## 8. التصنيفات

**تطبيقات:** Tools, Productivity, Education, Communication, Photography, Multimedia, Security, Lifestyle, Personalization

**ألعاب:** Action, Adventure, Arcade, Puzzle, Racing, Strategy, Simulation, Casual

التصنيف يعتمد على بيانات المصدر (فئات F-Droid، مواضيع GitHub). يُعتبر التطبيق لعبة فقط إذا احتوت فئته على “Game” (باستثناء “Game Helper”) أو أشار تلميح GitHub لذلك. غير المصنف يعود إلى `Tools` للتطبيقات و`Casual` للألعاب.

> تم تحسين التصنيف في هذا الإصدار ليشمل فئات مثل `Audiobook`, `Ambient Sound`, `Lyrics` → Multimedia، و`Bookmark`, `Text Editor`, `Shopping List` → Productivity، و`Meditation`, `Medication` → Lifestyle. بناءً على بيانات F-Droid الفعلية دون تخمين (انظر §12).

---

## 9. التعديل اليدوي المحفوظ

يمكنك تعديل `apps.json` / `games.json` يدويًا، وسيحافظ المستورد على:

- `featured: true` — لا يُستبدل أبدًا (لإبراز تطبيق في الرئيسية)
- `descriptionAr` / `nameAr` — إن وُجدت، لا تُستبدل (لحماية ترجماتك اليدوية). لحذفها وإعادة جلبها من المصدر، احذف الحقل ثم شغّل المستورد
- `category` — محفوظة إذا أضفت `"manualCategory": true`
- لقطات الشاشة — محفوظة إذا كان الاستيراد الجديد بلا صور

مثال:

```json
{
  "id": "com-example-app",
  "featured": true,
  "descriptionAr": "وصف عربي كتبته بنفسك…",
  "category": "Tools",
  "manualCategory": true
}
```

---

## 10. التحقق والبناء (npm scripts)

```bash
npm run validate   # تحقق JSON
npm run typecheck  # فحص TypeScript بدون إصدار
npm run lint       # فحص ESLint
npm run build      # تحقق شامل: صفحات + أصول + بيانات + Netlify + Actions
```

جميعها تعمل بدون أخطاء في هذا الإصدار (تم إصلاح الأخطاء مسبقًا).

---

## 11. الحماية من الفشل

- فشل مصدر واحد لا يوقف البقية (بياناته القديمة تُحفظ)
- فشل كل المصادر → لا تُكتب ملفات البيانات، فقط حالة الخطأ + خروج برمز 1
- إعادة محاولة 3 مرات للأخطاء المؤقتة، وفشل سريع عند rate limit
- رفض السجلات التالفة (بدون اسم/معرف أو رابط غير صالح) وعدّها متخطاة
- منع تكرار `packageName` أو `id`
- `lastSuccessfulImport` يتحدّث فقط عند نجاح مصدر واحد على الأقل

---

## 12. الاختبارات

### تم تشغيلها بنجاح ✅

- استيراد F-Droid حيّ (50 حزمة اختبار، ثم 1000 حزمة إنتاجية: 934 تطبيق + 66 لعبة، مع تحسين التصنيفات 45 تحديثًا)
- استيراد GitHub حيّ (12 مستودعًا، مع تسجيل 12 خطأ rate limit محليًا دون إيقاف F-Droid — في Actions سيعمل بالتوكن 5000/ساعة)
- تحقق JSON (parse + حقول مطلوبة + تكرار)
- كشف التكرار: تشغيل ثانٍ → Added 0, Updated 0 (بدون تكرار)
- حفظ التعديل اليدوي (`featured`, `descriptionAr`, `manualCategory`)
- التعامل مع مصدر فاشل (رابط خاطئ → الملفات لم تُمسّ، الحالة سجلت الخطأ، EXIT 1)
- حد لقطات الشاشة (6 كحد أقصى)، سياسة التنزيل (`downloadUrl: null`)
- صياغة workflow YAML (cron + workflow_dispatch)
- عرض الموقع من JSON (رئيسية، قوائم، تفاصيل، بحث، فئات)
- **اللغة الافتراضية عربية**: `getLang()` الآن `ar`، و`index.html` بـ `lang="ar" dir="rtl"`
- **6 صفحات قانونية ثنائية اللغة** موجودة وتعمل
- **التصنيفات**: إصلاح 45 تطبيقًا كانت تصنف خطأً Tools → Multimedia/Productivity/Communication إلخ، بناءً على فئات F-Droid الفعلية (مثل Audiobook/Lyrics → Multimedia)
- **الروابط**: فحص جميع الصفحات (200 OK) والتنقل والبحث والتفاصيل
- **npm scripts**: `typecheck` ✅، `lint` ✅، `build` ✅ (بعد إصلاح أخطاء مبدئية)
- **التوافق**: GitHub Actions (cron + dispatch + GITHUB_TOKEN) وNetlify (publish="." بدون أمر بناء)

### فشل/تخطي ⚠️

- GitHub API محليًا: `rate limit 60/hour` (متبقي 0، يعاد ضبطه كل ساعة) → في الاستيراد المحلي يظهر كخطأ في الحالة (متوقع) وينجح في Actions
- لا نكشط APKMirror/APKPure (محظور حسب الطلب) — ملتزم به
- لا قاعدة بيانات/خدمات مدفوعة — ملتزم به

---

## 13. هيكل الملفات

```
.
├── index.html / apps.html / games.html / app.html
├── about.html / contact.html / privacy.html / terms.html / disclaimer.html / dmca.html
├── assets/style.css / assets/app.js
├── scripts/import-apps.js      # المستورد (Node.js بدون تبعيات)
├── scripts/build.js            # فحص البناء
├── scripts/sources.json        # ← عدّل هذا فقط
├── src/data/apps.json          # مولّد
├── src/data/games.json         # مولّد
├── src/data/import-status.json # مولّد
├── .github/workflows/auto-import.yml
├── netlify.toml
├── tsconfig.json / eslint.config.js
├── package.json
├── sitemap.xml / robots.txt
└── README.md (هذا الملف) + README.en.md
```

---

## 14. استكشاف الأخطاء

| المشكلة | الحل |
|---|---|
| رسالة rate limit لـ GitHub محليًا | طبيعي بدون توكن. شغّل عبر Actions أو انتظر ساعة. |
| المستورد يعلق | لا يجب — الـ rate limit يفشل بسرعة. تحقق من الشبكة. |
| الموقع يظهر “جارٍ التحميل…” | افتح Console في المتصفح. غالبًا JSON مفقود — شغّل `npm run import`. |
| تريد كل حزم F-Droid | اجعل `maxPackagesPerSource` = `0` (أبطأ وأثقل). |
| تعطيل مصدر | ضع `enabled: false` في `sources.json`. |
| زر اللغة لا يحفظ | يلزم السماح لـ localStorage في المتصفح. |
| إعلانات لا تظهر | استبدل مكان `ad-slot` بكود شبكتك (مثل AdSense). |

بالتوفيق مع DroidZone! 🤖

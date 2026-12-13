# BearsWiki (نسخه استاتیک گیت‌هابی) 🐻

این نسخه از **BearsWiki** بدون نیاز به سرور یا رزبری پای، به صورت رایگان روی **GitHub Pages** اجرا می‌شود. دوستان شما فقط با یک کلیک روی **ورود با گیت‌هاب** لاگین می‌کنند و هر مقاله‌ای را که بنویسند یا ویرایش کنند، سایت به صورت خودکار یک **Pull Request** برای شما می‌فرستد تا پس از تاییدتان منتشر شود.

## مراحل راه‌اندازی (فقط یک بار)

### ۱. ساخت مخزن گیت‌هاب و فعال‌سازی GitHub Pages
1. یک مخزن (Repository) جدید به نام `BearsWiki` در گیت‌هاب بسازید (Public).
2. فایل‌های داخل پوشه `BearsWiki-Static` را در شاخه `main` آپلود/پوش کنید.
3. در تنظیمات مخزن، به بخش **Pages** بروید و Source را روی `main` بگذارید تا سایت بالا بیاید.

### ۲. ساخت GitHub OAuth App
1. در گیت‌هاب به مسیر **Settings -> Developer settings -> OAuth Apps -> New OAuth App** بروید.
2. **Homepage URL** و **Authorization callback URL** را آدرس سایت GitHub Pages خودتان بگذارید (مثلاً `https://username.github.io/BearsWiki/`).
3. `Client ID` و `Client Secret` را کپی کنید.

### ۳. دیپلوی کردن Worker رایگان برای لاگین یک‌کلیکی
1. در سایت [Cloudflare Workers](https://workers.cloudflare.com/) یک Worker جدید بسازید و کد فایل `oauth-worker/worker.js` را داخل آن کپی کنید.
2. در تنظیمات Worker (بخش **Variables and Secrets**)، دو متغیر زیر را اضافه کنید:
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
3. آدرس Worker را کپی کنید.

### ۴. تنظیم فایل `config.js`
فایل [config.js](config.js) را باز کنید و `owner`، `repo`، `clientId` و `oauthWorkerUrl` را با اطلاعات خودتان پر کنید و تغییر را پوش کنید. تمام!

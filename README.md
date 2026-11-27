# Candy Shop

فروشگاه React + Vite با بک‌اند Express و دیتابیس MongoDB.

## اجرای پروژه در ویندوز

### ۱) روشن کردن MongoDB
PowerShell را با دسترسی Administrator باز کن:
```powershell
Get-Service MongoDB
Start-Service MongoDB
```

### ۲) اجرای بک‌اند
یک PowerShell:
```powershell
cd D:\Candy-Shop\server
Copy-Item .env.example .env
npm install
npm run dev
```
بک‌اند روی پورت 5000 اجرا می‌شود و اولین بار ۶ محصول نمونه را وارد دیتابیس `candy_shop` می‌کند.

### ۳) اجرای فرانت‌اند
یک PowerShell دیگر:
```powershell
cd D:\Candy-Shop
npm install
npm run dev
```
سایت: http://localhost:5173
پنل مدیریت: http://localhost:5173/admin

## امکانات
- فهرست محصولات و دسته‌بندی‌ها، انتخاب وزن و قیمت، علاقه‌مندی‌ها
- سبد خرید، فرم ثبت سفارش و ذخیره سفارش در MongoDB
- پنل مدیریت سفارش‌ها و تغییر وضعیت سفارش
- مجموعه‌های MongoDB: products، orders، customers

## نکات مهم
- فونت در صورت وجود `public/fonts/BNazanin.ttf` بارگذاری می‌شود؛ در غیر این صورت از فونت جایگزین استفاده خواهد شد.
- فایل‌های عکس نمونه از Unsplash هستند. اطلاعات تماس و آدرس فوتر نمونه‌اند و باید اصلاح شوند.
- پنل مدیریت این نسخه ورود/رمز عبور ندارد؛ قبل از انتشار عمومی باید احراز هویت مدیر اضافه شود.
- برای نصب وابستگی‌ها اینترنت لازم است.

# VJVC - Secure Peer-to-Peer Video Conference

یک پلتفرم ویدیو کنفرانسی ایمن و بدون سرور میانی برای گفتگوی امن!

## ✨ ویژگی‌ها

- 🎥 ویدیو و صدا در زمان واقعی (WebRTC)
- 🔐 رمزگذاری End-to-End (P2P)
- 💬 چت گروهی فوری
- 📺 اشتراک صفحه
- 👋 بالا کردن دست
- 😊 واکنش‌های emoji
- 🌍 پشتیبانی دو زبانه (فارسی و انگلیسی)
- 📱 طراحی ریسپانسیو

## 🚀 شروع کار

### الزامات
- Node.js 16+
- npm یا yarn

### نصب

```bash
# کلون کردن مخزن
git clone https://github.com/yourusername/vjvc.git
cd vjvc

# نصب وابستگی‌ها
npm install

# اجرای سرور
npm start
```

سرور بر روی `http://localhost:3000` اجرا خواهد شد.

## 📋 استفاده

1. `http://localhost:3000` را باز کنید
2. نام و شناسه اتاق خود را وارد کنید
3. لینک را با دوستان خود به اشتراک بگذارید
4. شروع به گفتگو کنید! 🎉

## 🎛️ میانبرهای صفحه‌کلید

- `M` - نوار میکروفون
- `C` - نوار دوربین
- `S` - اشتراک صفحه
- `H` - بالا کردن دست

## 🛠️ تکنولوژی

- **Frontend**: HTML5, Tailwind CSS, Vanilla JavaScript
- **Backend**: Node.js, Express, WebSocket
- **P2P**: WebRTC
- **Iconography**: Iconify

## 📦 استقرار

### بر روی Heroku

```bash
heroku create your-app-name
heroku config:set NODE_ENV=production
git push heroku main
```

### بر روی Railway

```bash
railway link
railway up
```

### بر روی DigitalOcean App Platform

1. Push کنید به GitHub
2. Connect کنید DigitalOcean
3. Deploy کنید!

## 📝 فایل .env

```env
PORT=3000
NODE_ENV=development
```

## 🐛 حل مشکلات

**مشکل: صدا شنیده نمی‌شود**
- دسترسی میکروفون را در مرورگر بررسی کنید
- مطمئن شوید میکروفون فعال است

**مشکل: ویدیو نشان داده نمی‌شود**
- دسترسی دوربین را در مرورگر بررسی کنید
- تنظیمات فایروال و proxy را بررسی کنید

**مشکل: اتصال WebSocket ناموفق**
- مطمئن شوید سرور اجرا می‌شود
- Port 3000 باز است
- از HTTPS استفاده کنید (برای استقرار)

## 📄 لایسنس

MIT

## 👨‍💻 نویسنده

ساخت شده با ❤️

---

برای سوالات و مشکلات، یک issue بازکنید!

# ⚡ شروع سریع (5 دقیقه)

## 🎯 هدف
یک سرور ویدیو کنفرانسی آنلاین بسازید و استقرار کنید

---

## 📱 Step 1: تهیه محیط

```bash
# Node.js و npm را نصب کنید
# macOS: brew install node
# Windows: choco install nodejs
# Linux: sudo apt-get install nodejs npm

# تأیید کنید
node --version  # v16+
npm --version   # v8+
```

---

## 📥 Step 2: پروژه را دانلود کنید

```bash
# دانلود فایل‌ها
git clone https://github.com/YOUR_USERNAME/vjvc.git
cd vjvc

# یا اگر فایل‌ها را جداگانه دارید:
# 1. server.js
# 2. package.json
# 3. README.md
# را در یک پوشه بگذارید

# وابستگی‌ها را نصب کنید
npm install
```

---

## 🚀 Step 3: محلی تست کنید

```bash
npm start
# دیدن پیام: 🚀 VJVC Server running at http://localhost:3000

# بروید به http://localhost:3000 ✅
```

---

## 📤 Step 4: به GitHub آپلود کنید (اختیاری)

```bash
git add .
git commit -m "VJVC: Secure Video Conference"
git push origin main
```

---

## 🌐 Step 5: Deploy کنید (انتخاب کنید)

### A) Render (راحت‌ترین)
```
1. https://render.com وارد شوید
2. "Create" > "Web Service" کلیک کنید
3. GitHub repo انتخاب کنید (اختیاری، یا عکس داشتن repo)
4. Start Command: npm start
5. Deploy کلیک کنید!
```

**URL:** `https://vjvc.onrender.com` ✅

---

### B) Heroku (رایگان)
```bash
# CLI نصب کنید
brew install heroku  # macOS

# Login
heroku login

# Deploy
heroku create vjvc-app
git push heroku main
```

**URL:** `https://vjvc-app.herokuapp.com` ✅

---

### C) Railway (توصیه شده)
```bash
npm i -g @railway/cli
railway login
railway init
railway up
```

**URL:** خودکار داده می‌شود ✅

---

### D) DigitalOcean (پیشرفته)
```
1. https://www.digitalocean.com وارد شوید
2. App Platform > Create > Web Service
3. GitHub را انتخاب کنید
4. Node.js بخش port 3000
5. Deploy!
```

---

## 🔗 استفاده

```
https://your-app.com/
  ↓
نام + شناسه اتاق وارد کنید
  ↓
لینک را به اشتراک بگذارید:
https://your-app.com/room/friends?name=Ali
  ↓
شروع کنید! 🎉
```

---

## 🎛️ Keyboard Shortcuts

| کلید | عملکرد |
|------|--------|
| **M** | میکروفون |
| **C** | دوربین |
| **S** | اشتراک صفحه |
| **H** | بالا کردن دست |

---

## ✅ چک‌لیست

- [ ] Node.js نصب شده
- [ ] `npm install` اجرا شد
- [ ] محلی `npm start` کار کرد
- [ ] صفحه اصلی بارگذاری شد
- [ ] به GitHub آپلود شد
- [ ] Deploy شد
- [ ] HTTPS فعال است
- [ ] صدا/ویدیو کار می‌کند

---

## 🆘 اگر مشکل دارید

### صدا شنیده نمی‌شود:
```
✓ میکروفون فعال است؟
✓ مرورگر دسترسی داده است؟
✓ HTTPS استفاده می‌کنید؟
```

### ویدیو نشان نمی‌دهد:
```
✓ دوربین فعال است؟
✓ مرورگر دسترسی داده است؟
✓ دوربین در برنامه دیگری استفاده نمی‌شود؟
```

### وب سایت آنلاین نیست:
```
✓ npm start یا Deploy کامل شد؟
✓ Port 3000 در دسترس است؟
✓ Internet connection وجود دارد؟
```

---

## 📞 Support

بروید به: https://github.com/yourusername/vjvc/issues

---

## 🎉 شما الان کار می‌کند!

لینک خود را به اشتراک بگذارید:
```
https://your-app.com/room/friends
```

**تنها 5 دقیقه! 🚀**

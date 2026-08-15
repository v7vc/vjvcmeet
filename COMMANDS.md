# 📋 دستورات کامل Copy-Paste

## 📝 تمام دستورات را می‌توانید کپی و پیست کنید!

---

# 🔧 PART 1: آماده‌سازی محلی

## Step 1: وابستگی‌ها نصب کنید

```bash
npm install
```

## Step 2: تست محلی

```bash
npm start
```

بروید به: **http://localhost:3000**

✅ صفحه اصلی نشان داده می‌شود؟
✅ دوستان را دعوت کنید!

---

# 📤 PART 2: GitHub - اختیاری اما توصیه شده

## Step 1: اگر Git نصب نکرده‌اید

**macOS:**
```bash
brew install git
```

**Windows:**
- دانلود: https://git-scm.com/download/win
- نصب کنید

**Linux:**
```bash
sudo apt-get install git
```

## Step 2: GitHub Account (اختیاری)

```bash
# نام و ایمیل Git را تنظیم کنید
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## Step 3: Repository ایجاد کنید

اگر در GitHub جدید است:
1. https://github.com/new وارد شوید
2. Repository Name: `vjvc`
3. Add .gitignore: Python (یا هیچ)
4. Create کنید

اگر موجود است، اسکیپ کنید.

## Step 4: فایل‌ها را آپلود کنید

```bash
# اگر repository جدید است:
git init
git add .
git commit -m "Initial commit: VJVC app"
git remote add origin https://github.com/YOUR_USERNAME/vjvc.git
git branch -M main
git push -u origin main

# بعد از اینکه push شد:
git add .
git commit -m "Update: fixes"
git push origin main
```

✅ بروید به: `https://github.com/YOUR_USERNAME/vjvc`

---

# 🚀 PART 3: Deployment - انتخاب کنید یکی

## 🟢 گزینه 1: Render (آسانترین)

```bash
# فقط کافی است:
# 1. https://render.com وارد شوید
# 2. رجیستر کنید (GitHub یا ایمیل)
# 3. "Create" > "Web Service" کلیک کنید
# 4. GitHub Repo انتخاب کنید (یا Paste کنید: https://github.com/YOUR_USERNAME/vjvc)
# 5. Settings:
#    Name: vjvc
#    Environment: Node
#    Build Command: (خالی)
#    Start Command: npm start
# 6. "Deploy" کلیک کنید

# درخواست repo است یا paste می‌کنید؟ تماس بگیرید:
# https://render.com/docs/github
```

**درخواست:**
```
اگر GitHub نیست:
1. https://render.com > "Web Service"
2. "Public Git Repository" انتخاب کنید
3. Repository URL: https://github.com/YOUR_USERNAME/vjvc.git
4. Deploy!
```

**خروجی:**
```
Your app is live at: https://vjvc.onrender.com
```

---

## 🔵 گزینه 2: Heroku

```bash
# اگر Heroku CLI نصب نکرده‌اید:

# macOS:
brew tap heroku/brew && brew install heroku

# Windows: دانلود
https://cli-assets.heroku.com/heroku-x64.exe

# Linux:
curl https://cli-heroku.com/install.sh | sh

# درخواست Terminal شود
```

سپس:

```bash
# Login کنید
heroku login
# Browser باز می‌شود، Enter کنید

# App ایجاد کنید
heroku create vjvc-YOUR-NAME
# مثال: heroku create vjvc-ali

# Deploy کنید
git push heroku main

# URL شما:
# https://vjvc-ali.herokuapp.com
```

---

## 🟣 گزینه 3: Railway (توصیه شده)

```bash
# Railway CLI نصب کنید
npm i -g @railway/cli

# یا اگر npm نیست:
# دانلود: https://railway.app/

# بعد:
railway login
# Browser باز می‌شود، "Authorize" کنید

railway init
# سوالات:
# Is there a Dockerfile? > No
# Environment (optional): production
# Select plugins: (Skip)

# Deploy کنید
git push

# یا
railway up

# URL به‌طور خودکار مشخص می‌شود
```

---

## 🟠 گزینه 4: DigitalOcean

```bash
# DigitalOcean حساب ایجاد کنید
# https://www.digitalocean.com

# سپس:
# 1. Dash board > "Create"
# 2. "App" انتخاب کنید
# 3. "GitHub Repository" (Connect GitHub)
# 4. Repository انتخاب: vjvc
# 5. Branch: main
# 6. Source: (خالی)
# 7. Environment: (خودکار Node)
# 8. Port: 3000
# 9. Deploy!

# URL داده می‌شود
```

---

## ⚫ گزینه 5: AWS EC2 (پیشرفته)

```bash
# 1. AWS Account ایجاد کنید: https://aws.amazon.com
# 2. EC2 Instance ایجاد کنید (Ubuntu 22.04)
# 3. Security Group: Port 22, 80, 443 باز کنید

# سپس SSH:
ssh -i your-key.pem ec2-user@your-server-ip

# روی سرور:
sudo apt update
sudo apt install -y nodejs npm git

# Repo کلون کنید
git clone https://github.com/YOUR_USERNAME/vjvc.git
cd vjvc

# نصب و اجرا
npm install
npm start &

# یا استفاده از PM2 برای Keep-Alive:
npm install -g pm2
pm2 start server.js
pm2 startup
pm2 save

# Domain Point کنید (DNS)
# A Record: your.server.ip
```

---

# ✅ تأیید Deployment

بعد از Deploy، این دستورات را تست کنید:

```bash
# 1. تست URL (جایگزین your-app.com کنید)
curl https://your-app.com/
# نتیجه: HTML صفحه

# 2. بروید به:
https://your-app.com/

# 3. اگر صفحه نشان داده شد:
✅ موفق!

# 4. نام و اتاق وارد کنید و دوست را دعوت کنید
```

---

# 🔄 Updates و Changes

اگر کد را تغییر دادید:

```bash
# 1. محلی تست کنید
npm start

# 2. بروید به GitHub
git add .
git commit -m "Fix: audio/video issues"
git push origin main

# 3. Deploy خودکار می‌شود! (1-2 دقیقه انتظار)
```

---

# 🆘 اگر Deploy Fail شد

## Render:
```
بروید به: https://render.com/dashboard
Logs را ببینید
"Redeploy" کلیک کنید
```

## Heroku:
```bash
heroku logs --tail --app vjvc-YOUR-NAME
```

## Railway:
```bash
railway logs
```

---

# 🎯 تمام مراحل خلاصه

1. **npm install** - وابستگی‌ها
2. **npm start** - محلی تست
3. **git push** - GitHub (اختیاری)
4. **Deploy** - یکی از روش‌ها انتخاب کنید

**درخواست: 15 دقیقه! ⏱️**

---

# 📊 مقایسه Platforms

| Platform | رایگان | سادگی | Speed | Support |
|----------|--------|-------|-------|---------|
| **Render** | ✅ | ⭐⭐⭐⭐⭐ | خوب | خوب |
| **Heroku** | ❌ | ⭐⭐⭐⭐ | خوب | خوب |
| **Railway** | ✅ | ⭐⭐⭐⭐ | بسیار خوب | عالی |
| **DigitalOcean** | ❌ | ⭐⭐⭐ | عالی | عالی |
| **AWS** | ⚠️ | ⭐⭐ | بسیار عالی | پیشرفته |

**توصیه: Render یا Railway**

---

# 🎉 بعد از Deploy

```
شما می‌توانید:
✅ صدا و ویدیو استفاده کنید
✅ صفحه را اشتراک کنید
✅ چت کنید
✅ دوست را دعوت کنید
✅ لینک را کپی کنید
```

**آخرین نکته: HTTPS اجباری است! تمام Platforms پشتیبان هستند** ✅

---

سوالات؟ ایمیل یا GitHub Issue بازکنید! 📬

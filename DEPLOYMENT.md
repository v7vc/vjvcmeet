# 📦 راهنمای آپلود به GitHub و Deployment

## مرحله 1️⃣: آماده‌سازی محلی

```bash
# اطمینان حاصل کنید که در دایرکتوری پروژه هستید
cd vjvc

# نصب وابستگی‌ها
npm install

# تست محلی
npm start
# بروید به http://localhost:3000
```

---

## مرحله 2️⃣: آپلود به GitHub

### الف) اگر مخزن جدید است:

```bash
# Git را initialize کنید
git init

# فایلها را add کنید
git add .

# Commit اول
git commit -m "Initial commit: VJVC video conference app"

# Remote را اضافه کنید
git remote add origin https://github.com/YOUR_USERNAME/vjvc.git

# یا اگر SSH استفاده می‌کنید:
git remote add origin git@github.com:YOUR_USERNAME/vjvc.git

# Push کنید
git branch -M main
git push -u origin main
```

### ب) اگر مخزن موجود است:

```bash
git add .
git commit -m "Update: Fixed audio/video and screen sharing"
git push origin main
```

### ج) ایجاد Token برای GitHub (اگر نیاز است):

1. رفتید به https://github.com/settings/tokens
2. کلیک کنید "Generate new token (classic)"
3. Scopes انتخاب کنید: `repo`, `workflow`
4. Generate کنید و Token را ذخیره کنید
5. استفاده کنید جای password

---

## مرحله 3️⃣: Deployment بر روی سرور

### گزینه ۱: Heroku

**شروع سریع (توصیه شده):**

```bash
# Heroku CLI نصب کنید
# macOS: brew install heroku
# Windows: choco install heroku-cli
# Linux: curl https://cli.heroku.com/install.sh | sh

# Login کنید
heroku login

# App ایجاد کنید
heroku create your-app-name

# Buildpack تنظیم کنید (خودکار است)
heroku buildpacks:set heroku/nodejs

# Environment variable تنظیم کنید (اختیاری)
heroku config:set NODE_ENV=production

# Deploy کنید
git push heroku main

# Logs را ببینید
heroku logs --tail
```

**URL سرور شما:**
```
https://your-app-name.herokuapp.com
```

---

### گزینه ۲: Railway (توصیه‌شده - رایگان)

```bash
# Railway CLI نصب کنید
npm i -g @railway/cli

# Login کنید
railway login

# Project ایجاد کنید
railway init

# سوالات پاسخ دهید (Node.js انتخاب کنید)

# اگر می‌خواهید production variables تنظیم کنید:
railway variables

# Deploy کنید
git push

# یا دستی:
railway up

# URL پروژه را ببینید
railway link
```

---

### گزینه ۳: DigitalOcean

```bash
# بروید به https://www.digitalocean.com/app-platform/
# کلیک کنید: "Create" > "App"
# GitHub repo خود را select کنید
# Branch: main
# Source Directory: (خالی بگذارید)
# اجازه دهید DigitalOcean detect کند (Node.js)
# HTTP Port: 3000
# Deploy کنید!
```

---

### گزینه ۴: AWS EC2 (پیشرفته)

```bash
# SSH کنید به server
ssh -i your-key.pem ec2-user@your-server-ip

# Node.js و npm نصب کنید
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install node

# Repository کلون کنید
git clone https://github.com/YOUR_USERNAME/vjvc.git
cd vjvc

# وابستگی‌ها نصب کنید
npm install

# PM2 نصب کنید (برای Keep-Alive)
npm install -g pm2
pm2 start server.js --name "vjvc"
pm2 startup
pm2 save

# Nginx (Reverse Proxy) تنظیم کنید
sudo apt-get install nginx
# /etc/nginx/sites-available/vjvc تنظیم کنید
sudo systemctl start nginx
```

---

### گزینه ۵: Render

```bash
# بروید به https://render.com
# کلیک کنید "New +"
# Select کنید "Web Service"
# GitHub را connect کنید
# Repository انتخاب کنید
# Settings:
#   - Name: vjvc
#   - Environment: Node
#   - Build Command: npm install
#   - Start Command: npm start
#   - Instance Type: Free
# Deploy!
```

---

## مرحله 4️⃣: Domain Custom

### برای Heroku:

```bash
heroku domains:add your-domain.com
# CNAME: your-app-name.herokuapp.com
```

### برای Railway/DigitalOcean:

1. Domain settings میروید
2. CNAME/A record تنظیم می‌کنید
3. 24-48 ساعت صبر می‌کنید

---

## مرحله 5️⃣: HTTPS (SSL)

✅ **Heroku**: خودکار HTTPS است
✅ **Railway**: خودکار HTTPS است
✅ **DigitalOcean**: Let's Encrypt رایگان
✅ **Render**: خودکار HTTPS است

---

## 🔍 Testing بعد از Deployment

```bash
# تست صفحه اصلی
curl https://your-app.com/

# تست WebSocket
# بروید به https://your-app.com/ و test کنید
```

---

## 📝 تغییرات بعدی

```bash
# تغییرات محلی
git add .
git commit -m "Your message"

# Push به GitHub
git push origin main

# Push به Heroku (اگر استفاده می‌کنید)
git push heroku main
```

---

## 🆘 Troubleshooting

### خطا: "Port is already in use"
```bash
# Kill process روی port 3000
lsof -ti:3000 | xargs kill -9
npm start
```

### خطا: "Cannot find module"
```bash
rm -rf node_modules package-lock.json
npm install
npm start
```

### خطا: "WebSocket connection failed"
```
✓ مطمئن شوید سرور اجرا می‌شود
✓ URL درست است (https:// برای production)
✓ Firewall port 443 را باز دارد
✓ Environment variable صحیح است
```

### خطا: صدا/ویدیو کار نمی‌کند
```
✓ HTTPS استفاده می‌کنید (الزامی برای WebRTC)
✓ دسترسی میکروفون/دوربین داده‌شده است
✓ Firewall STUN/TURN را مسدود نکرده است
✓ از TURN servers (OpenRelay) استفاده می‌شود
```

---

## 📊 نظارت و Logs

### Heroku:
```bash
heroku logs --tail
heroku logs -n 50  # آخرین 50 خط
```

### Railway:
```bash
railway logs
```

### DigitalOcean:
```bash
# در Dashboard > App > Logs
```

---

## 🎉 تبریک!

اپلیکیشن شما اکنون آنلاین است! 🚀

لینک خود را به اشتراک بگذارید:
```
https://your-app.com/room/friends
```

---

## 💡 نکات مهم

1. **HTTPS اجباری است** برای WebRTC
2. **CORS** خودکار تنظیم شده است
3. **ICE Servers** از Google STUN و OpenRelay استفاده می‌کند
4. **Max 8 کاربر** در هر اتاق
5. **P2P** - صدا/ویدیو مستقیم ارسال می‌شود

---

سوالات؟ Issues بازکنید! 📢

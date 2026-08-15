# 🎤🎥 حل مشکلات صدا و ویدیو

## مشکل 1️⃣: صدا شنیده نمی‌شود

### چک‌لیست سریع

- [ ] میکروفون در سیستم خاموش است؟
- [ ] میکروفون کار می‌کند؟
  ```bash
  # بررسی کنید:
  # Windows: Settings > Sound > Input Devices
  # macOS: System Pref > Sound > Input
  # Linux: pavucontrol
  ```

- [ ] مرورگر دسترسی داده است؟
  - Chrome/Firefox: آیکن قفل > Microphone > Allow
  
- [ ] میکروفون در برنامه دیگری استفاده می‌شود؟
  - بستن برنامه‌های دیگری

### کد درست شده

فایل `server.js` در `toggleMic()` تابع:

```javascript
async function toggleMic() {
  const ok = await ensureAudio();
  if (!ok) return;
  
  micEnabled = !micEnabled;
  
  // ✅ درست: تمام track ها
  if (audioStream) {
    audioStream.getAudioTracks().forEach(tr => {
      tr.enabled = micEnabled;  // صحیح
    });
  }
  
  // سپس Peer ها را اطلاع دهید
  for (const { pc } of peers.values()) {
    const audioSender = pc.getSenders()
      .find(s => s.track?.kind === 'audio');
    if (audioSender && audioSender.track) {
      audioSender.track.enabled = micEnabled;  // ✅
    }
  }
  
  sendStatus();
}
```

### حل سریع

```javascript
// اگر صدا کار نمی‌کند، در Console:
console.log(audioStream?.getAudioTracks());
// باید array با track نشان دهد

// تست کنید:
document.getElementById('micBtn').click();  // تبدیل
document.getElementById('micBtn').click();  // بازگشت
```

### مشکل: Constraints خاطی

```javascript
// ❌ خطا - constraint بیش‌ازحد
navigator.mediaDevices.getUserMedia({
  audio: { 
    sampleRate: 48000,  // خیلی مشخص
    latency: 10
  }
})

// ✅ درست - ساده
navigator.mediaDevices.getUserMedia({
  audio: true,  // یا:
  audio: { 
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  }
})
```

---

## مشکل 2️⃣: ویدیو نشان نمی‌دهد

### چک‌لیست سریع

- [ ] دوربین فعال است؟
  ```bash
  # Windows: Settings > Camera > Allow
  # macOS: System Pref > Security > Camera
  # Linux: ls /dev/video* (باید موجود باشد)
  ```

- [ ] دوربین در برنامه دیگری استفاده نمی‌شود؟
  - Zoom, Teams, Skype را ببندید

- [ ] مرورگر دسترسی داده است؟
  - آیکن قفل > Camera > Allow

- [ ] Constraints صحیح است؟

### کد درست شده

```javascript
async function toggleCam() {
  const btn = document.getElementById('camBtn');
  const { card, video } = createMediaCard(myId, NAME, true);

  if (camEnabled && videoStream) {
    // ✅ درست: تمام track ها متوقف شوند
    videoStream.getTracks().forEach(t => t.stop());
    
    for (const { pc } of peers.values()) {
      const videoSender = pc.getSenders()
        .find(s => s.track?.kind === 'video');
      if (videoSender) {
        // ✅ اگر screenStream دارید، جایگزین کنید
        if (screenStream?.getVideoTracks()[0]) {
          await videoSender.replaceTrack(screenStream.getVideoTracks()[0]);
        } else {
          // ✅ اگر نه، null کنید (نه حذف)
          await videoSender.replaceTrack(null);
        }
      }
    }
    
    videoStream = null;
    camEnabled = false;
    
    if (!screenStream) {
      card.classList.remove('has-video');
      video.srcObject = null;
    }
    
    sendStatus();
    return;
  }

  try {
    // ✅ Constraints بهتر
    videoStream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280, max: 1920 },
        height: { ideal: 720, max: 1080 },
        frameRate: { ideal: 30, max: 60 }
      },
      audio: false
    });
    
    camEnabled = true;
    video.srcObject = videoStream;
    card.classList.add('has-video');

    const track = videoStream.getVideoTracks()[0];
    
    for (const { pc } of peers.values()) {
      const sender = pc.getSenders()
        .find(s => s.track?.kind === 'video');
      
      if (sender) {
        // ✅ replaceTrack
        await sender.replaceTrack(track);
      } else {
        // ✅ addTrack اگر نیست
        pc.addTrack(track, videoStream);
      }
    }
    
    sendStatus();
    
  } catch (e) {
    console.error('Camera error:', e);
    showToast('دسترسی دوربین رد شد');
  }
}
```

### مشکل: Black Screen

```javascript
// ❌ خطا
video.srcObject = null;
video.play();  // خالی!

// ✅ درست
video.srcObject = stream;
video.onloadedmetadata = () => video.play();
```

---

## مشکل 3️⃣: اشتراک صفحه نمی‌تواند

### چک‌لیست

- [ ] مرورگر پشتیبان است؟
  - Chrome ✅, Firefox ✅, Safari ❌ (اپ‌دیت قدیمی)

- [ ] HTTPS فعال است؟ (الزامی)
  - محلی: http://localhost:3000 ✅
  - سرور: https://... ✅

- [ ] صفحه‌کلید: S برای Screen Share

### کد درست شده

```javascript
async function toggleScreen() {
  const btn = document.getElementById('screenBtn');
  const banner = document.getElementById('sharingBanner');

  if (screenStream) {
    // ✅ متوقف کنید
    screenStream.getTracks().forEach(t => t.stop());
    
    const videoTrack = videoStream?.getVideoTracks()[0];
    
    for (const { pc } of peers.values()) {
      const sender = pc.getSenders()
        .find(s => s.track?.kind === 'video');
      
      if (sender) {
        if (videoTrack) {
          // ✅ دوربین را بازگردانید
          await sender.replaceTrack(videoTrack);
        } else {
          // ✅ اگر دوربین نیست، null کنید
          await sender.replaceTrack(null);
        }
      }
    }
    
    screenStream = null;
    banner.style.display = 'none';
    document.getElementById('card-' + myId + '-screen')?.remove();
    setSpotlight(null);
    
    return;
  }

  try {
    // ✅ Constraints برای صفحه
    screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: { ideal: 30, max: 60 },
        width: { ideal: 1920, max: 3840 },
        height: { ideal: 1080, max: 2160 },
        cursor: 'always'  // ✅ موس نشان دهید
      },
      audio: false  // ✅ هیچ صدا - استریم جداست
    });

    const { card, video } = createMediaCard(myId + '-screen', NAME + ' (Screen)', true);
    video.srcObject = screenStream;
    card.classList.add('has-video');

    const track = screenStream.getVideoTracks()[0];
    
    for (const { pc } of peers.values()) {
      const sender = pc.getSenders()
        .find(s => s.track?.kind === 'video');
      
      if (sender) {
        await sender.replaceTrack(track);
      } else {
        pc.addTrack(track, screenStream);
      }
    }

    // ✅ اگر شنود صفحه کنسل شد
    screenStream.getVideoTracks()[0].onended = () => {
      toggleScreen();  // خودکار متوقف کن
    };
    
    banner.style.display = 'block';
    setSpotlight(myId + '-screen');
    
  } catch (e) {
    if (e.name === 'NotAllowedError') {
      // کاربر کنسل کرد - OK
    } else {
      console.error('Screen share error:', e);
      showToast('اشتراک صفحه نمی‌تواند');
    }
  }
}
```

---

## مشکل 4️⃣: صدا و ویدیو همزمان

### تست

```javascript
// Console میں تست کنید:
console.log('Streams:');
console.log('Audio:', audioStream?.getAudioTracks());
console.log('Video:', videoStream?.getVideoTracks());
console.log('Screen:', screenStream?.getVideoTracks());

// Senders:
for (const { pc, name } of peers.values()) {
  console.log(name + ' Senders:');
  pc.getSenders().forEach(s => {
    console.log(s.track?.kind, s.track?.enabled, s.track?.label);
  });
}
```

### حل اگر مشکل دارید

```javascript
// اگر صدا/ویدیو غیر‌متعادل است:
// بروید به Console (F12)
// اجرا کنید:

// ✅ ری‌اینیشیالیز کنید
location.reload();

// اگر مشکل ادامه دارد:
// 1. مرورگر ببندید
// 2. دوربین/میکروفون را دوباره بررسی کنید
// 3. سرور را ری‌استارت کنید
```

---

## مشکل 5️⃣: Peer صدا/ویدیو نشنوید

### علت ممکنه

1. **WebRTC connection ناموفق**
   ```javascript
   // بررسی کنید:
   pc.connectionState  // باید 'connected'
   pc.iceConnectionState  // باید 'connected'
   ```

2. **Track ارسال نشده**
   ```javascript
   pc.getSenders().length  // باید > 0
   ```

3. **Firewall/NAT مشکل**
   - استفاده از TURN servers (قبلاً تنظیم شده)

### حل

```javascript
// Debug mode:
function debugRTC() {
  console.log('=== RTC Debug ===');
  
  for (const [id, { pc, name }] of peers) {
    console.log(\`\n📱 \${name} (\${id})\`);
    console.log('State:', pc.connectionState);
    console.log('ICE:', pc.iceConnectionState);
    console.log('Senders:', pc.getSenders().length);
    console.log('Receivers:', pc.getReceivers().length);
    
    pc.getStats().then(stats => {
      stats.forEach(report => {
        if (report.type === 'inbound-rtp') {
          console.log('Receiving:', report.kind, report.bytesReceived);
        }
      });
    });
  }
}

// استفاده:
debugRTC();
```

---

## مشکل 6️⃣: Echo یا بازخورد

### حل

```javascript
// کنسول:
document.getElementById('micBtn').onclick();  // خاموش
// یا:
audioStream.getAudioTracks()[0].enabled = false;
```

---

## ✅ Checklist نهایی

- [ ] `npm install` اجرا شد
- [ ] `npm start` اجرا می‌شود
- [ ] مرورگر: Chrome یا Firefox
- [ ] HTTPS (یا localhost)
- [ ] میکروفون/دوربین اجازه دارند
- [ ] Devices دیگر آن‌ها را استفاده نمی‌کنند
- [ ] WebSocket متصل است
- [ ] Peers داخل: `peers.size > 0`
- [ ] Console error نیست

---

## 🆘 اگر هنوز کار نمی‌کند

```bash
# 1. خروجی را ببینید
npm start 2>&1 | tee app.log

# 2. Console مرورگر (F12):
console.log('Debug:', {
  audioStream: audioStream?.getTracks(),
  videoStream: videoStream?.getTracks(),
  peers: peers.size,
  wsState: ws?.readyState
});

# 3. Network Tab (F12):
# ws:// یا wss:// متصل است؟

# 4. اگر هنوز مشکل:
# Github Issue: https://github.com/yourusername/vjvc/issues
```

---

**مشکل حل شد؟ عالی! 🎉**

اگر نه، GitHub Issue بازکنید و log ها را شیئر کنید.

---

کوتاه خلاصه:
- ✅ میکروفون/دوربین اجازه
- ✅ HTTPS فعال
- ✅ Peers متصل
- ✅ WebSocket OK
- ✅ Browser سابقه پاک (Ctrl+Shift+Delete)

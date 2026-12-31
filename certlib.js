/* certlib.js — سجل الشهادات في Firestore + رموز QR + أنواع الشهادات
   يعتمد على: firebase (compat) + qrcode.min.js + certificate.js
   الحقوق: كود المشروع. QR: qrcode-generator (MIT) داخل qrcode.min.js */
(function () {
  const BASE = 'https://tedate101-beep.github.io/Quranic-teaching-/';
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  const TYPES = {
    surah_recite: { label: 'شهادة تسميع السورة', badge: 'تسميع', kind: 'surah', mode: 'recited' },
    surah_read:   { label: 'شهادة قراءة السورة', badge: 'قراءة', kind: 'surah', mode: 'completed' },
    juz_recite:   { label: 'شهادة تسميع الجزء',  badge: 'تسميع', kind: 'juz',   mode: 'recited' },
    juz_read:     { label: 'شهادة قراءة الجزء',  badge: 'قراءة', kind: 'juz',   mode: 'completed' },
    ijazah:       { label: 'إجازة القرآن الكريم', badge: 'إجازة', kind: 'full', mode: 'recited' }
  };

  function normalize(s) {
    let t = String(s == null ? '' : s).trim();
    t = t.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660));
    t = t.replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0));
    if (/^https?:\/\//i.test(t)) {
      const m = t.match(/[?&]c=([^&#]+)/);
      if (m) t = decodeURIComponent(m[1]);
    }
    return t.replace(/\s+/g, '').toUpperCase();
  }

  function genCode() {
    const y = new Date().getFullYear();
    let s = '';
    for (let i = 0; i < 5; i++) s += ALPHA[Math.floor(Math.random() * ALPHA.length)];
    return 'WM-' + y + '-' + s;
  }

  function verifyUrl(code) { return BASE + 'verify.html?c=' + encodeURIComponent(code); }

  /* ---------- QR ---------- */
  function qrMatrix(text) {
    if (typeof window.qrcode !== 'function') return null;
    try {
      const q = window.qrcode(0, 'M');
      q.addData(text);
      q.make();
      const n = q.getModuleCount(), rows = [];
      for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(q.isDark(r, c)); rows.push(row); }
      return rows;
    } catch (e) { return null; }
  }

  /* يرسم QR على canvas في مربع (x,y,size) مع هامش أبيض */
  function drawQR(ctx, x, y, size, text, pad) {
    const m = qrMatrix(text);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, size, size);
    if (!m) { ctx.restore(); return false; }
    const quiet = pad == null ? 2 : pad;
    const n = m.length, cell = size / (n + quiet * 2);
    ctx.fillStyle = '#0f281e';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!m[r][c]) continue;
      ctx.fillRect(x + (c + quiet) * cell, y + (r + quiet) * cell, Math.ceil(cell), Math.ceil(cell));
    }
    ctx.restore();
    return true;
  }

  /* ---------- لوجو التطبيق (logo-cert.png محلي في الريبو) ---------- */
  let logoImg = null, logoLoading = null;
  function loadLogo() {
    if (logoImg) return Promise.resolve(logoImg);
    if (logoLoading) return logoLoading;
    logoLoading = new Promise(res => {
      const im = new Image();
      im.onload = () => { logoImg = im; res(im); };
      im.onerror = () => res(null);
      im.src = 'logo-cert.png?v=1';
    });
    return logoLoading;
  }
  function drawLogo(ctx, x, y, size) {
    if (!logoImg) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logoImg, x, y, size, size);
    ctx.restore();
    return true;
  }
  function drawLogoInCircle(ctx, cx, cy, r) {
    if (!logoImg) return false;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.closePath(); ctx.clip();
    ctx.drawImage(logoImg, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    return true;
  }

  /* ---------- باركود Code 128 (JsBarcode محلي في الريبو) ---------- */
  function barcodeCanvas(text, barWidth, barHeight) {
    if (typeof window.JsBarcode !== 'function') return null;
    const c = document.createElement('canvas');
    try {
      window.JsBarcode(c, String(text || ''), {
        format: 'CODE128', width: barWidth || 2, height: barHeight || 120,
        displayValue: false, margin: 0, background: '#ffffff', lineColor: '#0f281e'
      });
      return c;
    } catch (e) { return null; }
  }

  /* يرسم الباركود داخل مربع (x,y,w,h) بعرض وحدات صحيح (بدون تصغير يفسد القراءة) */
  function drawBarcode(ctx, x, y, w, h, text) {
    let c = null, bw = 1;
    for (const tryW of [5, 4, 3, 2, 1]) {
      const t = barcodeCanvas(text, tryW, h * 3);
      if (t && t.width && t.width <= w) { c = t; bw = tryW; break; }
      if (t && t.width) c = t;
    }
    if (!c || !c.width) return false;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w, h);
    ctx.imageSmoothingEnabled = false;
    const dw = Math.min(c.width, w);
    const dx = x + Math.round((w - dw) / 2);
    const dy = y + Math.round((h - Math.min(c.height, h)) / 2);
    ctx.drawImage(c, dx, dy, dw, Math.min(c.height, h));
    ctx.restore();
    return true;
  }

  function qrDataURL(text, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size || 320;
    const ok = drawQR(c.getContext('2d'), 0, 0, c.width, text);
    return ok ? c.toDataURL('image/png') : null;
  }

  /* ---------- السجل ---------- */
  async function dbReady() {
    const F = window.QuranFirebase;
    if (!F) throw new Error('no-firebase');
    await F.ready;
    if (!F.isLoggedIn) throw new Error('login');
    return F;
  }

  async function issue(opt) {
    const F = await dbReady();
    const u = F.user;
    const base = {
      type: opt.type,
      typeLabel: opt.typeLabel || (TYPES[opt.type] || {}).label || 'شهادة',
      scope: String(opt.scope || '').slice(0, 120),
      name: String(opt.name || '').slice(0, 80),
      uid: u.uid,
      sessions: Number(opt.sessions || 0),
      status: 'valid',
      app: 'mushaf-muallim',
      issuedDate: new Date().toISOString().slice(0, 10),
      issuedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    for (let i = 0; i < 4; i++) {
      const code = genCode();
      try {
        await F.db.collection('certificates').doc(code).set(Object.assign({ code }, base));
        try {
          await F.db.collection('users').doc(u.uid).collection('certificates').doc(code)
            .set(Object.assign({ code }, base, { issuedAt: new Date().toISOString() }));
        } catch (e2) { /* النسخة الشخصية اختيارية */ }
        return code;
      } catch (e) {
        if (String(e && e.code).indexOf('already-exists') >= 0) continue;
        throw e;
      }
    }
    throw new Error('code-collision');
  }

  async function get(code) {
    const F = window.QuranFirebase;
    if (!F) throw new Error('no-firebase');
    await F.ready;
    const snap = await F.db.collection('certificates').doc(normalize(code)).get();
    return snap.exists ? snap.data() : null;
  }

  /* عدد الجلسات المسجّلة للطالب: أيام فيها نشاط يومي أو إنجاز خطة حلقة */
  async function countSessions() {
    const F = window.QuranFirebase;
    if (!F) return { days: 0, list: [] };
    await F.ready;
    const set = new Set();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        const m = k && k.match(/^daily_completed_(\d{4}-\d{2}-\d{2})_/);
        if (m) set.add(m[1]);
      }
    } catch (e) {}
    if (F.isLoggedIn) {
      try {
        const snap = await F.db.collection('users').doc(F.user.uid).collection('daily').limit(400).get();
        snap.forEach(d => { const x = d.data() || {}; if (x.date) set.add(String(x.date)); });
      } catch (e) {}
    }
    const list = Array.from(set).sort();
    return { days: list.length, list };
  }

  window.WMCertRegistry = {
    BASE, TYPES, normalize, genCode, verifyUrl, issue, get, countSessions,
    qrMatrix, drawQR, qrDataURL, barcodeCanvas, drawBarcode, loadLogo, drawLogo, drawLogoInCircle,
    typeLabel: t => (TYPES[t] || {}).label || 'شهادة'
  };
})();

/* certificate.js — شهادة فاخرة + حفظ/مشاركة موثوقة على الموبايل و WebView */
(function () {
  const W = 1800, H = 1272; // A4 أفقي (وحدات منطقية)
  const SCALE = 2;           // مقياس الجودة: الرسم النهائي 3600×2544 (A4 أفقي ~300DPI)
  const GOLD = '#b8923a', GOLD2 = '#e6c76a', GREEN = '#0f281e', GREEN2 = '#1b4332';

  async function loadFonts() {
    try {
      await Promise.all([
        document.fonts.load('700 60px "Amiri"'),
        document.fonts.load('400 40px "Amiri"'),
        document.fonts.load('700 40px "Cairo"'),
        document.fonts.load('400 30px "Cairo"'),
        document.fonts.load('400 30px "Reem Kufi"')
      ]);
      await document.fonts.ready;
    } catch (e) {}
  }

  function star(ctx, cx, cy, r, n, inner) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI / n) * i - Math.PI / 2;
      const rr = i % 2 ? r * inner : r;
      ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    ctx.closePath();
  }

  function pattern(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = GREEN2; ctx.lineWidth = 2;
    const s = 120;
    for (let y = 60; y < H; y += s) for (let x = 60; x < W; x += s) {
      star(ctx, x, y, 48, 8, 0.62); ctx.stroke();
    }
    ctx.restore();
  }

  function corner(ctx, x, y, sx, sy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(0, 0); ctx.lineTo(150, 0); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(22, 120); ctx.lineTo(22, 22); ctx.lineTo(120, 22); ctx.stroke();
    ctx.fillStyle = GOLD; star(ctx, 22, 22, 26, 8, 0.5); ctx.fill();
    ctx.fillStyle = GREEN; star(ctx, 22, 22, 11, 8, 0.5); ctx.fill();
    ctx.restore();
  }

  function seal(ctx, cx, cy) {
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
    g.addColorStop(0, GOLD2); g.addColorStop(1, GOLD);
    ctx.save();
    ctx.fillStyle = g; star(ctx, cx, cy, 124, 16, 0.9); ctx.fill();
    ctx.strokeStyle = '#fff8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 96, 0, 7); ctx.stroke();
    ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(cx, cy, 86, 0, 7); ctx.fill();
    ctx.fillStyle = GOLD2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.font = '700 40px "Reem Kufi","Amiri",serif'; ctx.fillText('المصحف', cx, cy - 18);
    ctx.font = '700 40px "Reem Kufi","Amiri",serif'; ctx.fillText('المعلّم', cx, cy + 28);
    ctx.restore();
  }

  function divider(ctx, y) {
    ctx.save();
    const g = ctx.createLinearGradient(450, 0, 1350, 0);
    g.addColorStop(0, 'transparent'); g.addColorStop(.5, GOLD); g.addColorStop(1, 'transparent');
    ctx.strokeStyle = g; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(450, y); ctx.lineTo(1350, y); ctx.stroke();
    ctx.fillStyle = GOLD; star(ctx, W / 2, y, 16, 8, 0.5); ctx.fill();
    ctx.restore();
  }

  function fit(ctx, text, maxW, size, font) {
    let s = size;
    do { ctx.font = font.replace('{s}', s); s -= 2; } while (ctx.measureText(text).width > maxW && s > 20);
  }

  /**
   * opts: { canvas, title, name, line1, line2, quote, serial, supervisor }
   */
  async function draw(opts) {
    await loadFonts();
    try { if (window.WMCertRegistry && WMCertRegistry.loadLogo) await WMCertRegistry.loadLogo(); } catch (e) {}
    if (opts.variant === 'champion') return drawChampion(opts);
    const c = opts.canvas;
    c.width = W * SCALE; c.height = H * SCALE;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(SCALE, SCALE);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

    // خلفية
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffdf7'); bg.addColorStop(1, '#f3ead3');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    pattern(ctx);

    // إطارات
    ctx.strokeStyle = GREEN; ctx.lineWidth = 14; ctx.strokeRect(34, 34, W - 68, H - 68);
    const gb = ctx.createLinearGradient(0, 0, W, H);
    gb.addColorStop(0, GOLD2); gb.addColorStop(.5, GOLD); gb.addColorStop(1, GOLD2);
    ctx.strokeStyle = gb; ctx.lineWidth = 5; ctx.strokeRect(58, 58, W - 116, H - 116);
    ctx.lineWidth = 2; ctx.strokeRect(74, 74, W - 148, H - 148);
    corner(ctx, 74, 74, 1, 1); corner(ctx, W - 74, 74, -1, 1);
    corner(ctx, 74, H - 74, 1, -1); corner(ctx, W - 74, H - 74, -1, -1);

    // البسملة
    ctx.fillStyle = GREEN2; ctx.font = '700 62px "Amiri",serif';
    ctx.fillText('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', W / 2, 190);
    divider(ctx, 225);

    // العنوان
    const tg = ctx.createLinearGradient(600, 0, 1200, 0);
    tg.addColorStop(0, GOLD); tg.addColorStop(.5, '#d9b24c'); tg.addColorStop(1, GOLD);
    ctx.fillStyle = tg; fit(ctx, opts.title, 1200, 110, '700 {s}px "Reem Kufi","Amiri",serif');
    ctx.fillText(opts.title, W / 2, 360);

    // شارة نوع الشهادة (تسميع / قراءة) تحت العنوان
    if (opts.badge) {
      ctx.save();
      ctx.font = '700 34px "Cairo",sans-serif';
      const tw = ctx.measureText(opts.badge).width + 64;
      const bh = 50, by = 372, bx = W / 2 - tw / 2, r = 25;
      ctx.fillStyle = GREEN2;
      ctx.beginPath();
      ctx.moveTo(bx + r, by); ctx.lineTo(bx + tw - r, by);
      ctx.quadraticCurveTo(bx + tw, by, bx + tw, by + r);
      ctx.lineTo(bx + tw, by + bh - r);
      ctx.quadraticCurveTo(bx + tw, by + bh, bx + tw - r, by + bh);
      ctx.lineTo(bx + r, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f6e7b0';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.badge, W / 2, by + bh / 2 + 2);
      ctx.restore();
    }

    ctx.fillStyle = '#3b3b3b'; ctx.font = '400 40px "Cairo",sans-serif';
    ctx.fillText('تشهد منصة «المصحف المعلّم» بأن الطالب / الطالبة', W / 2, 460);

    // الاسم
    ctx.fillStyle = GREEN; fit(ctx, opts.name, 1250, 120, '700 {s}px "Amiri",serif');
    ctx.fillText(opts.name, W / 2, 600);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 635); ctx.lineTo(1320, 635); ctx.stroke();

    ctx.fillStyle = '#2d3748';
    fit(ctx, opts.line1, 1300, 46, '400 {s}px "Cairo",sans-serif');
    ctx.fillText(opts.line1, W / 2, 725);
    if (opts.line2) {
      ctx.fillStyle = '#5a6272';
      fit(ctx, opts.line2, 1300, 36, '400 {s}px "Cairo",sans-serif');
      ctx.fillText(opts.line2, W / 2, 790);
    }

    ctx.fillStyle = GREEN2; ctx.font = '400 48px "Amiri",serif';
    ctx.fillText(opts.quote || '«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»', W / 2, 890);

    // التذييل
    const date = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    ctx.textAlign = 'right'; ctx.fillStyle = '#3b3b3b'; ctx.font = '400 32px "Cairo",sans-serif';
    ctx.fillText('تاريخ الإصدار', W - 190, 1040);
    ctx.fillStyle = GREEN; ctx.font = '700 38px "Cairo",sans-serif';
    ctx.fillText(date, W - 190, 1090);
    if (window.WMCertRegistry && opts.serial) {
      window.WMCertRegistry.drawBarcode(ctx, W / 2 - 210, 1024, 420, 66, opts.serial);
    }
    ctx.textAlign = 'center'; ctx.fillStyle = GREEN; ctx.font = '700 32px "Cairo",sans-serif';
    ctx.fillText('رقم الشهادة: ' + (opts.serial || ''), W / 2, 1132);

    ctx.textAlign = 'left'; ctx.fillStyle = '#3b3b3b'; ctx.font = '400 32px "Cairo",sans-serif';
    ctx.fillText('إشراف وتطوير', 190, 1040);
    ctx.fillStyle = GREEN; ctx.font = '700 52px "Amiri",serif';
    ctx.fillText(opts.supervisor || 'المهندس / وائل محمد', 190, 1100);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(190, 1115); ctx.lineTo(640, 1115); ctx.stroke();

    if (window.WMCertRegistry) window.WMCertRegistry.drawLogo(ctx, 236, 112, 200);
    return c;
  }

  function crown(ctx, cx, cy) {
    const g = ctx.createLinearGradient(cx - 100, cy - 70, cx + 100, cy + 60);
    g.addColorStop(0, GOLD); g.addColorStop(.5, '#fff3b0'); g.addColorStop(1, GOLD2);
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(cx - 90, cy + 40); ctx.lineTo(cx - 105, cy - 50); ctx.lineTo(cx - 48, cy - 8); ctx.lineTo(cx, cy - 75);
    ctx.lineTo(cx + 48, cy - 8); ctx.lineTo(cx + 105, cy - 50); ctx.lineTo(cx + 90, cy + 40); ctx.closePath(); ctx.fill();
    ctx.fillRect(cx - 94, cy + 44, 188, 20);
    [[cx - 105, cy - 52, '#e74c3c'], [cx, cy - 77, '#3498db'], [cx + 105, cy - 52, '#e74c3c']].forEach(([x, y, col]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); });
  }
  function laurel(ctx, cx, cy, dir) {
    ctx.save(); ctx.fillStyle = GOLD;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.15 + i * 0.085), x = cx + dir * Math.sin(a) * 150, y = cy - Math.cos(a) * 150 + 120;
      ctx.save(); ctx.translate(x, y); ctx.rotate(dir * (a - 0.2) * -1 + (dir < 0 ? 0.4 : -0.4));
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 28, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
  async function drawChampion(opts) {
    const c = opts.canvas; c.width = W * SCALE; c.height = H * SCALE;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(SCALE, SCALE);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#07100b'); bg.addColorStop(.5, '#13261c'); bg.addColorStop(1, '#07100b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const gl = ctx.createRadialGradient(W / 2, H * .45, 40, W / 2, H * .45, H * .85);
    gl.addColorStop(0, 'rgba(230,199,106,.25)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = .07; ctx.strokeStyle = GOLD2; ctx.lineWidth = 2;
    for (let y = 60; y < H; y += 120) for (let x = 60; x < W; x += 120) { star(ctx, x, y, 48, 8, 0.62); ctx.stroke(); }
    ctx.restore();
    const gb = ctx.createLinearGradient(0, 0, W, H);
    gb.addColorStop(0, GOLD2); gb.addColorStop(.5, '#fff3b0'); gb.addColorStop(1, GOLD);
    ctx.strokeStyle = gb; ctx.lineWidth = 12; ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.lineWidth = 3; ctx.strokeRect(58, 58, W - 116, H - 116); ctx.strokeRect(72, 72, W - 144, H - 144);
    corner(ctx, 72, 72, 1, 1); corner(ctx, W - 72, 72, -1, 1); corner(ctx, 72, H - 72, 1, -1); corner(ctx, W - 72, H - 72, -1, -1);
    crown(ctx, W / 2, 190);
    ctx.fillStyle = gb; fit(ctx, opts.title || 'شهادة التفوّق — المركز الأول', 1250, 96, '700 {s}px "Reem Kufi","Amiri",serif');
    ctx.fillText(opts.title || 'شهادة التفوّق — المركز الأول', W / 2, 395);
    divider(ctx, 430);
    ctx.fillStyle = '#d9d2b8'; ctx.font = '400 38px "Cairo",sans-serif';
    ctx.fillText('تتشرّف منصة «المصحف المعلّم» بمنح هذه الشهادة إلى البطل', W / 2, 505);
    const ng = ctx.createLinearGradient(500, 0, 1300, 0);
    ng.addColorStop(0, GOLD); ng.addColorStop(.5, '#fff3b0'); ng.addColorStop(1, GOLD);
    ctx.fillStyle = ng; fit(ctx, opts.name, 1250, 128, '700 {s}px "Amiri",serif'); ctx.fillText(opts.name, W / 2, 640);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(470, 672); ctx.lineTo(1330, 672); ctx.stroke();
    ctx.fillStyle = '#f2ecd2'; fit(ctx, opts.line1, 1350, 44, '400 {s}px "Cairo",sans-serif'); ctx.fillText(opts.line1, W / 2, 765);
    ctx.fillStyle = '#b9b296'; fit(ctx, opts.line2 || '', 1350, 36, '400 {s}px "Cairo",sans-serif'); ctx.fillText(opts.line2 || '', W / 2, 828);
    ctx.fillStyle = GOLD2; ctx.font = '400 46px "Amiri",serif';
    ctx.fillText(opts.quote || '﴿وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ﴾', W / 2, 915);
    const date = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    ctx.textAlign = 'right'; ctx.fillStyle = '#cfc8ac'; ctx.font = '400 32px "Cairo",sans-serif'; ctx.fillText('تاريخ الإصدار', W - 190, 1045);
    ctx.fillStyle = GOLD2; ctx.font = '700 38px "Cairo",sans-serif'; ctx.fillText(date, W - 190, 1095);
    ctx.fillStyle = '#7d8a80'; ctx.font = '400 26px "Cairo",sans-serif'; ctx.fillText('رقم الشهادة: ' + (opts.serial || ''), W - 190, 1145);
    ctx.textAlign = 'left'; ctx.fillStyle = '#cfc8ac'; ctx.font = '400 32px "Cairo",sans-serif'; ctx.fillText('إشراف وتطوير', 190, 1045);
    ctx.fillStyle = GOLD2; ctx.font = '700 52px "Amiri",serif'; ctx.fillText(opts.supervisor || 'المهندس / وائل محمد', 190, 1105);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(190, 1120); ctx.lineTo(640, 1120); ctx.stroke();
    laurel(ctx, W / 2 - 120, 1000, -1); laurel(ctx, W / 2 + 120, 1000, 1);
    const sg = ctx.createRadialGradient(W / 2, 1080, 10, W / 2, 1080, 120); sg.addColorStop(0, '#fff3b0'); sg.addColorStop(1, GOLD);
    ctx.fillStyle = sg; star(ctx, W / 2, 1080, 124, 16, 0.9); ctx.fill();
    ctx.fillStyle = '#07100b'; ctx.beginPath(); ctx.arc(W / 2, 1080, 86, 0, 7); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = GOLD2; ctx.font = '700 44px "Reem Kufi","Amiri",serif';
    ctx.fillText('المركز', W / 2, 1070); ctx.fillText('الأول', W / 2, 1118);
    return c;
  }

  function serial() {
    return 'WM-' + new Date().getFullYear() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  function toBlob(canvas) {
    return new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('toBlob')), 'image/png'));
  }

  function blobToBase64(blob) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(',')[1]);
      r.onerror = rej; r.readAsDataURL(blob);
    });
  }

  function overlay(url, fileName) {
    // حل أخير مضمون: صورة تُحفظ بالضغط المطوّل
    let o = document.getElementById('certSaveOverlay');
    if (o) o.remove();
    o = document.createElement('div');
    o.id = 'certSaveOverlay';
    o.style.cssText = 'position:fixed;inset:0;z-index:20000;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;direction:rtl;font-family:Cairo,sans-serif';
    o.innerHTML = '<div style="color:#fff;text-align:center;font-weight:700;line-height:1.8">اضغط مطوّلاً على الصورة ثم اختر «حفظ الصورة»</div>' +
      '<img src="' + url + '" alt="' + fileName + '" style="max-width:100%;max-height:68vh;border-radius:10px;box-shadow:0 10px 40px #000">' +
      '<button style="background:#d4af37;border:0;border-radius:12px;padding:12px 28px;font-weight:800;font-size:16px">إغلاق</button>';
    o.querySelector('button').onclick = () => o.remove();
    document.body.appendChild(o);
  }

  /** حفظ الشهادة — يجرّب كل الطرق بالترتيب ولا يُغلق التطبيق أبدًا */
  async function save(canvas, fileName) {
    fileName = (fileName || 'شهادة') .replace(/[\\/:*?"<>|]/g, '_') + '.png';
    let blob;
    try { blob = await toBlob(canvas); } catch (e) { overlay(canvas.toDataURL('image/png'), fileName); return 'overlay'; }

    // 0) أندرويد WebView مخصص: حفظ مباشر في المعرض
    try{
      if(window.AndroidBridge&&AndroidBridge.saveImage){
        const ok=AndroidBridge.saveImage(await blobToBase64(blob),fileName);
        if(ok)return 'native';
      }
    }catch(e){}

    // 1) تطبيق Capacitor الأصلي (أندرويد/iOS): حفظ في الملفات ثم مشاركة
    try {
      const cap = window.Capacitor;
      if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins.Filesystem) {
        const data = await blobToBase64(blob);
        const f = await cap.Plugins.Filesystem.writeFile({ path: fileName, data, directory: 'CACHE' });
        if (cap.Plugins.Share) { await cap.Plugins.Share.share({ title: 'شهادتي', url: f.uri, dialogTitle: 'حفظ / مشاركة الشهادة' }); return 'native'; }
      }
    } catch (e) { /* ننتقل للطريقة التالية */ }

    // 2) مشاركة الملف عبر نافذة النظام (موبايل)
    try {
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'شهادتي' });
        return 'share';
      }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }

    // 3) تنزيل عادي في المتصفح
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
      const ua = navigator.userAgent;
      if (!/wv\)|Version\/.*Chrome|FBAN|FBAV|Instagram|; wv/.test(ua) && !/iPhone|iPad/.test(ua)) return 'download';
    } catch (e) {}

    // 4) الحل الأخير
    overlay(URL.createObjectURL(blob), fileName);
    return 'overlay';
  }


  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /** إجازة القرآن — تصميم الإجازة الرسمي (نفس الخلفية والإطار) مع QR وكود */
  async function drawIjazah(opts) {
    await loadFonts();
    try { if (window.WMCertRegistry && WMCertRegistry.loadLogo) await WMCertRegistry.loadLogo(); } catch (e) {}
    const c = opts.canvas; c.width = W * SCALE; c.height = H * SCALE;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(SCALE, SCALE);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffdf7'); bg.addColorStop(1, '#f3ead3');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    pattern(ctx);

    ctx.strokeStyle = GREEN; ctx.lineWidth = 14; ctx.strokeRect(34, 34, W - 68, H - 68);
    const gb = ctx.createLinearGradient(0, 0, W, H);
    gb.addColorStop(0, GOLD2); gb.addColorStop(.5, GOLD); gb.addColorStop(1, GOLD2);
    ctx.strokeStyle = gb; ctx.lineWidth = 5; ctx.strokeRect(58, 58, W - 116, H - 116);
    ctx.lineWidth = 2; ctx.strokeRect(74, 74, W - 148, H - 148);
    corner(ctx, 74, 74, 1, 1); corner(ctx, W - 74, 74, -1, 1);
    corner(ctx, 74, H - 74, 1, -1); corner(ctx, W - 74, H - 74, -1, -1);

    ctx.fillStyle = GREEN2; ctx.font = '700 58px "Amiri",serif';
    ctx.fillText('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', W / 2, 178);
    divider(ctx, 214);

    ctx.fillStyle = '#3b3b3b'; ctx.font = '400 33px "Cairo",sans-serif';
    ctx.fillText('الحمد لله رب العالمين، والصلاة والسلام على سيدنا محمد وعلى آله وصحبه أجمعين', W / 2, 282);
    ctx.fillStyle = GREEN; ctx.font = '700 36px "Cairo",sans-serif';
    ctx.fillText('أما بعد', W / 2, 336);

    ctx.fillStyle = '#2d3748'; ctx.font = '400 30px "Cairo",sans-serif';
    wrapLines(ctx, 'فإن منصة «المصحف المعلّم» — وقد وقفت على ما سجّله الطالب في سجلّها من تلاوة القرآن الكريم — تشهد بأن', 1400)
      .forEach((ln, i) => ctx.fillText(ln, W / 2, 398 + i * 44));

    ctx.fillStyle = GOLD;
    fit(ctx, opts.name, 1180, 92, '700 {s}px "Amiri",serif');
    ctx.fillText(opts.name, W / 2, 508);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(490, 536); ctx.lineTo(1310, 536); ctx.stroke();

    let size = 29, lh = 42, lines = [];
    const bodyText = opts.body || '';
    for (const s2 of [29, 27, 25, 23]) {
      ctx.font = '400 ' + s2 + 'px "Cairo",sans-serif';
      lines = wrapLines(ctx, bodyText, 1430);
      size = s2; lh = Math.round(s2 * 1.5);
      if (398 + 44 * 2 + lines.length * lh < 930) break;
    }
    ctx.fillStyle = '#2d3748'; ctx.font = '400 ' + size + 'px "Cairo",sans-serif';
    let y = 600;
    lines.forEach(ln => { ctx.fillText(ln, W / 2, y); y += lh; });

    const dy = Math.max(y + 46, 986);
    ctx.fillStyle = GREEN; ctx.font = '700 30px "Cairo",sans-serif';
    ctx.fillText(opts.hijri || '', W / 2, dy);
    ctx.fillStyle = '#3b3b3b'; ctx.font = '400 28px "Cairo",sans-serif';
    ctx.fillText(opts.greg || '', W / 2, dy + 38);

    seal(ctx, 248, 972);
    if (window.WMCertRegistry) window.WMCertRegistry.drawLogoInCircle(ctx, 248, 972, 84);
    if (window.WMCertRegistry) window.WMCertRegistry.drawLogo(ctx, 232, 84, 150);
    ctx.textAlign = 'center'; ctx.fillStyle = '#5a6272'; ctx.font = '400 22px "Cairo",sans-serif';
    ctx.fillText('ختم منصة «المصحف المعلّم»', 248, 1122);

    if (window.WMCertRegistry && opts.qrText) {
      const ok = window.WMCertRegistry.drawQR(ctx, W - 352, 838, 204, opts.qrText, 2);
      if (ok) {
        ctx.fillStyle = '#3b3b3b'; ctx.font = '400 24px "Cairo",sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('امسح للتحقق', W - 250, 820);
      }
    }
    ctx.textAlign = 'right'; ctx.fillStyle = GREEN; ctx.font = '700 30px "Cairo",sans-serif';
    ctx.fillText('كود: ' + (opts.code || ''), W - 190, 1100);
    if (window.WMCertRegistry && opts.code) {
      ctx.textAlign = 'left';
      window.WMCertRegistry.drawBarcode(ctx, W - 560, 1110, 400, 54, opts.code);
    }

    ctx.textAlign = 'center'; ctx.fillStyle = '#8a8f98'; ctx.font = '400 21px "Cairo",sans-serif';
    ctx.fillText('إجازة إلكترونية تصدرها المنصة من سجل التطبيق، ولا تغني عن إجازة الشيخ المقرئ.', W / 2, 1180);
    return c;
  }


  /* تصدير PDF بسيط (A4 أفقي) بدون مكتبات خارجية — الصورة JPEG عالية الجودة داخل PDF */
  async function savePDF(canvas, fileName) {
    fileName = (fileName || 'شهادة').replace(/[\\/:*?"<>|]/g, '_') + '.pdf';
    const jpeg = canvas.toDataURL('image/jpeg', 0.96).split(',')[1];
    const bin = atob(jpeg);
    const imgLen = bin.length;
    const pageW = 841.89, pageH = 595.28; // A4 أفقي بالنقاط
    const head = '%PDF-1.4\n';
    const objs = [];
    objs.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    objs.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    objs.push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageW + ' ' + pageH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
    const imgHead = '4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + imgLen + ' >>\nstream\n';
    const imgTail = '\nendstream\nendobj\n';
    const content = 'q ' + pageW + ' 0 0 ' + pageH + ' 0 0 cm /Im0 Do Q';
    objs.push('5 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');

    // حساب الإزاحات
    let offset = head.length;
    const parts = [];
    const offsets = [];
    // obj1..3
    offsets.push(offset); parts.push(objs[0]); offset += objs[0].length;
    offsets.push(offset); parts.push(objs[1]); offset += objs[1].length;
    offsets.push(offset); parts.push(objs[2]); offset += objs[2].length;
    // obj4 (image, binary)
    offsets.push(offset); offset += imgHead.length + imgLen + imgTail.length;
    // obj5
    offsets.push(offset); parts.push(objs[3]); offset += objs[3].length;
    const xrefPos = offset;
    let xref = 'xref\n0 6\n0000000000 65535 f \n';
    offsets.forEach(o => { xref += ('0000000000' + o).slice(-10) + ' 00000 n \n'; });
    const trailer = 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';

    const enc = s2 => { const a = new Uint8Array(s2.length); for (let i = 0; i < s2.length; i++) a[i] = s2.charCodeAt(i) & 0xff; return a; };
    const chunks = [enc(head), enc(parts[0]), enc(parts[1]), enc(parts[2]), enc(imgHead), enc(bin), enc(imgTail), enc(parts[3]), enc(xref), enc(trailer)];
    const blob = new Blob(chunks, { type: 'application/pdf' });
    try {
      const file = new File([blob], fileName, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'شهادتي PDF' });
        return 'share';
      }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
      return 'download';
    } catch (e) { return 'fail'; }
  }

  window.WMCert = { draw, drawIjazah, save, savePDF, serial, wrapLines, SCALE };
})();

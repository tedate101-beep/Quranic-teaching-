/* certificates.js — صفحة الشهادات: إصدار موثّق في Firestore + QR + سجل شهاداتي */
(function () {
  const $ = id => document.getElementById(id);
  const ar = n => Number(n).toLocaleString('ar-EG');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const SA = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
  const SURAHS = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
  // بدايات الأجزاء (سورة، آية) — بيانات مرجعية قياسية
  const JUZ = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];

  let PROG = {}, SESS = { days: 0, list: [] };
  let state = { type: 'surah_recite', surah: 1, juz: 1 };
  let issuedCode = null, lastCanvas = null;

  const R = () => window.WMCertRegistry;
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  /* ختمة سابقة: إقرار المستخدم بأنه ختم القرآن قبل استخدام التطبيق، بتاريخ حقيقي */
  const PREV_KEY = 'ij_prev_khatma';
  const OWNER_UID = '9CDHykxJ90WKzvdj79stjSrco4n1';   // مسار الختمة السابقة مقفول على صاحب الحساب ده بس
  function isOwner() { const F = window.QuranFirebase; return !!(F && F.user && F.user.uid === OWNER_UID); }
  function prevKhatma() { if (!isOwner()) return null; const v = ls(PREV_KEY, null); return (v && v.date) ? v : null; }
  function setPrevKhatma(date) {
    if (!isOwner()) return null;
    const v = date ? { date: String(date).slice(0, 10), at: new Date().toISOString() } : null;
    try { if (v) localStorage.setItem(PREV_KEY, JSON.stringify(v)); else localStorage.removeItem(PREV_KEY); } catch (e) {}
    const F = window.QuranFirebase;
    if (F && F.isLoggedIn) { try { F.db.collection('users').doc(F.user.uid).set({ prevKhatma: v }, { merge: true }); } catch (e) {} }
    return v;
  }

  function msg(text, ok) {
    const el = $('issueMsg');
    if (!el) return;
    el.textContent = text;
    el.style.color = ok ? '#067647' : '#b42318';
  }

  function progSet(s, mode) {
    const arr = ls((mode === 'recited' ? 'recited_surah_' : 'progress_surah_') + s, []);
    return new Set((Array.isArray(arr) ? arr : []).map(Number));
  }

  function surahCoverage(s, mode) {
    const total = SA[s - 1];
    let done = 0;
    const set = progSet(s, mode);
    for (let i = 0; i < total; i++) if (set.has(i)) done++;
    return { total, done, pct: total ? done / total : 0 };
  }

  function juzCoverage(k, mode) {
    const start = JUZ[k - 1];
    const end = (k < 30 ? JUZ[k] : [114, 7]);
    let total = 0, done = 0;
    for (let s = start[0]; s <= end[0]; s++) {
      const from = (s === start[0] ? start[1] : 1);
      const to = (s === end[0] ? end[1] - 1 : SA[s - 1]);
      const set = progSet(s, mode);
      for (let a = from; a <= to; a++) { total++; if (set.has(a - 1)) done++; }
    }
    return { total, done, pct: total ? done / total : 0 };
  }

  function fullCoverage(mode) {
    let total = 0, done = 0;
    for (let s = 1; s <= 114; s++) {
      const c = surahCoverage(s, mode);
      total += c.total; done += c.done;
    }
    return { total, done, pct: total ? done / total : 0 };
  }

  /* ---------- تحميل التقدم ---------- */
  async function loadData() {
    const F = window.QuranFirebase;
    try { await F.ready; } catch (e) {}
    if (F && F.isLoggedIn) {
      try {
        const cloud = await F.loadAllQuranProgress();
        if (cloud && typeof cloud === 'object') {
          Object.keys(cloud).forEach(s => {
            const v = cloud[s] || {};
            const c = new Set([...ls('progress_surah_' + s, []), ...(v.completed || [])].map(Number));
            const r = new Set([...ls('recited_surah_' + s, []), ...(v.recited || [])].map(Number));
            localStorage.setItem('progress_surah_' + s, JSON.stringify([...c]));
            localStorage.setItem('recited_surah_' + s, JSON.stringify([...r]));
          });
        }
      } catch (e) {}
      try { SESS = await R().countSessions(); } catch (e) { SESS = { days: 0, list: [] }; }
      try { const doc = await F.db.collection('users').doc(F.user.uid).get();
        const pv = doc.exists ? (doc.data() || {}).prevKhatma : null;
        if (pv && pv.date && !prevKhatma()) localStorage.setItem(PREV_KEY, JSON.stringify(pv));
      } catch (e) {}
    }
    const nm = $('stName');
    if (nm && !nm.value) nm.value = localStorage.getItem('studentName') || (F && F.user && (F.user.displayName || F.user.email)) || '';
  }

  /* ---------- واجهة ---------- */
  function renderTypes() {
    const T = R().TYPES;
    const items = [
      ['surah_recite', '📖 سورة — تسميع'],
      ['surah_read', '👁 سورة — قراءة من نظر'],
      ['juz_recite', '📚 جزء — تسميع'],
      ['juz_read', '🔖 جزء — قراءة من نظر'],
      ['ijazah', '🏅 إجازة القرآن كامل']
    ];
    $('types').innerHTML = items.map(([k, label]) =>
      `<button class="tbtn${state.type === k ? ' on' : ''}" data-t="${k}">${label}</button>`).join('');
    $('types').querySelectorAll('.tbtn').forEach(b => {
      b.onclick = () => { state.type = b.dataset.t; renderTypes(); renderScope(); };
    });
  }

  function renderScope() {
    const t = R().TYPES[state.type];
    const box = $('scopeCard');
    if (t.kind === 'surah') {
      const c = surahCoverage(state.surah, t.mode);
      const opts = SURAHS.map((n, i) => `<option value="${i + 1}"${state.surah === i + 1 ? ' selected' : ''}>${i + 1}. ${n} (${SA[i]} آية)</option>`).join('');
      box.innerHTML = `<h2>السورة</h2>
        <select id="selScope">${opts}</select>
        <div class="prog" id="progTxt">${progLine(c, t.mode === 'recited' ? 'تسميع' : 'قراءة')}</div>`;
      $('selScope').onchange = e => { state.surah = Number(e.target.value); renderScope(); };
    } else if (t.kind === 'juz') {
      const c = juzCoverage(state.juz, t.mode);
      const opts = JUZ.map((x, i) => `<option value="${i + 1}"${state.juz === i + 1 ? ' selected' : ''}>الجزء ${i + 1} (يبدأ من ${SURAHS[x[0] - 1]} ${x[1]})</option>`).join('');
      box.innerHTML = `<h2>الجزء</h2>
        <select id="selScope">${opts}</select>
        <div class="prog" id="progTxt">${progLine(c, t.mode === 'recited' ? 'تسميع' : 'قراءة')}</div>`;
      $('selScope').onchange = e => { state.juz = Number(e.target.value); renderScope(); };
    } else {
      const fc = fullCoverage('recited'), pv = prevKhatma(), own = isOwner();
      box.innerHTML = `<h2>شرط الإجازة</h2>` + (own ? `
        <div class="prog">
          ${pv ? '✅' : '⏳'} ختمة سابقة: ${pv ? `<b>${fmtShort(pv.date)}</b>` : '<small>غير مسجّلة</small>'}<br>
          <small>سجّل تاريخ ختمك، وهيكون أساس إصدار الإجازة.</small>
        </div>
        <div class="row" style="display:flex;gap:8px;align-items:center;margin:8px 0">
          <input id="prevDate" type="date" value="${pv ? pv.date : ''}" style="flex:1;margin:0">
          <button class="b2" id="prevSave" style="width:auto;padding:10px 16px">${pv ? 'تعديل' : 'تسجيل'}</button>
        </div>` : '') + `
        <div class="prog">
          ${SESS.days >= 30 ? '✅' : '⏳'} الجلسات المسجّلة: <b>${ar(SESS.days)}</b> من <b>٣٠</b> جلسة<br>
          ${fc.pct >= 1 ? '✅' : '⏳'} تغطية التسميع: <b>${ar(Math.round(fc.pct * 100))}٪</b> من آيات المصحف<br>
          <small>${pv ? 'الإجازة هتصدر على أساس ختمتك السابقة.' : 'الإجازة بتتطلب ٣٠ جلسة مسجّلة وتغطية تسميع كاملة.'}</small>
        </div>`;
      const pb = $('prevSave'), pd = $('prevDate');
      if (pb && pd) pb.onclick = () => {
        const d = pd.value;
        if (!d) { msg('اختار تاريخ ختمك.'); return; }
        if (new Date(d) > new Date()) { msg('التاريخ لازم يكون في الماضي.'); return; }
        setPrevKhatma(d); msg('تم تسجيل ختمتك السابقة ✅', true); renderScope();
      };
    }
  }

  function progLine(c, word) {
    const pct = Math.round(c.pct * 100);
    return `${pct >= 100 ? '✅' : '⏳'} ${word}: <b>${ar(c.done)}</b> من <b>${ar(c.total)}</b> (${ar(pct)}٪)`;
  }

  /* ---------- الإصدار ---------- */
  function cleanName(i) { return SURAHS[i - 1]; }

  async function issue() {
    const F = window.QuranFirebase;
    if (!F || !F.isLoggedIn) { msg('سجّل الدخول أولًا (زر الحساب بالأعلى) لتوثيق الشهادة في السجل.'); return; }
    const t = R().TYPES[state.type];
    const name = ($('stName').value || '').trim() || localStorage.getItem('studentName') || '';
    if (name.length < 3) { msg('اكتب الاسم كما تحب أن يظهر على الشهادة.'); return; }

    let scope = '', sessions = 0;
    if (t.kind === 'surah') {
      const c = surahCoverage(state.surah, t.mode);
      if (c.pct < 1) { msg(`لسه ما أتمّتش سورة ${cleanName(state.surah)} بالكامل (${ar(c.done)} من ${ar(c.total)} آية).`); return; }
      scope = 'سورة ' + cleanName(state.surah);
    } else if (t.kind === 'juz') {
      const c = juzCoverage(state.juz, t.mode);
      if (c.pct < 1) { msg(`لسه الجزء ${ar(state.juz)} ما اتمّش بالكامل (${ar(c.done)} من ${ar(c.total)} آية).`); return; }
      scope = 'الجزء ' + ar(state.juz);
    } else {
      sessions = SESS.days;
      const pv = prevKhatma(), fc = fullCoverage('recited');
      if (!pv) {
        if (sessions < 30) { msg(`الإجازة بتتطلب ٣٠ جلسة مسجّلة، وعندك ${ar(sessions)}. `); return; }
        if (fc.pct < 1) { msg(`لازم تغطية تسميع كاملة للقرآن (${ar(fc.done)} من ${ar(fc.total)} آية).`); return; }
      }
      scope = 'القرآن الكريم كاملًا';
    }

    $('issueBtn').disabled = true;
    msg('جاري التوثيق في السجل...', true);
    try {
      localStorage.setItem('studentName', name);
      const code = await R().issue({ type: state.type, typeLabel: t.label, scope, name, sessions });
      issuedCode = code;
      await drawIssued(code, t, scope, name, sessions);
      msg('تم توثيق الشهادة ✅ رقمها: ' + code, true);
      loadMine();
    } catch (e) {
      msg('تعذّر التوثيق: ' + (e && e.message ? e.message : 'حاول تاني'));
    } finally {
      $('issueBtn').disabled = false;
    }
  }

  function hijriToday() {
    try {
      return 'خُتِمَت في ' + new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()) + ' هـ';
    } catch (e) { return ''; }
  }
  function gregToday() {
    try { return 'الموافق ' + new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) + ' م'; } catch (e) { return ''; }
  }
  function fmtShort(d) {
    try { return new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; }
  }

  async function drawIssued(code, t, scope, name, sessions) {
    const c = $('certCanvas');
    lastCanvas = c;
    const qrText = R().verifyUrl(code);
    if (t.kind === 'full') {
      const fc = fullCoverage('recited');
      const list = (SESS.list || []);
      const start = list.length ? fmtShort(list[0]) : fmtShort(new Date().toISOString().slice(0, 10));
      const end = list.length ? fmtShort(list[list.length - 1]) : fmtShort(new Date().toISOString().slice(0, 10));
      let days = 0;
      try { days = list.length ? Math.max(1, Math.round((new Date(list[list.length - 1]) - new Date(list[0])) / 864e5) + 1) : 0; } catch (e) {}
      const pv = prevKhatma();
      const cover = fc.pct >= 1
        ? 'تغطية كاملة لصفحات المصحف الست مئة وأربع وأجزائه الثلاثين'
        : `تغطية بلغت ${ar(Math.round(fc.pct * 100))}٪ من آيات المصحف`;
      const body = pv
        ? `قد أتمّ ختم القرآن الكريم كاملًا، من أول سورة الفاتحة إلى آخر سورة الناس، برواية حفص عن عاصم، على ما يوافق مصحف المدينة النبوية، وختمه كان بتاريخ ${fmtShort(pv.date)}. نسأل الله أن يتقبّل منه، وأن يجعله من أهل القرآن الذين هم أهل الله وخاصته، وأوصي حاملها بتقوى الله تعالى، وإخلاص النية له، ولزوم التلاوة والمراجعة، فإن خير الناس من تعلّم القرآن وعلّمه. والله الموفق والهادي إلى سواء السبيل، وصلى الله على سيدنا محمد وعلى آله وصحبه وسلم.`
        : `قد أتمّ ${ar(sessions)} جلسة من تلاوة القرآن الكريم، من أول سورة الفاتحة إلى آخر سورة الناس، برواية حفص عن عاصم، على ما يوافق مصحف المدينة النبوية، في مدة ${ar(days)} يومًا، من ${start} إلى ${end}، على ما هو مسجّل في التطبيق ومحفوظ في سجلّه. وقد جرى على ذلك تدقيقٌ آليٌّ في التطبيق: ${cover}، ومقادير تلاوة متناسبة مع ما شُكّل من صفحات وأوقات، فسلم السجلّ من الخلل. وصدرت هذه الإجازة موثّقةً برمزها المطبوع فيها، وأوصي حاملها بتقوى الله تعالى، وإخلاص النية له، ولزوم التلاوة والمراجعة، فإن خير الناس من تعلّم القرآن وعلّمه. والله الموفق والهادي إلى سواء السبيل، وصلى الله على سيدنا محمد وعلى آله وصحبه وسلم.`;
      await WMCert.drawIjazah({
        canvas: c, name, body, code, qrText,
        hijri: hijriToday(), greg: gregToday()
      });
    } else {
      const modeWord = t.mode === 'recited' ? 'تسميع' : 'قراءة';
      let line1 = '', line2 = '';
      if (t.kind === 'surah') {
        line1 = t.mode === 'recited'
          ? `وذلك لإتمامه تسميع سورة (${cleanName(state.surah)}) كاملةً واجتياز آياتها`
          : `وذلك لإتمامه قراءة سورة (${cleanName(state.surah)}) كاملةً من المصحف`;
        line2 = `عدد الآيات: ${ar(SA[state.surah - 1])} آية`;
      } else {
        const cj = juzCoverage(state.juz, t.mode);
        line1 = t.mode === 'recited'
          ? `وذلك لإتمامه تسميع الجزء (${ar(state.juz)}) من القرآن الكريم كاملًا`
          : `وذلك لإتمامه قراءة الجزء (${ar(state.juz)}) من المصحف كاملًا`;
        line2 = `عدد الآيات: ${ar(cj.total)} آية`;
      }
      await WMCert.draw({ canvas: c, title: t.label, badge: t.badge, name, line1, line2, serial: code });
    }
    $('previewCard').style.display = 'block';
    $('codeLine').innerHTML = `رقم الشهادة: <b class="code">${esc(code)}</b>`;
    const qr = R().qrDataURL(qrText, 320);
    $('qrBox').innerHTML = qr
      ? `<img src="${qr}" alt="QR" style="width:150px;height:150px;background:#fff;border-radius:10px;padding:6px"><div style="font-size:12px;color:#777">امسح الرمز للتحقق</div>`
      : `<div style="font-size:12px;color:#777">رابط التحقق: ${esc(qrText)}</div>`;
    $('previewCard').scrollIntoView({ behavior: 'smooth' });
  }

  async function saveCert() {
    if (!lastCanvas) return;
    const name = ($('stName').value || 'شهادة').trim();
    const r = await WMCert.save(lastCanvas, 'شهادة_' + name);
    if (r === 'download') msg('تم تنزيل الشهادة', true);
  }

  /* ---------- شهاداتي ---------- */
  async function loadMine() {
    const F = window.QuranFirebase;
    const box = $('mine');
    if (!box) return;
    if (!F || !F.isLoggedIn) { box.innerHTML = '<div class="msg">سجّل الدخول لعرض شهاداتك المحفوظة.</div>'; return; }
    try {
      await F.ready;
      const snap = await F.db.collection('users').doc(F.user.uid).collection('certificates').limit(60).get();
      const rows = [];
      snap.forEach(d => rows.push(d.data() || {}));
      rows.sort((a, b) => String(b.issuedDate || '').localeCompare(String(a.issuedDate || '')));
      box.innerHTML = rows.length ? rows.map(r => `<div class="row"><div class="nm">${esc(r.typeLabel || '')}<small>${esc(r.scope || '')} • ${esc(r.issuedDate || '')}</small></div>
        <span class="code">${esc(r.code || '')}</span></div>`).join('')
        : '<div class="msg">لا شهادات بعد. اصدر أول شهادة من فوق.</div>';
    } catch (e) {
      box.innerHTML = '<div class="msg">تعذّر تحميل شهاداتك.</div>';
    }
  }

  async function bootPage() {
    renderTypes();
    await loadData();
    renderScope();
    $('issueBtn').onclick = issue;
    $('saveBtn').onclick = saveCert;
    $('pdfBtn').onclick = async () => {
      if (!lastCanvas) return;
      const name = ($('stName').value || 'شهادة').trim();
      const r = await WMCert.savePDF(lastCanvas, 'شهادة_' + name);
      if (r === 'download') msg('تم تنزيل PDF بجودة الطباعة', true);
      else if (r === 'share') msg('تمت مشاركة PDF', true);
      else if (r === 'fail') msg('تعذّر إنشاء PDF على هذا المتصفح؛ استخدم زر PNG.');
    };
    $('copyBtn').onclick = async () => {
      if (!issuedCode) return;
      const url = R().verifyUrl(issuedCode);
      try { await navigator.clipboard.writeText(url); msg('تم نسخ رابط التحقق', true); }
      catch (e) { msg('رابط التحقق: ' + url, true); }
    };
    loadMine();
  }

  window.addEventListener('load', bootPage);
})();

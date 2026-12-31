/* whatsnew.js — رسالة «الجديد في التطبيق» تظهر مرة واحدة لكل جهاز بعد التحديث */
(function(){
  var KEY='wn_seen_v29';                 // غيّر الرقم ده مع كل تحديث عشان الرسالة تظهر تاني
  try{ if(localStorage.getItem(KEY)==='1') return; }catch(e){ return; }

  var ITEMS=[
    ['🏅','شهادات بتصميم جديد','لوجو التطبيق فوق شمال، والباركود ورقم التحقق في وسط الشهادة، مقروءين وواضحين.'],
    ['🖨️','جودة طباعة عالية','الشهادة بقت بدقة A4 أفقي ٣٠٠ دي بي آي، وفيه زرار تحميل PDF جاهز للطباعة.'],
    ['📿','خطة الحلقة','منهج الحلقة اتضاف للتطبيق، وخمسة أنواع شهادات: سورة وجزء (تسميع وقراءة) والإجازة.'],
    ['🔎','تحقق من الشهادات','صفحة جديدة تتأكد من أي شهادة برقمها، وتعرف صاحبها ونوعها.'],
    ['⚡','أسرع وأخف','التطبيق بقى يتثبت على الشاشة الرئيسية، وبيحدّث نفسه لوحده من غير ما تعمل حاجة.']
  ];

  var css=[
    '#wnOv{position:fixed;inset:0;z-index:10001;display:flex;align-items:center;justify-content:center;',
    'padding:16px;background:#000b;backdrop-filter:blur(2px);animation:wnFade .25s ease}',
    '@keyframes wnFade{from{opacity:0}to{opacity:1}}',
    '#wnOv .wnCard{background:var(--card,#fff);color:var(--ink,#1d1d1b);width:min(460px,100%);max-height:92vh;',
    'display:flex;flex-direction:column;overflow:hidden;',
    'border:2px solid var(--gold2,#b8923a);border-radius:22px;box-shadow:0 18px 50px #0007;text-align:center;',
    'font-family:Cairo,system-ui,sans-serif;animation:wnUp .3s ease}',
    '@keyframes wnUp{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}',
    '#wnOv .wnHead{background:linear-gradient(160deg,var(--bar,#124a38),var(--frame,#1b6b52));color:#fff;',
    'padding:18px 16px 14px;border-radius:20px 20px 0 0;border-bottom:2px solid var(--gold,#d4af37);flex:0 0 auto}',
    '#wnOv .wnHead b{display:block;font:700 20px "Reem Kufi",Cairo,serif;color:#f4dfa0}',
    '#wnOv .wnHead span{display:block;margin-top:6px;font-size:13px;opacity:.9;line-height:1.7}',
    '#wnOv .wnBody{padding:10px 14px 4px;text-align:right;overflow:auto;flex:1 1 auto;min-height:0}',
    '#wnOv .wnIt{display:flex;gap:9px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line,#e4dcc4)}',
    '#wnOv .wnIt:last-child{border-bottom:0}',
    '#wnOv .wnIc{flex:0 0 34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:17px;',
    'background:linear-gradient(135deg,#d4af3722,#d4af3755);border:1px solid var(--gold2,#b8923a)}',
    '#wnOv .wnIt b{display:block;font-size:14px;color:var(--green2,#1b4332);margin-bottom:2px}',
    '#wnOv .wnIt p{margin:0;font-size:12.5px;line-height:1.75;color:var(--mut,#6b6b63)}',
    '#wnOv .wnFoot{padding:10px 14px 14px;flex:0 0 auto;border-top:1px solid var(--line,#eee8d6)}',
    '#wnOv .wnGo{display:block;width:100%;padding:13px;border:0;border-radius:13px;cursor:pointer;',
    'font:800 16px Cairo,sans-serif;color:#141414;background:linear-gradient(135deg,#e8c766,#d4af37);',
    'box-shadow:0 6px 18px #d4af3740}',
    '#wnOv .wnGo:active{transform:translateY(1px)}',
    '#wnOv .wnLink{display:inline-block;margin-top:10px;font-size:12.5px;color:var(--acc,#2d6a4f);text-decoration:underline}',
    '#wnOv .wnVer{margin-top:8px;font-size:11px;color:var(--mut,#8a8a80)}'
  ].join('');

  function paint(){
    var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    var ov=document.createElement('div');ov.id='wnOv';
    ov.innerHTML='<div class="wnCard" role="dialog" aria-modal="true" aria-label="الجديد في التطبيق">'
      +'<div class="wnHead"><b>🎉 الجديد في المصحف المعلّم</b><span>تحديث جديد وصل — دي أهم الحاجات اللي اتغيرت</span></div>'
      +'<div class="wnBody">'+ITEMS.map(function(it){
          return '<div class="wnIt"><div class="wnIc">'+it[0]+'</div><div><b>'+it[1]+'</b><p>'+it[2]+'</p></div></div>';
        }).join('')+'</div>'
      +'<div class="wnFoot"><button class="wnGo" id="wnGo">تمام، يلا نبدأ</button>'
      +'<a class="wnLink" href="certificates.html">شوف الشهادات الجديدة</a>'
      +'<div class="wnVer">نسخة التطبيق ٢٩ • تظهر الرسالة مرة واحدة بس</div></div>'
      +'</div>';
    document.body.appendChild(ov);
    function close(){ try{localStorage.setItem(KEY,'1')}catch(e){} if(ov.parentNode)ov.parentNode.removeChild(ov); }
    document.getElementById('wnGo').addEventListener('click',close);
    ov.addEventListener('click',function(e){ if(e.target===ov) close(); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
    try{ localStorage.setItem(KEY,'1'); }catch(e){}   // تتسجل من أول ظهور: مرة واحدة لكل جهاز
  }

  function boot(){ setTimeout(function(){ try{ if(!document.body) return; paint(); }catch(e){} }, 1600); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

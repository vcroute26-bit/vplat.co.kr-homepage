/* ===== 홈 프롤로그: 스크롤에 맞춰 장면이 넘어감 =====
   섹션(350vh) 안에서 화면(stage)이 고정되고, 스크롤 진행률 p(0~1)로 장면을 그림
   0.00~0.17  "투자 유치, 아직도 데모데이와 인맥에…" (섹션이 올라올 때부터 보임 → 사라짐)
   0.19~0.44  "콜드메일을 보내도 오늘도 답장은 없습니다." + 보낸 메일에 '답장 없음'이 하나씩
   0.44~0.72  "VCroute는 초개인화 분석으로 핏 × 타이밍이 맞는 펀드를…" + 폰이 올라오고 맞는 펀드가 채워짐
   0.70~0.96  연결 버튼이 눌리고 폰이 사라지며 배경이 검정 → 흰색
   1.00       고정이 풀리고 바로 아래 3각 매칭 섹션이 올라옴 */
(function(){
  'use strict';

  var root = document.getElementById('pro');
  if(!root) return;
  var stage = root.querySelector('.pro-stage');
  var l1 = root.querySelector('.pro-l1');
  var l2 = root.querySelector('.pro-l2');
  var mails = Array.prototype.slice.call(root.querySelectorAll('.pro-mails li'));
  var mailBox = root.querySelector('.pro-mails');
  var cap = root.querySelector('.pro-cap');
  var phone = root.querySelector('.pro-phone');
  var cards = Array.prototype.slice.call(root.querySelectorAll('.pro-card'));
  var btn = root.querySelector('.pro-btn');
  var header = document.querySelector('header');

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce){ root.classList.add('is-static'); return; }

  var DARK = [10, 10, 10];

  function clamp01(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b){ return clamp01((p - a) / (b - a)); }
  function easeOut(x){ return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x){ return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function mix(a, b, t){ return Math.round(a + (b - a) * t); }
  function show(el, o, y){
    el.style.opacity = o;
    el.style.visibility = o <= 0.001 ? 'hidden' : '';
    if(y !== undefined) el.style.transform = y;
  }

  /* ---------- 크기 ---------- */
  var S = { w: 0, h: 0, pw: 0, ph: 0 };
  function layout(){
    var top = header ? header.offsetHeight : 0;
    root.style.setProperty('--pro-top', top + 'px');
    S.w = stage.clientWidth; S.h = stage.clientHeight;
    if(!S.w || !S.h) return false;
    var mobile = S.w <= 600;
    var capH = mobile ? 104 : 136;
    S.ph = Math.round(Math.min(mobile ? 540 : 600, S.h - capH - 8));
    S.pw = Math.round(Math.min(S.ph * .49, S.w - 48));
    phone.style.setProperty('--pw', S.pw + 'px');
    phone.style.setProperty('--ph', S.ph + 'px');
    return true;
  }

  /* ---------- 그리기 ---------- */
  function render(p){
    // 장면 1
    var o1 = 1 - seg(p, .10, .17);
    show(l1, o1, 'translateY(calc(-50% - ' + (24 * seg(p, .10, .17)) + 'px))');

    // 장면 2
    var in2 = easeOut(seg(p, .19, .25)), out2 = seg(p, .38, .44);
    show(l2, in2 * (1 - out2), 'translateY(calc(-50% + ' + (16 * (1 - in2) - 24 * out2) + 'px))');
    show(mailBox, 1 - out2, 'translateX(-50%) translateY(' + (-24 * out2) + 'px)');
    mails.forEach(function(li, i){
      var a = easeOut(seg(p, .24 + i * .035, .28 + i * .035));
      li.style.opacity = a;
      li.style.transform = 'translateY(' + (10 * (1 - a)) + 'px)';
      li.lastChild.style.opacity = seg(p, .27 + i * .035, .30 + i * .035);
    });

    // 장면 3: 글 + 폰
    var bg = easeInOut(seg(p, .76, .92));
    var capIn = easeOut(seg(p, .45, .51)), capOut = seg(p, .76, .82);
    show(cap, capIn * (1 - capOut), 'translateY(' + (14 * (1 - capIn)) + 'px)');

    var rise = easeOut(seg(p, .44, .57));
    var leave = easeInOut(seg(p, .80, .96));
    show(phone, Math.min(1, rise * 1.4) * (1 - leave),
      'translateY(' + ((1 - rise) * (S.ph * .9) + leave * 30) + 'px) scale(' + (1 - .05 * leave) + ')');
    cards.forEach(function(c, i){
      var a = easeOut(seg(p, .56 + i * .045, .61 + i * .045));
      c.style.opacity = a;
      c.style.transform = 'translateY(' + (12 * (1 - a)) + 'px)';
      c.querySelector('.c-bar i').style.width = 'calc(var(--m) * ' + easeOut(seg(p, .58 + i * .045, .63 + i * .045)) + ')';
    });
    btn.classList.toggle('press', p >= .745 && p < .82);   // 멈춤 지점(.73)을 지나 다음으로 넘어갈 때 눌림

    // 장면 4: 배경 검정 → 흰색
    var c = 'rgb(' + mix(DARK[0], 255, bg) + ',' + mix(DARK[1], 255, bg) + ',' + mix(DARK[2], 255, bg) + ')';
    stage.style.background = c;
    root.style.background = c;
  }

  /* ---------- 스크롤 ---------- */
  var ticking = false, ready = false;
  function progress(){
    var r = root.getBoundingClientRect();
    var top = header ? header.offsetHeight : 0;
    var total = root.offsetHeight - stage.clientHeight;
    return total > 0 ? clamp01((top - r.top) / total) : 0;
  }
  function update(){
    ticking = false;
    if(!root.offsetHeight) return;                       // 홈이 숨겨져 있음
    if(!ready && !(ready = layout())) return;
    render(progress());
  }
  function request(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }

  window.addEventListener('scroll', request, { passive: true });
  function relayout(){ ready = false; request(); }
  if('ResizeObserver' in window) new ResizeObserver(relayout).observe(stage);
  else window.addEventListener('resize', relayout);
  window.addEventListener('hashchange', relayout);

  root.classList.add('is-js');
  ready = layout();
  if(ready) render(progress());
})();

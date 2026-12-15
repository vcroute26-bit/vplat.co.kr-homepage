/* ===== Service · VCroute 1섹션 =====
   섹션(430vh) 안에서 화면이 고정되고 스크롤 진행률로 장면을 그림
   처음 24%  도입: "VCroute ◆" 글자 로고 → 아이콘이 커지며 파란 빛으로 녹음 (카카오뱅크 AI 첫 화면 방식)
   나머지 76%를 다시 0~1(p)로 나눠 아래 시간표대로 진행
   0.00~0.24  수집: 공공데이터·크롤링 항목이 하나씩 나타남           (문구 01)
   0.22~0.36  수집 → 파생지표 연결선이 그려짐
   0.32~0.50  파생지표 항목이 하나씩 나타남                           (문구 02)
   0.48~0.60  파생지표 → 시장 지도 연결선
   0.56~0.76  스타트업·투자자·펀드 수가 0부터 카운팅                   (문구 03)
   0.76~1.00  완성 화면 유지
   휴대폰(760px 이하)·움직임 줄이기: 고정 없이 완성 화면, 화면에 들어오면 숫자만 한 번 카운팅
   숫자는 HTML의 data-n 값(쉼표 표기)을 씀 → scripts/update-stats.mjs가 매주 함께 갱신 */
(function(){
  'use strict';

  var root = document.getElementById('vcd');
  if(!root) return;
  var stage = root.querySelector('.vcd-stage');
  var flow = root.querySelector('.vcd-flow');
  var svg = root.querySelector('.vcd-lines');
  var stepEl = root.querySelector('.vcd-step');
  var titles = Array.prototype.slice.call(root.querySelectorAll('.vcd-t'));
  var heads = Array.prototype.slice.call(root.querySelectorAll('.vcd-h'));
  var srcItems = Array.prototype.slice.call(root.querySelectorAll('.vcd-src .vcd-badge, .vcd-src li'));
  var srcLis = Array.prototype.slice.call(root.querySelectorAll('.vcd-src li'));
  var midUl = root.querySelector('.vcd-mid ul');
  var midLis = Array.prototype.slice.call(root.querySelectorAll('.vcd-mid li'));
  var outs = Array.prototype.slice.call(root.querySelectorAll('.vcd-n'));
  var nums = outs.map(function(o){
    var b = o.querySelector('b');
    return { el: b, n: parseInt((b.getAttribute('data-n') || '0').replace(/,/g, ''), 10) || 0 };
  });
  var header = document.querySelector('header');
  var STEPS = [['01', '수집'], ['02', '파생지표'], ['03', '시장 지도']];

  function clamp01(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b){ return clamp01((p - a) / (b - a)); }
  function ease(x){ return 1 - Math.pow(1 - clamp01(x), 3); }
  function fmt(n){ return Math.round(n).toLocaleString('en-US'); }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function isStatic(){ return reduce || window.innerWidth <= 760; }

  /* ---------- 고정 없는 모드: 숫자만 한 번 카운팅 ---------- */
  var counted = false;
  function countOnce(){
    if(counted) return; counted = true;
    if(reduce){ nums.forEach(function(x){ x.el.textContent = fmt(x.n); }); return; }
    var t0 = 0;
    function step(now){
      if(!t0) t0 = now;
      var k = ease((now - t0) / 1400);
      nums.forEach(function(x){ x.el.textContent = fmt(x.n * k); });
      if(k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- 연결선 ---------- */
  var paths1 = [], paths2 = [];
  function rel(el){
    var f = flow.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { l: r.left - f.left, r: r.right - f.left, t: r.top - f.top, b: r.bottom - f.top, cy: r.top - f.top + r.height / 2 };
  }
  function curve(x1, y1, x2, y2){
    var mx = (x1 + x2) / 2;
    return 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'C' + mx.toFixed(1) + ' ' + y1.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + y2.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
  }
  function mkPath(d){
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d); svg.appendChild(p);
    var len = p.getTotalLength();
    p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    return { el: p, len: len };
  }
  function buildLines(){
    while(svg.firstChild) svg.removeChild(svg.firstChild);
    paths1 = []; paths2 = [];
    // 원래 위치에서 재기 위해 잠시 변형 제거
    var moved = srcLis.concat(midLis, outs);
    var saved = moved.map(function(el){ var t = el.style.transform; el.style.transform = 'none'; return t; });
    var m = rel(midUl);
    srcLis.forEach(function(li, i){
      var a = rel(li);
      var ty = m.t + (m.b - m.t) * (i + .5) / srcLis.length;   // 파생지표 목록 왼쪽에 고르게 나눠 꽂힘
      paths1.push(mkPath(curve(a.r + 6, a.cy, m.l - 6, ty)));
    });
    outs.forEach(function(o){
      var b = rel(o);
      midLis.forEach(function(li, i){
        if(i % 2) return;                                    // 선이 너무 많지 않게 하나 건너
        var a = rel(li);
        paths2.push(mkPath(curve(a.r + 6, a.cy, b.l - 6, b.cy)));
      });
    });
    moved.forEach(function(el, i){ el.style.transform = saved[i]; });
  }
  function drawLines(list, k){
    list.forEach(function(p){ p.el.style.strokeDashoffset = (p.len * (1 - k)).toFixed(1); });
  }

  /* ---------- 그리기 ---------- */
  var shown = -1;
  function setStep(i){
    if(i === shown) return; shown = i;
    stepEl.innerHTML = '<b>' + STEPS[i][0] + '</b> ' + STEPS[i][1];
    titles.forEach(function(t, j){ t.classList.toggle('on', j === i); t.setAttribute('aria-hidden', String(j !== i)); });
  }
  function reveal(el, k, dy){
    el.style.opacity = k.toFixed(3);
    el.style.transform = 'translateY(' + ((1 - k) * (dy || 12)).toFixed(1) + 'px)';
  }
  function render(p){
    setStep(p < .3 ? 0 : p < .54 ? 1 : 2);
    reveal(heads[0], ease(seg(p, .0, .06)), 0);
    srcItems.forEach(function(el, i){ reveal(el, ease(seg(p, .03 + i * .022, .09 + i * .022))); });
    drawLines(paths1, ease(seg(p, .22, .36)));
    reveal(heads[1], ease(seg(p, .3, .36)), 0);
    midLis.forEach(function(el, i){ reveal(el, ease(seg(p, .33 + i * .03, .39 + i * .03))); });
    drawLines(paths2, ease(seg(p, .48, .6)));
    reveal(heads[2], ease(seg(p, .54, .6)), 0);
    outs.forEach(function(el, i){ reveal(el, ease(seg(p, .56 + i * .03, .62 + i * .03))); });
    var c = ease(seg(p, .58, .76));
    nums.forEach(function(x){ x.el.textContent = fmt(x.n * c); });
  }

  /* ---------- 스크롤 ---------- */
  var ticking = false, built = false, mode = '';
  function progress(){
    var top = header ? header.offsetHeight : 0;
    var r = root.getBoundingClientRect();
    var total = root.offsetHeight - stage.offsetHeight;
    return total > 0 ? clamp01((top - r.top) / total) : 1;
  }
  // 도입: "VCroute ◆" → 글자가 빠지고 아이콘이 가운데로 와서 커지며 파란 빛으로 녹음 → 데이터 흐름 등장
  var INTRO = .24;                                         // 전체 스크롤 중 도입이 차지하는 비율
  var introEl = root.querySelector('.vcd-intro');
  var word = root.querySelector('.vcd-word');
  var mark = root.querySelector('.vcd-mark');
  var glow = root.querySelector('.vcd-glow');
  var body = root.querySelector('.vcd-body');
  var mdx = 0, mdy = 0;
  function measureMark(){
    if(!mark) return;
    mark.style.transform = '';
    var st = stage.getBoundingClientRect(), m = mark.getBoundingClientRect();
    mdx = (st.left + st.width / 2) - (m.left + m.width / 2);
    mdy = (st.top + st.height / 2) - (m.top + m.height / 2);
  }
  function eio(x){ x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function intro(q){
    if(!introEl) return;
    var tOut = seg(q, .12, .38);
    word.style.opacity = (1 - tOut).toFixed(3);
    word.style.transform = 'translateX(' + (-24 * tOut).toFixed(1) + 'px)';
    var mv = eio(seg(q, .2, .5));
    var grow = 1 + 1.6 * eio(seg(q, .24, .52)) + 16 * Math.pow(seg(q, .52, .92), 1.6);
    mark.style.transform = 'translate(' + (mdx * mv).toFixed(1) + 'px,' + (mdy * mv).toFixed(1) + 'px) scale(' + grow.toFixed(3) + ')';
    mark.style.opacity = (1 - seg(q, .66, .9)).toFixed(3);
    introEl.style.visibility = q >= .98 ? 'hidden' : '';
    if(glow){
      glow.style.setProperty('--o', (seg(q, .5, .78) * (1 - .35 * seg(q, .9, 1))).toFixed(3));   // 데이터 흐름 뒤에도 빛이 은은히 남게
      glow.style.setProperty('--k', (.5 + 1.2 * eio(seg(q, .5, .95))).toFixed(3));
    }
    body.style.opacity = seg(q, .86, 1).toFixed(3);
  }
  function update(){
    ticking = false;
    if(!root.offsetHeight) return;                         // 탭·페이지가 숨겨져 있음
    if(mode !== 'pin') return;
    if(!built){ measureMark(); buildLines(); built = true; }
    var p = progress();
    intro(seg(p, 0, INTRO));
    render(seg(p, INTRO, 1));
  }
  function request(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }

  var io = null;
  function setMode(){
    var next = isStatic() ? 'static' : 'pin';
    if(next === mode) return;
    mode = next;
    root.classList.toggle('static', mode === 'static');
    root.classList.toggle('js', mode === 'pin');
    if(mode === 'static'){
      // 숨김용 인라인 스타일 정리하고 완성 화면
      root.querySelectorAll('[style]').forEach(function(el){ if(el !== svg) el.removeAttribute('style'); });
      titles.forEach(function(t, j){ t.classList.toggle('on', j === titles.length - 1); });
      stepEl.innerHTML = '<b>' + STEPS[2][0] + '</b> ' + STEPS[2][1];
      nums.forEach(function(x){ x.el.textContent = counted ? fmt(x.n) : '0'; });
      if(reduce){ counted = false; countOnce(); return; }
      if('IntersectionObserver' in window){
        if(!io) io = new IntersectionObserver(function(e){ if(e[0].isIntersecting){ countOnce(); } }, { threshold: .3 });
        io.observe(root.querySelector('.vcd-out'));
      } else countOnce();
    } else {
      built = false; request();
    }
  }

  window.addEventListener('scroll', request, { passive: true });
  function relayout(){ setMode(); built = false; request(); }
  if('ResizeObserver' in window) new ResizeObserver(relayout).observe(stage);
  else window.addEventListener('resize', relayout);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  setMode();
})();

/* ===== VCroute 2~6섹션: 떠오르기 · 3번 진단 순서 재생 · 3·4번 화면 바꾸기 ===== */
(function(){
  'use strict';
  var panel = document.querySelector('.tab-panel[data-panel="vcroute"]');
  if(!panel) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 떠오르기 + 3번 재생 (화면에 들어오면 한 번)
  var items = panel.querySelectorAll('.vx-in, .vx-up');
  if('IntersectionObserver' in window && !reduce){
    panel.classList.add('vx-js');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(!e.isIntersecting) return;
        e.target.classList.add(e.target.classList.contains('vx-up') ? 'play' : 'vis');
        if(e.target.classList.contains('vx-up')) e.target.classList.add('vis');
        io.unobserve(e.target);
      });
    }, { threshold: .25 });
    Array.prototype.forEach.call(items, function(el){ io.observe(el); });
  }

  // 3번(분석 화면)·4번(펀드 요약 / 펀드 / 투자자): 오른쪽 메뉴로 화면 바꾸기
  // 보이는 동안 4.5초마다 넘어가다, 직접 누르면 그 블록은 멈춤
  Array.prototype.forEach.call(panel.querySelectorAll('.vx-show'), function(show){
    var tabs = Array.prototype.slice.call(show.querySelectorAll('.vx-tabs button'));
    var panes = Array.prototype.slice.call(show.querySelectorAll('.vx-pane'));
    var caps = Array.prototype.slice.call(show.querySelectorAll('.vx-cap'));   // 메뉴마다 바뀌는 설명 (있을 때만)
    if(!tabs.length) return;
    var cur = 0, timer = 0, manual = false, seen = false;
    function select(i){
      cur = i;
      tabs.forEach(function(t, j){ t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
      panes.forEach(function(p, j){ p.classList.toggle('on', j === i); p.setAttribute('aria-hidden', String(j !== i)); });
      caps.forEach(function(c, j){ c.classList.toggle('on', j === i); });
    }
    function auto(){
      clearTimeout(timer);
      if(manual || reduce || !seen) return;
      // 화면마다 머무는 시간: 기본 4.5초, data-dwell이 있으면 그 값 (받는 메일은 스크롤이 끝날 때까지)
      var dwell = parseInt(panes[cur] && panes[cur].getAttribute('data-dwell'), 10) || 4500;
      timer = setTimeout(function(){ select((cur + 1) % tabs.length); auto(); }, dwell);
    }
    tabs.forEach(function(t, i){
      t.addEventListener('click', function(){ manual = true; clearTimeout(timer); select(i); });
      t.addEventListener('keydown', function(e){
        var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if(!d) return;
        e.preventDefault(); manual = true; clearTimeout(timer);
        var n = (cur + d + tabs.length) % tabs.length; select(n); tabs[n].focus();
      });
    });
    select(0);
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(e){ seen = e[0].isIntersecting; auto(); }, { threshold: .3 }).observe(show);
    }
  });
})();

/* ===== 앱 프레임이 뒤로 누워 있다가 스크롤하며 똑바로 서는 효과 =====
   transform만 바꾸므로 스크롤이 버벅이지 않는다.
   Service 페이지는 처음엔 hidden이라 위치를 못 재므로, 화면에 들어올 때(IntersectionObserver)와
   주소가 바뀔 때(hashchange)도 다시 계산한다. 움직임 줄이기면 CSS에서 transform:none */
(function(){
  var els = Array.prototype.slice.call(document.querySelectorAll('.vx-tilt'));
  if(!els.length) return;
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var ticking = false;
  function update(){
    ticking = false;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var max = window.innerWidth <= 560 ? 9 : 20;   // 좁은 화면은 약하게 (글자가 찌그러진다)
    for(var i = 0; i < els.length; i++){
      var r = els[i].getBoundingClientRect();
      if(!r.height){ continue; }                   // 아직 숨겨져 있으면 건드리지 않는다
      var start = vh * 0.92, end = vh * 0.42;      // 아래에서 올라와 화면 가운데쯤에서 다 펴진다
      var p = (start - r.top) / (start - end);
      p = p < 0 ? 0 : (p > 1 ? 1 : p);
      els[i].style.setProperty('--tilt', ((1 - p) * max).toFixed(2) + 'deg');
    }
  }
  function onScroll(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('hashchange', function(){ setTimeout(onScroll, 60); });
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(onScroll, { threshold: [0, .15, .4, .7, 1] });
    for(var j = 0; j < els.length; j++){ io.observe(els[j]); }
  }
  update();
})();

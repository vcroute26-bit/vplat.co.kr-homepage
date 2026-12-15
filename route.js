/* ===== Service · 루트 AI 탭 =====
   - 첫 화면: 스크롤에 맞춰 "VCroute 루트 AI" 로고 → 심볼 → 색 번짐 → 투자담당자 문구
   - 큰 화면: 오른쪽 메뉴를 누르면 대화 화면이 바뀜 (보이는 동안 4.5초마다 자동으로 넘어가다, 직접 누르면 멈춤)
   - 각 블록은 화면에 들어오면 아래에서 떠오름 */
(function(){
  'use strict';

  var root = document.querySelector('.rt');
  if(!root) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* ---------- 떠오르기 ---------- */
  var items = root.querySelectorAll('.rt-in');
  if('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('vis'); io.unobserve(e.target); } });
    }, { threshold: .2 });
    Array.prototype.forEach.call(items, function(el){ io.observe(el); });
  } else {
    Array.prototype.forEach.call(items, function(el){ el.classList.add('vis'); });
  }

  /* ---------- 대화 화면 바꾸기 ---------- */
  var tabs = Array.prototype.slice.call(root.querySelectorAll('.rt-tabs button'));
  var shots = Array.prototype.slice.call(root.querySelectorAll('.rt-stage img'));
  var cur = 0, timer = 0, manual = false, showVisible = false;
  function select(i){
    cur = i;
    tabs.forEach(function(t, j){ t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
    shots.forEach(function(s, j){ s.classList.toggle('on', j === i); });
  }
  function auto(){
    clearInterval(timer);
    if(manual || reduce || !showVisible) return;
    timer = setInterval(function(){ select((cur + 1) % tabs.length); }, 4500);
  }
  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ manual = true; clearInterval(timer); select(i); });
    t.addEventListener('keydown', function(e){
      var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if(!d) return;
      e.preventDefault(); manual = true; clearInterval(timer);
      var n = (cur + d + tabs.length) % tabs.length; select(n); tabs[n].focus();
    });
  });
  select(0);
  var show = root.querySelector('.rt-show');
  if(show && 'IntersectionObserver' in window){
    new IntersectionObserver(function(entries){ showVisible = entries[0].isIntersecting; auto(); }, { threshold: .3 }).observe(show);
  }

  /* ---------- 첫 화면 (카카오뱅크 AI 첫 화면 방식) ----------
     섹션(300vh) 안에서 화면이 고정되고 스크롤 진행률 p로 장면을 그림
     0.00~0.22  "VCroute 루트 AI ✦" 글자 로고 → 글자가 사라짐
     0.12~0.35  심볼이 가운데로 오며 커짐
     0.35~0.62  심볼이 화면 가득 커지며 옅어지고, 뒤에서 색 번짐이 퍼짐
     0.55~0.68  "VCroute 루트 AI는 우리 회사의 투자담당자입니다" 등장 → 끝까지 유지 */
  var hero = root.querySelector('.rt-hero');
  var stage = root.querySelector('.rt-hero-stage');
  var glow = root.querySelector('.rt-glow');
  var wordT = root.querySelector('.rt-word-t');
  var mark = root.querySelector('.rt-mark');
  var msg = root.querySelector('.rt-msg');
  var down = root.querySelector('.rt-down');
  if(!hero || !stage || !mark || !msg) return;
  if(reduce){ root.classList.add('static'); return; }

  function clamp01(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b){ return clamp01((p - a) / (b - a)); }
  function ease(x){ return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  var dx = 0, dy = 0, header = document.querySelector('header');
  function measure(){
    mark.style.transform = '';
    var s = stage.getBoundingClientRect(), m = mark.getBoundingClientRect();
    dx = (s.left + s.width / 2) - (m.left + m.width / 2);
    dy = (s.top + s.height / 2) - (m.top + m.height / 2);
  }
  function render(){
    ticking = false;
    if(!hero.offsetHeight) return;                         // 탭이 숨겨져 있음
    var top = header ? header.offsetHeight : 0;
    var r = hero.getBoundingClientRect();
    var total = hero.offsetHeight - stage.offsetHeight;
    var p = total > 0 ? clamp01((top - r.top) / total) : 0;

    var tOut = seg(p, .08, .22);
    wordT.style.opacity = 1 - tOut;
    wordT.style.transform = 'translateX(' + (-24 * tOut) + 'px)';

    var move = ease(seg(p, .12, .32));
    var grow = 1 + 1.6 * ease(seg(p, .14, .35)) + 14 * Math.pow(seg(p, .35, .62), 1.6);
    mark.style.transform = 'translate(' + (dx * move).toFixed(1) + 'px,' + (dy * move).toFixed(1) + 'px) scale(' + grow.toFixed(3) + ')';
    mark.style.opacity = 1 - seg(p, .42, .6);

    if(glow){
      // 고정이 풀리기 전에 거의 옅어져 빛의 아래 경계선이 안 보이게
      glow.style.setProperty('--o', (seg(p, .32, .5) * (1 - .85 * seg(p, .78, 1))).toFixed(3));
      glow.style.setProperty('--k', (.5 + 1.1 * ease(seg(p, .32, .66))).toFixed(3));
    }
    var mIn = ease(seg(p, .55, .68));
    msg.style.opacity = mIn;
    msg.style.transform = 'translateY(calc(-50% + ' + (18 * (1 - mIn)).toFixed(1) + 'px))';
    if(down) down.style.opacity = 1 - seg(p, 0, .06);
  }
  var ticking = false;
  function request(){ if(!ticking){ ticking = true; requestAnimationFrame(render); } }
  window.addEventListener('scroll', request, { passive: true });
  function relayout(){ if(hero.offsetHeight){ measure(); request(); } }
  if('ResizeObserver' in window) new ResizeObserver(relayout).observe(stage);
  else window.addEventListener('resize', relayout);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  relayout();
})();

/* ===== 루트 AI 정보 카드: 화면에 들어오면 한 번만 재생 =====
   질문 → 타이핑 → 답변 → 변경 카드 → [적용] 강조 → 값 갱신
   JS가 돌 때만 .rt-js를 붙인다(안 돌면 '적용 전' 상태가 그대로 보인다) */
(function(){
  var app = document.querySelector('.rt-app');
  if(!app) return;
  app.classList.add('rt-js');
  if(!('IntersectionObserver' in window)){ app.classList.add('play'); return; }
  var io = new IntersectionObserver(function(entries){
    if(entries[0].isIntersecting){ app.classList.add('play'); io.disconnect(); }
  }, { threshold: .35 });
  io.observe(app);
})();

/* ===== 홈 장면 넘기기 =====
   데스크톱에서 마우스 휠·키보드 한 번에 한 장면씩 부드럽게 넘어감 (토스 홈 방식)
   장면: ① VC 로고  ② 데모데이와 인맥  ③ 콜드메일  ④ VCroute 앱  ⑤ 3각 매칭 + 숫자  ⑥ 펀드 찾기 시작
   ②~④는 검정 프롤로그(pro.js) 안의 스크롤 위치라서, 장면 사이를 이동하는 동안 프롤로그 연출이 이어서 재생됨
   ⑥ 아래(푸터)는 평소처럼 자유롭게 스크롤
   휴대폰·터치, 움직임 줄이기 설정에서는 쓰지 않고 평소 스크롤 그대로 */
(function(){
  'use strict';

  var home = document.getElementById('home');
  var intro = document.getElementById('intro');
  var pro = document.getElementById('pro');
  var s3 = document.getElementById('home-s3');
  var s4 = document.getElementById('home-s4');
  var nav = home && home.querySelector('.deck-nav');
  if(!home || !intro || !pro || !s3 || !s4 || !nav) return;
  var stage = pro.querySelector('.pro-stage');
  var header = document.querySelector('header');
  var dots = Array.prototype.slice.call(nav.querySelectorAll('button'));

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PRO_STEPS = [0, .32, .73];               // 프롤로그 안에서 멈출 지점 (pro.js 시간표 기준)
  var DARK = [1, 2, 3];                        // 검정 배경 장면 (왼쪽 표시를 밝게)

  function hh(){ return header ? header.offsetHeight : 0; }
  function absTop(el){ return el.getBoundingClientRect().top + window.pageYOffset; }
  function stepYs(){
    var proTop = absTop(pro) - hh();
    var proLen = pro.offsetHeight - stage.offsetHeight;
    var ys = [0];
    PRO_STEPS.forEach(function(p){ ys.push(Math.round(proTop + p * proLen)); });
    ys.push(Math.round(absTop(s3) - hh()));
    ys.push(Math.round(absTop(s4) - hh()));
    return ys;
  }
  function enabled(){
    return !reduce && !home.hidden && window.innerWidth > 760;
  }

  /* ---------- 부드럽게 이동 ---------- */
  var anim = 0, busyUntil = 0;
  function ease(x){ return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function scrollToY(y, done){
    var from = window.pageYOffset, dist = y - from;
    if(Math.abs(dist) < 2){ if(done) done(); return; }
    // 거리에 비례해 시간을 늘려 장면마다 체감 속도를 같게 (긴 4→5 이동이 혼자 두 배로 빨라 끊겨 보이던 문제)
    var dur = Math.min(1000, Math.max(460, Math.abs(dist) * .6)), t0 = 0;
    cancelAnimationFrame(anim);
    busyUntil = Infinity;
    function step(now){
      if(!t0) t0 = now;
      var k = Math.min(1, (now - t0) / dur);
      window.scrollTo({ top: from + dist * ease(k), behavior: 'instant' });   // CSS smooth 스크롤과 겹치지 않게
      if(k < 1) anim = requestAnimationFrame(step);
      else { anim = 0; busyUntil = Date.now() + 350; if(done) done(); }
    }
    anim = requestAnimationFrame(step);
  }
  function goStep(i){
    var ys = stepYs();
    i = Math.max(0, Math.min(ys.length - 1, i));
    setCurrent(i);
    scrollToY(ys[i], i === 4 && typeof window.replayStats === 'function' ? window.replayStats : null);  // ⑤에 도착하면 숫자 카운트
  }

  // 현재 위치 기준 다음/이전 장면 번호
  function nextIndex(ys, y){ for(var i = 0; i < ys.length; i++) if(ys[i] > y + 4) return i; return -1; }
  function prevIndex(ys, y){ for(var i = ys.length - 1; i >= 0; i--) if(ys[i] < y - 4) return i; return -1; }

  /* ---------- 휠 ---------- */
  var lastWheel = 0;
  window.addEventListener('wheel', function(e){
    if(!enabled() || e.ctrlKey) return;
    var now = Date.now(), gap = now - lastWheel;
    lastWheel = now;
    var dy = e.deltaY;
    if(Math.abs(dy) < 2) return;
    var ys = stepYs(), last = ys[ys.length - 1], y = window.pageYOffset;

    if(dy > 0){
      if(y >= last - 4) return;                              // 마지막 장면 아래는 평소 스크롤
    } else {
      if(y > last + 4){                                      // 아래에서 올라오다 마지막 장면에 닿으면 멈춤
        if(y + dy < last){ e.preventDefault(); if(!anim) goStep(ys.length - 1); }
        return;
      }
      if(y <= 4) return;
    }
    e.preventDefault();
    // 이동 중이거나, 직전 휠(트랙패드 관성)이 이어지는 중이면 무시
    if(anim || now < busyUntil || gap < 160 && now < busyUntil + 500) return;
    var i = dy > 0 ? nextIndex(ys, y) : prevIndex(ys, y);
    if(i >= 0) goStep(i);
  }, { passive: false });

  /* ---------- 키보드 ---------- */
  window.addEventListener('keydown', function(e){
    if(!enabled() || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if(/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
    var down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
    var up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
    if(!down && !up) return;
    if(e.key === ' ' && /BUTTON|A/.test(tag)) return;      // 버튼·링크 위 스페이스는 원래 동작
    var ys = stepYs(), last = ys[ys.length - 1], y = window.pageYOffset;
    if(down && y >= last - 4) return;
    if(up && (y > last + 4 || y <= 4)) return;
    e.preventDefault();
    if(anim) return;
    var i = down ? nextIndex(ys, y) : prevIndex(ys, y);
    if(i >= 0) goStep(i);
  });

  /* ---------- 왼쪽 장면 표시 ---------- */
  var current = -1;
  function setCurrent(i){
    if(i === current) return;
    current = i;
    dots.forEach(function(d, j){ d.setAttribute('aria-current', String(j === i)); });
    nav.classList.toggle('dark', DARK.indexOf(i) !== -1);
  }
  function syncNav(){
    if(!enabled()){ nav.hidden = true; return; }
    nav.hidden = false;
    var ys = stepYs(), y = window.pageYOffset, last = ys[ys.length - 1];
    nav.classList.toggle('off', y > last + stage.offsetHeight * .5);
    if(anim) return;                                         // 이동 중에는 도착할 장면을 표시
    var best = 0;
    ys.forEach(function(v, j){ if(Math.abs(v - y) < Math.abs(ys[best] - y)) best = j; });
    setCurrent(best);
  }
  dots.forEach(function(d, i){ d.addEventListener('click', function(){ goStep(i); }); });

  var ticking = false;
  function request(){ if(!ticking){ ticking = true; requestAnimationFrame(function(){ ticking = false; syncNav(); }); } }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  window.addEventListener('hashchange', function(){ cancelAnimationFrame(anim); anim = 0; setTimeout(request, 0); });
  request();
})();

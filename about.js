/* ===== About·Contact: 떠오르기 · 연혁 연도 넘기기 ===== */
(function(){
  'use strict';
  var root = document.querySelector('.ab');
  if(!root) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 화면에 들어오면 떠오름 (About·Contact 모두 .ab 사용)
  if('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('vis'); io.unobserve(e.target); } });
    }, { threshold: .2 });
    Array.prototype.forEach.call(document.querySelectorAll('.ab'), function(ab){
      ab.classList.add('js');
      Array.prototype.forEach.call(ab.querySelectorAll('.ab-in'), function(el){ io.observe(el); });
    });
  }

  // 연혁: 연도 탭 + 화살표 (← 최근 연도 / → 이전 연도)
  var tabs = Array.prototype.slice.call(root.querySelectorAll('.ab-years button'));
  var years = Array.prototype.slice.call(root.querySelectorAll('.ab-year'));
  var prev = root.querySelector('.ab-prev'), next = root.querySelector('.ab-next');
  if(!tabs.length) return;
  var cur = 0;
  function select(i){
    cur = Math.max(0, Math.min(tabs.length - 1, i));
    tabs.forEach(function(t, j){ t.setAttribute('aria-selected', String(j === cur)); t.tabIndex = j === cur ? 0 : -1; });
    years.forEach(function(y, j){ y.classList.toggle('on', j === cur); });
    if(prev) prev.disabled = cur === 0;
    if(next) next.disabled = cur === tabs.length - 1;
  }
  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ select(i); });
    t.addEventListener('keydown', function(e){
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if(!d) return;
      e.preventDefault(); select(cur + d); tabs[cur].focus();
    });
  });
  if(prev) prev.addEventListener('click', function(){ select(cur - 1); });
  if(next) next.addEventListener('click', function(){ select(cur + 1); });
  select(0);
})();

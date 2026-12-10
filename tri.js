/* ===== 홈 섹션 2: 3각 매칭 원형 모션 =====
   펀드(위) → 투자자(오른쪽 아래) → 스타트업(왼쪽 아래) → 펀드, 시계 방향 반복
   한 구간 2.1초 = 이동 1.15초 + 멈춤. 도착한 원이 파랗게 켜지고 가운데 글이 바뀜
   화면에 보일 때만 움직이고, 일시정지 버튼으로 멈출 수 있음 */
(function(){
  'use strict';

  var root = document.getElementById('tri');
  if(!root) return;
  var svg = root.querySelector('.tri-svg');
  var arc = root.querySelector('.tri-arc');
  var head = root.querySelector('.tri-head');
  var nodes = Array.prototype.slice.call(root.querySelectorAll('.tri-node'));
  var center = root.querySelector('.tri-center');
  var kEl = root.querySelector('.tri-k');
  var sEl = root.querySelector('.tri-s');
  var btn = root.querySelector('.tri-pause');
  if(!svg || !arc || !head || nodes.length !== 3) return;

  var CX = 160, CY = 160, R = 118, NODE_R = 34, HEAD_L = 12;
  var ANG = [-90, 30, 150].map(function(d){ return d * Math.PI / 180; }); // 펀드, 투자자, 스타트업
  var GAP = (NODE_R + 9) / R;                  // 원 가장자리에서 띄우는 각도
  var SEGS = [
    { k: '타이밍',   s: '투자 여력이 남았는지' },      // 펀드 → 투자자
    { k: '투자 이력', s: '어떤 회사에 투자했는지' },   // 투자자 → 스타트업
    { k: '핏',       s: '우리 회사와 맞는지' }         // 스타트업 → 펀드
  ];
  var MOVE = 1.15, STEP = 2.1;

  function easeInOut(x){ return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function pt(a){ return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; }
  function f(n){ return Math.round(n * 100) / 100; }

  // 구간 i의 화살표를 진행률 e(0~1)만큼 그림
  function setArrow(pathEl, headEl, i, e){
    var a0 = ANG[i] + GAP, a1 = ANG[i] + 2 * Math.PI / 3 - GAP;
    var tip = a0 + (a1 - a0) * e;
    if(e <= 0.01){ pathEl.setAttribute('d', ''); headEl.style.opacity = 0; return; }
    var end = Math.max(a0, tip - HEAD_L / R * .6);
    var p0 = pt(a0), p1 = pt(end), pt1 = pt(tip);
    pathEl.setAttribute('d', 'M' + f(p0[0]) + ' ' + f(p0[1]) + 'A' + R + ' ' + R + ' 0 0 1 ' + f(p1[0]) + ' ' + f(p1[1]));
    headEl.setAttribute('transform', 'translate(' + f(pt1[0]) + ' ' + f(pt1[1]) + ') rotate(' + f(tip * 180 / Math.PI + 90) + ')');
    headEl.style.opacity = 1;
  }

  function light(idx){
    nodes.forEach(function(n, j){ n.classList.toggle('on', j === idx); });
  }

  var shownSeg = 0, swapTimer = 0;
  function setCaption(seg, instant){
    if(seg === shownSeg && !instant) return;
    shownSeg = seg;
    clearTimeout(swapTimer);
    if(instant){ kEl.textContent = SEGS[seg].k; sEl.textContent = SEGS[seg].s; return; }
    center.classList.add('swap');
    swapTimer = setTimeout(function(){
      kEl.textContent = SEGS[seg].k; sEl.textContent = SEGS[seg].s;
      center.classList.remove('swap');
    }, 200);
  }

  /* ---------- 움직임 줄이기: 완성된 화면만 ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce){
    root.classList.add('is-static');
    for(var i = 0; i < 3; i++){
      var p = i === 0 ? arc : arc.cloneNode(false);
      var h = i === 0 ? head : head.cloneNode(false);
      if(i){ svg.insertBefore(p, nodes[0]); svg.insertBefore(h, nodes[0]); }
      setArrow(p, h, i, 1);
    }
    nodes.forEach(function(n){ n.classList.add('on'); });
    kEl.textContent = '3각 매칭';
    sEl.textContent = '타이밍 · 투자 이력 · 핏';
    return;
  }

  /* ---------- 반복 재생 ---------- */
  var elapsed = 0, last = 0, raf = 0, visible = false, paused = false;

  function render(){
    var seg = Math.floor(elapsed / STEP) % 3;
    var local = elapsed % STEP;
    var e = easeInOut(Math.min(local / MOVE, 1));
    setArrow(arc, head, seg, e);
    light(local >= MOVE ? (seg + 1) % 3 : seg);
    setCaption(seg);
  }
  function tick(now){
    if(last) elapsed += Math.min(now - last, 100) / 1000;  // 탭 전환 등으로 시간이 튀지 않게
    last = now;
    render();
    raf = requestAnimationFrame(tick);
  }
  function update(){
    var run = visible && !paused;
    if(run && !raf){ last = 0; raf = requestAnimationFrame(tick); }
    if(!run && raf){ cancelAnimationFrame(raf); raf = 0; }
  }

  setCaption(0, true);
  render();

  btn.addEventListener('click', function(){
    paused = !paused;
    btn.setAttribute('aria-pressed', String(paused));
    btn.setAttribute('aria-label', paused ? '움직임 재생' : '움직임 일시정지');
    update();
  });

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      visible = entries[0].isIntersecting;
      update();
    }, { threshold: .2 }).observe(root);
  } else {
    visible = true; update();
  }
})();

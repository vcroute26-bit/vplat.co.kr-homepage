/* ===== 홈 섹션 1: 로고 모션 =====
   홈 첫 화면 — 약 3.5초 동안 한 번만 재생 (페이지를 열면 바로 시작)
   0~1.8s   스타트업·펀드·투자자 선 다발이 로고 왼쪽 아래 한 점으로 모임
   1.3~2.4s 모인 선이 굵은 화살표가 되어 오른쪽 끝 근처까지 뻗음
   2.0~2.85s 화살표를 축으로 VC 로고가 양쪽으로 펼쳐짐 (로고 안 화살표 구간은 흰 길)
   2.5~3.3s "VCroute"와 오른쪽 문구가 나타남
   좌표는 로고 원본(2000x1026) 기준으로 계산하고 canvas 변환으로 화면에 맞춤 */
(function(){
  'use strict';

  var section = document.getElementById('intro');
  if(!section) return;
  var canvas = section.querySelector('.intro-canvas');
  var word = section.querySelector('.intro-word');
  var copy = section.querySelector('.intro-copy');
  var ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if(!ctx || typeof Path2D === 'undefined') return; // 지원 안 되면 글자만 정적으로 보임

  /* ---------- 로고·화살표 원본 값 ---------- */
  var LOGO = new Path2D('M0 0H417L678 565L913 0H1600C1845 0 1982 120 2000 356L1625 448C1592 456 1568 457 1530 457C1422 457 1365 510 1365 579C1365 650 1420 700 1509 700C1570 700 1604 678 1626 639L2000 730C1940 925 1790 1026 1533 1026C1288 1026 1124 930 1035 739L913 1026H409Z');
  var LW = 2000, LH = 1026;
  var SX = 452, SY = 1002;                    // 화살표 시작점 (로고 왼쪽 아래)
  var dl = Math.hypot(0.834, -0.552);
  var DX = 0.834 / dl, DY = -0.552 / dl;      // 화살표 방향
  var NX = -DY, NY = DX;                      // 방향에 수직
  var SHAFT = 109, HEAD_L = 269, HEAD_W = 330;
  var STRAIGHT = 1700;                        // 로고 안 직선 구간 길이
  var BEND_R = 700;                           // 로고 밖에서 한 번 휘는 반지름
  var END_ANGLE = -2 * Math.PI / 180;         // 휘고 난 뒤 각도 (거의 수평)

  var T = {
    lines0: 0, linesFade: 1.75,               // 선 다발
    arrow0: 1.3, arrow1: 2.4,                 // 화살표 뻗기
    unfold0: 2.0, unfold1: 2.85,              // 로고 펼침
    text0: 2.5,                               // 글자 등장 (CSS 0.8s 전환 → 3.3s)
    end: 3.5
  };

  var css = getComputedStyle(document.documentElement);
  function cssVar(name, fallback){ var v = css.getPropertyValue(name).trim(); return v || fallback; }
  var BRAND = cssVar('--brand', '#2563eb');
  var TAG_LINE = '#bfdbfe';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 유틸 ---------- */
  function clamp01(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOut(x){ x = clamp01(x); return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x){ x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  /* ---------- 레이아웃 ---------- */
  var L = {}, geo = null, bundles = [], dpr = 1;

  // 화살표 중심선: 직선(로고 안) → 원호 한 번 → 수평에 가까운 직선
  function buildCenterline(tipX){
    var pts = [], STEP = 8, i;
    for(var a = 0; a < STRAIGHT; a += STEP) pts.push([SX + DX * a, SY + DY * a]);
    var p1 = [SX + DX * STRAIGHT, SY + DY * STRAIGHT];
    var th0 = Math.atan2(DY, DX), th1 = END_ANGLE;
    var cx = p1[0] - BEND_R * Math.sin(th0), cy = p1[1] + BEND_R * Math.cos(th0);
    var n = Math.max(8, Math.ceil(BEND_R * Math.abs(th1 - th0) / STEP));
    for(i = 0; i <= n; i++){
      var th = th0 + (th1 - th0) * i / n;
      pts.push([cx + BEND_R * Math.sin(th), cy - BEND_R * Math.cos(th)]);
    }
    var p2 = pts[pts.length - 1], c1 = Math.cos(th1), s1 = Math.sin(th1);
    var len = Math.max(60, (tipX - p2[0]) / c1 - HEAD_L);
    var m = Math.ceil(len / STEP);
    for(i = 1; i <= m; i++) pts.push([p2[0] + c1 * len * i / m, p2[1] + s1 * len * i / m]);
    var cum = [0];
    for(i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var end = pts[pts.length - 1];
    return { pts: pts, cum: cum, total: cum[cum.length - 1], dir: [c1, s1], end: end,
             headBottom: end[1] + (HEAD_W / 2) * c1 };
  }

  function makeBundle(label, sx, sy, tx, ty, bow, t0){
    var len = Math.hypot(tx - sx, ty - sy), ux = (tx - sx) / len, uy = (ty - sy) / len;
    var vx = -uy, vy = ux, lines = [], N = 5;
    for(var i = 0; i < N; i++){
      var k = i - (N - 1) / 2;
      lines.push({
        x0: sx + vx * k * 6, y0: sy + vy * k * 6,
        cx: (sx + tx) / 2 + vx * (bow * len + k * 9), cy: (sy + ty) / 2 + vy * (bow * len + k * 9),
        x1: tx + vx * k * .5, y1: ty + vy * k * .5,
        delay: i * .05, alpha: .35 + .5 * (1 - Math.abs(k) / 2)
      });
    }
    return { label: label, x: sx, y: sy, t0: t0, lines: lines };
  }

  function layout(){
    var W = section.clientWidth;
    if(!W) return false;                       // 홈이 숨겨져 있으면 다음에 보일 때 계산
    var mobile = W <= 760;
    var cl = Math.max(24, (W - 1160) / 2 + 24), cr = W - cl, cw = cr - cl;
    var H, Lw, s, Lh, oy;

    if(mobile){
      Lw = Math.min(cw * .6, 300); s = Lw / LW; Lh = LH * s;
      oy = Math.max(58, 306 * s + 36);
      H = Math.round(oy + Lh + 86);
      canvas.style.height = H + 'px';
    } else {
      canvas.style.height = '';
      H = section.clientHeight;
      Lw = Math.min(cw * .42, (H * .42) * LW / LH); s = Lw / LW; Lh = LH * s;
      oy = Math.max(306 * s + 40, (H - Lh) / 2 - H * .03);
    }
    var ox = cl;
    L = { W: W, H: H, s: s, ox: ox, oy: oy, Lw: Lw, Lh: Lh, cl: cl, cr: cr, mobile: mobile };
    geo = buildCenterline((cr - ox) / s);
    L.Sx = ox + SX * s; L.Sy = oy + SY * s;

    // canvas 해상도
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    // 선 다발 출발점: 스타트업(왼쪽 위) · 펀드(아래) · 투자자(오른쪽)
    var topY = Math.max(24, (oy - 306 * s) * .5);
    bundles = [
      makeBundle('스타트업', ox + (mobile ? 34 : 40), topY, L.Sx, L.Sy, .16, 0),
      makeBundle('펀드', ox + Lw * .58, H - (mobile ? 22 : 30), L.Sx, L.Sy, -.14, .15),
      makeBundle('투자자', cr - (mobile ? 30 : 46), oy + Lh * .42, L.Sx, L.Sy, .1, .3)
    ];

    // 로고 아래 "VCroute"
    var wf = Math.max(18, Math.min(40, Lh * .14));
    word.style.fontSize = wf + 'px';
    word.style.left = ox + 'px';
    word.style.top = (oy + Lh + Math.max(10, Lh * .06)) + 'px';

    // 오른쪽 문구 (휴대폰에서는 CSS로 아래에 쌓임)
    if(mobile){
      copy.style.left = copy.style.top = copy.style.maxWidth = '';
    } else {
      var left = ox + Lw + Math.max(32, cw * .05);
      copy.style.left = left + 'px';
      copy.style.maxWidth = (cr - left) + 'px';
      var ch = copy.offsetHeight;
      var minTop = geo.headBottom * s + 18;         // 화살표 아래로
      copy.style.top = (oy + Math.max(minTop, (Lh - ch) / 2)) + 'px';
    }
    return true;
  }

  /* ---------- 그리기 ---------- */
  function setLogoTransform(p){
    // 로고 좌표 → 화면, 화살표 축(S, 방향 D)을 기준으로 수직 방향만 p배
    var s = L.s;
    var m11 = DX * DX + p * NX * NX, m12 = DX * DY + p * NX * NY, m22 = DY * DY + p * NY * NY;
    var a = s * m11, b = s * m12, c = s * m12, d = s * m22;
    var rx = L.ox - L.Sx, ry = L.oy - L.Sy;
    var e = L.Sx + m11 * rx + m12 * ry, f = L.Sy + m12 * rx + m22 * ry;
    ctx.setTransform(dpr * a, dpr * b, dpr * c, dpr * d, dpr * e, dpr * f);
  }

  function drawBundles(t){
    var fade = 1 - easeOut((t - T.linesFade) / .5);
    if(fade <= 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = BRAND;
    bundles.forEach(function(b){
      b.lines.forEach(function(l){
        var u = easeInOut((t - b.t0 - l.delay) / 1.25);
        if(u <= 0) return;
        ctx.globalAlpha = l.alpha * fade;
        ctx.beginPath(); ctx.moveTo(l.x0, l.y0);
        var steps = Math.max(2, Math.ceil(28 * u));
        for(var i = 1; i <= steps; i++){
          var q = u * i / steps, w = 1 - q;
          ctx.lineTo(w * w * l.x0 + 2 * w * q * l.cx + q * q * l.x1, w * w * l.y0 + 2 * w * q * l.cy + q * q * l.y1);
        }
        ctx.stroke();
      });
    });
    ctx.globalAlpha = 1;
  }

  function drawTags(t){
    var fade = 1 - easeOut((t - T.linesFade) / .5);
    if(fade <= 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var fs = L.mobile ? 12 : 13.5;
    ctx.font = '700 ' + fs + 'px Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    bundles.forEach(function(b){
      var a = easeOut((t - b.t0) / .3) * fade;
      if(a <= 0) return;
      var w = ctx.measureText(b.label).width + 22, h = fs + 13, r = h / 2;
      var x = Math.min(Math.max(b.x - w / 2, 6), L.W - w - 6), y = b.y - h / 2;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = TAG_LINE; ctx.stroke();
      ctx.fillStyle = BRAND; ctx.fillText(b.label, x + w / 2, y + h / 2 + .5);
    });
    ctx.globalAlpha = 1;
  }

  function drawArrow(len, k){
    var P = geo.pts, C = geo.cum, last = P.length - 1, i = 1, bx, by, tx, ty;
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    while(i <= last && C[i] <= len){ ctx.lineTo(P[i][0], P[i][1]); i++; }
    if(i <= last){
      var f = (len - C[i - 1]) / ((C[i] - C[i - 1]) || 1);
      tx = P[i][0] - P[i - 1][0]; ty = P[i][1] - P[i - 1][1];
      bx = P[i - 1][0] + tx * f; by = P[i - 1][1] + ty * f;
      var tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      ctx.lineTo(bx, by);
    } else {
      bx = P[last][0]; by = P[last][1]; tx = geo.dir[0]; ty = geo.dir[1];
    }
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ctx.lineWidth = SHAFT * k; ctx.strokeStyle = BRAND;
    if(len > 0) ctx.stroke();
    // 머리
    var hl = HEAD_L * k, hw = HEAD_W * k / 2, nx = -ty, ny = tx, back = 2;
    ctx.beginPath();
    ctx.moveTo(bx - tx * back + nx * hw, by - ty * back + ny * hw);
    ctx.lineTo(bx + tx * hl, by + ty * hl);
    ctx.lineTo(bx - tx * back - nx * hw, by - ty * back - ny * hw);
    ctx.closePath(); ctx.fillStyle = BRAND; ctx.fill();
  }

  var logoGrad = null;
  function drawLogo(p){
    if(!logoGrad){
      logoGrad = ctx.createLinearGradient(0, 0, LW, LH);
      logoGrad.addColorStop(0, '#3b82f6');
      logoGrad.addColorStop(1, '#1d4ed8');
    }
    // 펼쳐지는 로고
    setLogoTransform(Math.max(.001, p));
    ctx.fillStyle = logoGrad; ctx.fill(LOGO);
    // 로고를 지나는 화살표 구간 → 흰 길 (로고 밖은 파란 화살표 그대로)
    setLogoTransform(1);
    ctx.save();
    ctx.clip(LOGO);
    var hw = SHAFT / 2 + 1.2 / L.s, a0 = -90, a1 = STRAIGHT + 60;
    ctx.beginPath();
    ctx.moveTo(SX + DX * a0 + NX * hw, SY + DY * a0 + NY * hw);
    ctx.lineTo(SX + DX * a1 + NX * hw, SY + DY * a1 + NY * hw);
    ctx.lineTo(SX + DX * a1 - NX * hw, SY + DY * a1 - NY * hw);
    ctx.lineTo(SX + DX * a0 - NX * hw, SY + DY * a0 - NY * hw);
    ctx.closePath();
    ctx.globalAlpha = clamp01(p * 1.6); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function draw(t){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBundles(t);

    if(t >= T.arrow0){
      var g = easeInOut((t - T.arrow0) / (T.arrow1 - T.arrow0));
      var k = .22 + .78 * easeOut((t - T.arrow0) / .5);   // 가는 선 → 굵은 화살표
      setLogoTransform(1);
      drawArrow(g * geo.total, k);
    }
    if(t >= T.unfold0){
      drawLogo(easeOut((t - T.unfold0) / (T.unfold1 - T.unfold0)));
    }
    drawTags(t);
  }

  /* ---------- 재생 제어: 홈 첫 화면이라 보이면 바로 한 번 재생 ---------- */
  var started = false, finished = false, startAt = 0, textShown = false, lastT = 0;

  function showText(){
    if(textShown) return; textShown = true;
    word.classList.add('show'); copy.classList.add('show');
  }
  function finish(){
    finished = true;
    draw(T.end + 1);
    showText();
  }
  function frame(now){
    if(!startAt) startAt = now;
    var t = lastT = (now - startAt) / 1000;
    if(t >= T.text0) showText();
    if(t >= T.end){ finish(); return; }
    draw(t);
    requestAnimationFrame(frame);
  }
  function start(){
    if(started) return; started = true;
    if(reduce){ finish(); return; }
    requestAnimationFrame(frame);
  }

  section.classList.add('is-anim');
  layout();

  // 섹션 크기가 바뀌면 다시 배치 (창 크기·주소창 변화·글꼴 로딩 등)
  var lastW = 0, lastH = 0;
  function relayout(){
    var w = section.clientWidth, h = L.mobile ? 0 : section.clientHeight;
    if(!w || (w === lastW && h === lastH)) return;
    lastW = w; lastH = h;
    if(layout()) draw(finished ? T.end + 1 : lastT);   // canvas 크기 변경으로 지워진 화면 즉시 복구
  }
  if('ResizeObserver' in window) new ResizeObserver(relayout).observe(section);
  else window.addEventListener('resize', relayout);

  var fontsReady = (document.fonts && document.fonts.load)
    ? Promise.race([document.fonts.load('700 14px Pretendard'), new Promise(function(r){ setTimeout(r, 1200); })])
    : Promise.resolve();

  // 홈이 숨겨졌다 다시 보일 때 크기를 다시 잡기 위해 보일 때마다 layout
  function onVisible(){
    if(!layout()) return;
    if(finished){ draw(T.end + 1); return; }
    fontsReady.then(start, start);
  }

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting) onVisible(); });
    }, { threshold: .25 }).observe(section);
  } else {
    onVisible();
  }
})();

/* ===== News: 언론보도 카드가 9개를 넘으면 [더 보기]로 나머지 펼치기 ===== */
(function(){
  'use strict';
  var PER = 9;
  Array.prototype.forEach.call(document.querySelectorAll('.nw-panel'), function(panel){
    var cards = Array.prototype.slice.call(panel.querySelectorAll('.nw-card'));
    var btn = panel.querySelector('.nw-morebtn');
    if(!btn || cards.length <= PER) return;
    cards.forEach(function(c, i){ c.hidden = i >= PER; });
    btn.hidden = false;
    btn.textContent = '더 보기 (' + (cards.length - PER) + ')';
    btn.addEventListener('click', function(){
      cards.forEach(function(c){ c.hidden = false; });
      btn.hidden = true;
    });
  });
})();

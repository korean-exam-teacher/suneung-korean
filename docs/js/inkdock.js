/* v200: 첫 화면·수능 화면에서 왼쪽 아래 떠 있던 필기·수업 단추가 카드 글자를 가렸다.
   필기를 쓰지 않을 때는 머리줄(메뉴 오른쪽)의 자리 [data-ink-dock] 에 넣어 두고,
   필기를 켜거나(.on) 화면을 확대해 붙박이(.ink-pin)가 되면 다시 화면에 떠 있게(body) 돌려놓는다. */
(function () {
  var slot = document.querySelector("[data-ink-dock]"); if (!slot) return;
  function fit() {
    var b = document.querySelector(".ink-bar"); if (!b) return;
    var free = b.classList.contains("on") || b.classList.contains("ink-pin");
    if (free) { if (b.parentNode !== document.body) { b.classList.remove("ink-docked"); document.body.appendChild(b); } }
    else if (b.parentNode !== slot) { b.classList.add("ink-docked"); slot.appendChild(b); }
    slot.hidden = !slot.querySelector(".ink-bar") || !b.innerHTML.trim();
  }
  var mo = new MutationObserver(fit), seen = null;
  function watch() { var b = document.querySelector(".ink-bar"); if (b && b !== seen) { seen = b; mo.observe(b, { attributes: true, attributeFilter: ["class"], childList: true }); } fit(); }
  new MutationObserver(watch).observe(document.body, { childList: true });
  watch();
})();

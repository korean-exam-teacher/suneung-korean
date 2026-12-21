/* 국어의 모든 것 — 지문 나란히 보기 (v207, 2026-12-21)
 * 회차별 보기의 도구 줄에서 '지문 나란히 보기'를 켰을 때만 지문마다 단추가 생긴다. 기본은 꺼짐이고 저장하지 않는다(새로 열면 다시 꺼짐).
 * 지문은 suneung.html 의 passageBlockHtml 로 그린다 — 밑줄·꺾쇠·글자 상자·원본 그림이 본 화면과 똑같다.
 * 문항도 detailHtml 그대로라서 풀이·채점 기록이 본 화면과 함께 쌓인다. 새로 저장하는 자료는 없다.
 */
(function () {
  "use strict";
  var ON = false, box = null, from = null, S = [null, null], pick = -1, q = "", tick = [0, 0], t0 = 0;
  window.PAIR_ON = function () { return ON; };

  var css = document.createElement("style"); css.id = "pair-css";
  css.textContent = [
    ".pair-open{display:none}html.pair-on .pair-open{display:inline-block}",
    "html.pair-lock{overflow:hidden}",
    ".pair{position:fixed;inset:0;z-index:8000;background:var(--bg);color:var(--text);display:flex;flex-direction:column}.pair[hidden]{display:none}",
    ".pair-top{display:flex;align-items:center;gap:12px;padding:8px 14px;border-bottom:1px solid var(--line)}.pair-top b{font-size:16px;margin-right:auto}",
    ".pair-cols{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}",
    ".pair-col{min-width:0;min-height:0;display:flex;flex-direction:column}.pair-col+.pair-col{border-left:1px solid var(--line-strong)}",
    ".pair-h{display:flex;align-items:center;gap:8px 12px;padding:8px 14px;border-bottom:1px solid var(--line);background:var(--bg-sub)}",
    ".pair-t{flex:1;min-width:0;font-size:14px;line-height:1.4}.pair-t b{display:block;font-size:15px}.pair-t span{color:var(--text-sub);font-size:13px}",
    ".pair-b{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px}",
    /* 칸 전체가 스크롤되므로 지문 상자의 높이 제한은 푼다 */
    ".pair-b .passage{max-height:none}.pair-b .pg-body{padding:0}",
    ".pair-qs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}.pair-qs>span{font-size:13px;font-weight:700;color:var(--text-sub);margin-right:4px}",
    ".pair-b .detail{border-top:1px solid var(--line);margin-top:12px}",
    ".pair-s{width:100%;height:44px;border:1px solid var(--line-strong);border-radius:10px;background:var(--bg-input);color:var(--text);padding:0 14px;font:inherit;font-size:16px}",
    ".pair-n{margin:10px 2px;font-size:13px;color:var(--text-sub)}",
    ".pair-l{list-style:none;margin:0;padding:0}.pair-l button{display:block;width:100%;text-align:left;padding:10px 8px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--text);font:inherit;font-size:15px;cursor:pointer}.pair-l button:hover{background:var(--bg-sub)}.pair-l small{display:block;font-size:13px;color:var(--text-sub)}",
    "@media (max-width:760px){.pair-cols{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr)}.pair-col+.pair-col{border-left:0;border-top:2px solid var(--line-strong)}.pair-h{padding:6px 10px}.pair-b{padding:10px}}",
    "@media print{.pair{display:none!important}}"
  ].join("\n");
  document.head.appendChild(css);

  function info(pk) {
    var its = favItems(pk), a = its[0]; if (!a) return null;
    return { pk: pk, a: a, items: its.slice().sort(function (x, y) { return x.문항번호 - y.문항번호; }) };
  }
  function works(a) { return (a.작품 || []).join(" / "); }
  function norm(s) { return plainText(s).toLowerCase().replace(/\s+/g, ""); }
  function hay(p) { return p.h || (p.h = norm([p.a.명칭, p.a.영역, p.a.지문범위, p.a.소재, p.a.분야, works(p.a), (p.a.갈래 || []).join(" ")].join(" "))); }
  var ALL = null;
  function all() {
    if (!ALL) { favItems(""); ALL = Array.from(FAVMAP.keys()).map(info).filter(Boolean); }
    return ALL;
  }

  function build() {
    box = document.createElement("div"); box.className = "pair"; box.id = "pairView"; box.hidden = true;
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "지문 나란히 보기");
    box.innerHTML = '<div class="pair-top"><b>지문 나란히 보기</b><button type="button" class="btn-plain" id="pairX">닫기</button></div>' +
      '<div class="pair-cols">' + [0, 1].map(function (i) { return '<section class="pair-col" data-side="' + i + '" aria-label="' + (i ? "오른쪽" : "왼쪽") + ' 지문"><div class="pair-h"></div><div class="pair-b" tabindex="0"></div></section>'; }).join("") + "</div>";
    document.body.appendChild(box);
    box.addEventListener("click", onClick);
    box.addEventListener("input", function (e) { if (e.target.classList.contains("pair-s")) { q = e.target.value; list(); } });
  }
  function col(i) { return box.querySelector('.pair-col[data-side="' + i + '"]'); }

  function draw(i) {
    var c = col(i), h = c.querySelector(".pair-h"), b = c.querySelector(".pair-b"), p = S[i], my = ++tick[i];
    if (pick === i || !p) {
      h.innerHTML = '<div class="pair-t"><b>지문 고르기</b></div>' + (p ? '<button type="button" class="btn-plain" data-pa="back">취소</button>' : "");
      b.innerHTML = '<input type="search" class="pair-s" id="pairQ" autocomplete="off" aria-label="지문 찾기" placeholder="작품·소재·회차로 찾기"><p class="pair-n" role="status"></p><ul class="pair-l"></ul>';
      b.querySelector(".pair-s").value = q; list(); b.scrollTop = 0; return;
    }
    var a = p.a;
    h.innerHTML = '<div class="pair-t"><b>' + escapeHtml(works(a) || a.소재 || "") + "</b><span>" + escapeHtml(a.명칭 + " · " + a.영역 + " [" + a.지문범위 + "]") + '</span></div><button type="button" class="btn-plain" data-pa="pick">다른 지문</button>';
    b.scrollTop = 0;
    if (!snHas(a)) {
      b.innerHTML = '<div class="sn-wait big">지문을 불러오는 중입니다…</div>';
      snYear(snYearOf(a)).then(function (ok) {
        if (my !== tick[i]) return;
        if (ok) draw(i); else b.innerHTML = '<div class="sn-wait big">지문을 불러오지 못했습니다. <button type="button" class="btn-plain" data-pa="again">다시 받기</button></div>';
      });
      return;
    }
    /* .pg-body 로 감싸야 '지문 해설 보기'가 제자리를 찾는다 */
    b.innerHTML = '<div class="pg-body">' + passageBlockHtml(a.exam_id, { 영역: a.영역, 지문범위: a.지문범위, items: p.items }) + "</div>" +
      '<div class="pair-qs"><span>문항</span>' + p.items.map(function (it) { var k = itemKey(it), r = records[k]; return '<button type="button" class="qbtn' + (r ? (r.r === "O" ? " o" : " x") : "") + '" data-key="' + escapeHtml(k) + '" data-pq="' + escapeHtml(k) + '" aria-expanded="false">' + it.문항번호 + "번</button>"; }).join("") + "</div>" +
      p.items.map(function (it) { return '<div class="detail" data-key="' + escapeHtml(itemKey(it)) + '" hidden></div>'; }).join("");
  }

  /* 찾는 말이 없으면 같은 회차 지문을 먼저 보여 준다 */
  function list() {
    var c = col(pick), other = S[1 - pick], now = S[pick], ws = q.trim().split(/\s+/).map(norm).filter(Boolean), base = other || now, L, cut;
    L = all().filter(function (p) {
      if ((other && p.pk === other.pk) || (now && p.pk === now.pk)) return false;
      return ws.length ? ws.every(function (w) { return hay(p).indexOf(w) >= 0; }) : base && p.a.exam_id === base.a.exam_id;
    });
    cut = L.slice(0, 60);
    c.querySelector(".pair-n").textContent = ws.length ? (L.length ? "지문 " + L.length + "개" + (L.length > 60 ? " 중 60개만 보입니다. 낱말을 더 넣어 보세요." : "") : "찾은 지문이 없습니다.") : "같은 회차의 지문입니다. 다른 회차는 위에서 찾으세요.";
    c.querySelector(".pair-l").innerHTML = cut.map(function (p) {
      return '<li><button type="button" data-pp="' + escapeHtml(p.pk) + '">' + escapeHtml(works(p.a) || p.a.소재 || "") + "<small>" + escapeHtml(p.a.명칭 + " · " + p.a.영역 + " [" + p.a.지문범위 + "]") + "</small></button></li>";
    }).join("");
  }

  function onClick(e) {
    if (e.target.closest("#pairX")) return close();
    if (e.target.closest(".goto-similar,.goto-exam")) return close();   /* 본 화면으로 옮겨 가는 단추 */
    var c = e.target.closest(".pair-col"); if (!c) return;
    var i = +c.dataset.side, b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pp) { S[i] = info(b.dataset.pp); pick = -1; draw(i); c.querySelector(".pair-b").focus(); return; }
    if (b.dataset.pa === "pick") {
      var was = pick; pick = i; q = ""; if (was >= 0 && was !== i && S[was]) draw(was);
      draw(i); c.querySelector(".pair-s").focus(); return;
    }
    if (b.dataset.pa === "back") { pick = -1; draw(i); return; }
    if (b.dataset.pa === "again") { draw(i); return; }
    if (b.dataset.pq) {
      var it = itemByKey(b.dataset.pq), d = c.querySelector('.detail[data-key="' + CSS.escape(b.dataset.pq) + '"]'); if (!it || !d) return;
      if (!d.innerHTML) d.innerHTML = detailHtml(it, false);
      d.hidden = !d.hidden; b.classList.toggle("on", !d.hidden); b.setAttribute("aria-expanded", String(!d.hidden));
    }
  }

  function open(pk, btn) {
    var p = info(pk); if (!p) return;
    if (!box) build();
    from = btn; t0 = Date.now(); S = [p, null]; pick = 1; q = "";
    box.hidden = false; document.documentElement.classList.add("pair-lock");
    draw(0); draw(1); box.querySelector(".pair-s").focus();
  }
  function close() {
    if (!box || box.hidden) return;
    box.hidden = true; tick[0]++; tick[1]++; document.documentElement.classList.remove("pair-lock");
    [0, 1].forEach(function (i) { col(i).querySelector(".pair-b").innerHTML = ""; });
    /* 나란히 보기에서 채점한 문항은 본 화면에서도 다시 그린다 */
    if (state.examView) document.querySelectorAll("#examView .detail[data-key]").forEach(function (d) { var k = d.dataset.key, it = itemByKey(k); if (it && records[k] && records[k].t >= t0) d.innerHTML = detailHtml(it, false); });
    if (from && document.contains(from)) from.focus({ preventScroll: true });
  }

  document.addEventListener("change", function (e) {
    if (e.target.id !== "pairToggle") return;
    ON = e.target.checked; document.documentElement.classList.toggle("pair-on", ON);
  });
  document.addEventListener("click", function (e) { var b = e.target.closest(".pair-open"); if (b) open(b.dataset.pk, b); });
  document.addEventListener("keydown", function (e) {
    if (!box || box.hidden) return;
    var v = document.getElementById("visPop"); if (v && !v.hidden) return;   /* 위에 뜬 '시각적으로 이해하기'가 먼저 닫힌다 */
    if (e.key === "Escape") { e.stopPropagation(); close(); return; }
    if (e.key !== "Tab") return;
    var f = [].filter.call(box.querySelectorAll('button:not(:disabled),input,a[href],summary,[tabindex="0"]'), function (x) { return x.getClientRects().length; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!box.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }, true);
})();

/* v186(2026-12-10): 표·그림이 든 문항·지문도 글자로 — q[번호].x = {ask, b:[덩이], ch[]}, p[지문].x = [덩이] (아래 rb)
   v147: PSAT 언어논리·LEET도 같은 꼴(tx/psat|leet/<회차>.json) — GMText.load(회차, "psat"|"leet"). 지문 상자(box)·상자 밖 글(free)·그림 지문(img)
   v145: 공무원 문항을 화면에 글자로 — 인쇄(asgprint.js)와 같은 글(gm/t/<회차>.json)·같은 글꼴(KMA Serif)
   GMText.load(회차) → Promise(자료|null) · GMText.get(회차) · GMText.pas(자료, 지문차례) → HTML|"" ·
   GMText.q(자료, 번호) → {ask, fig, body, ch[]}|null (그림으로만 있는 문항은 {img}) · GMText.ind(html) 문단 들여쓰기 */
(function () {
  if (window.GMText) return;
  var B = "/advanced-korean/gm/t/", V = "191", C = {}, P = {}, BASE = { gm: B, psat: "/advanced-korean/tx/psat/", leet: "/advanced-korean/tx/leet/" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* 표시 글자(U+FDD0~7: 밑줄·글자 상자·굵게·고딕) → 태그. account.js mkh 와 같은 규칙(그 파일이 늦게 읽혀도 되도록 여기에 따로 둔다) */
  function em(s) {
    var h = esc(s), out = "", u = 0, d = 0, g = 0, box = 0, i, k, nu, nd, ng;
    if (!/[\uFDD0-\uFDD7]/.test(h)) return h;
    function op() { return (g ? '<span class="gt">' : "") + (d ? '<b class="bd">' : "") + (u ? '<u class="ul">' : ""); }
    function cl() { return (u ? "</u>" : "") + (d ? "</b>" : "") + (g ? "</span>" : ""); }
    for (i = 0; i < h.length; i++) { k = h.charCodeAt(i);
      if (k < 0xFDD0 || k > 0xFDD7) { out += h.charAt(i); continue; }
      if (k === 0xFDD2 || k === 0xFDD3) { if ((k === 0xFDD2) === !!box) continue; out += cl() + (k === 0xFDD2 ? (/^\u3000+\S{0,4}\u3000*\uFDD3/.test(h.substr(i + 1, 60)) ? '<span class="bx bk">' : '<span class="bx">') : "</span>") + op(); box = k === 0xFDD2 ? 1 : 0; continue; }
      nu = k === 0xFDD0 ? 1 : k === 0xFDD1 ? 0 : u; nd = k === 0xFDD4 ? 1 : k === 0xFDD5 ? 0 : d; ng = k === 0xFDD6 ? 1 : k === 0xFDD7 ? 0 : g;
      if (nu === u && nd === d && ng === g) continue;
      out += cl(); u = nu; d = nd; g = ng; out += op(); }
    out += cl() + (box ? "</span>" : "");
    for (i = 0; i < 3; i++) out = out.replace(/<span class="gt"><\/span>|<b class="bd"><\/b>|<u class="ul"><\/u>/g, "");
    return out;
  }
  function load(e, kind) {
    var b = BASE[kind || "gm"] || B, ck = (kind && kind !== "gm" ? kind + ":" : "") + e;
    if (C[ck]) return Promise.resolve(C[ck]);
    if (!P[ck]) P[ck] = new Promise(function (res) {
      var k = 0;
      (function go() {
        fetch(b + e + ".json?v=" + V + (k ? "&r=" + k : "")).then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (d) { try { Object.defineProperty(d, "_b", { value: b }); } catch (x) {} C[ck] = d; delete P[ck]; res(d); }, function () { if (++k < 3) setTimeout(go, k * 1500); else { delete P[ck]; res(null); } });
      })();
    });
    return P[ck];
  }
  function isPoem(t) { var L = t.split("\n").filter(function (x) { return x.trim(); }); if (L.length < 6) return false; var s = 0; L.forEach(function (x) { s += x.length; }); return s / L.length < 26; }
  var NOIND = /^([가-힣A-Za-z]{1,6}(?: [가-힣]{1,4}){0,2}\s*[:：]|[ㄱ-ㅎ]\s*[.．]|[○◦•∙·▪■□◇◆※\-–—]|\([가-하A-Z0-9]\)|[가-하]\s*[.．]|\d+\s*[.．)]|[①-⑳㉠-㉭<〈「\[])/;
  var HEAD = /^\((가|나|다|라|마)\)$|^\[[A-Z]\]$|^<[^>]+>$|^\[(앞부분|중략|뒷부분)/;
  function isHead(x) { var p = x.replace(/[\uFDD0-\uFDD7]/g, "").trim(); return HEAD.test(p) || p.length < 8; }
  /* 지문: 인쇄와 같이 문단마다 들여쓰기, 제목 줄은 들여 쓰지 않음, 시는 줄 그대로 */
  function pas(T, i) {
    var tp = T && T.p && T.p[String(i)]; if (!tp) return "";
    if (tp.x) return '<div class="gmx' + (tp.box ? " gmx-box" : "") + '">' + rb(T, tp.x) + "</div>";   /* v186: 표·그림이 든 지문 */
    if (tp.img && tp.img.length) return figH(T, tp.img, "gmx-pimg");
    if (!tp.pas) return "";
    var t = String(tp.pas), bx = tp.box ? " gmx-box" : "";
    if (isPoem(t)) return '<div class="gmx gmx-poem' + bx + '">' + em(t.replace(/^\n+|\s+$/g, "")) + "</div>";
    return '<div class="gmx' + bx + '">' + t.trim().split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
      return '<div class="gmx-pp' + (isHead(x) ? " gmx-ph" : "") + '">' + em(x) + "</div>";
    }).join("") + "</div>";
  }
  function figH(T, f, cls) {   /* 그림: 시험지 글자 크기에 맞춘 너비(em) */
    var w = f[1] * 72 / (T.dpi || 200) / (T.pt || 10);
    return '<img class="gmx-fig' + (cls ? " " + cls : "") + '" src="' + (T._b || B) + "i/" + esc(f[0]) + '" alt="" style="width:' + w.toFixed(2) + 'em" width="' + f[1] + '" height="' + f[2] + '" decoding="async">';
  }
  /* v186: 표·그림이 든 문항·지문 — 덩이(x) 차례대로. 글은 그냥 문자열(문단), 나머지는
     {t:"p", s, a:"r"|"c"|"h"} 오른쪽·가운데 맞춤·제목 줄 · {t:"poem", s} 줄 그대로 · {t:"box", lab, b:[덩이]} 테두리 상자 · {t:"tb", r:[[칸…]], w:[너비 비], n:1(선 없음)} 표
     칸 = 글 또는 {s|b, rs, cs, a:"l"|"c"|"r"} · {t:"brk", d:"L"|"R", l:"[A]", b:[덩이]} 옆 꺾쇠 · {t:"fig", s:그림 주소, c:[x0,y0,x1,y1], W, H, dpi} 원본 그림에서 그림 부분만 잘라 보임.
     pr = 1 이면 인쇄(asgprint)의 상자·문단 이름표(qb·qbl·qbt·pp)로 */
  function plain(s) { return String(s).replace(/[﷐-﷗]/g, "").trim(); }
  function mth(s) {   /* 수식 표시: ⟦_아래⟧ ⟦^위⟧ ⟦/분자|분모⟧ ⟦-윗줄⟧ ⟦√근호⟧ ⟦{중괄호 줄|줄⟧ ⟦X⟧빗금 친 칸 ⟦D⟧대각선 칸 ⟦G⟧회색 칸 ⟦O⟧⟦B⟧글 속 둥근·네모 상자 ⟦r⟧오른쪽 줄 */
    var h = em(s), k = 0, p;
    do { p = h; h = h.replace(/⟦([_^√-])([^⟦⟧]*)⟧/g, function (m, t, x) { return t === "_" ? "<sub>" + x + "</sub>" : t === "^" ? "<sup>" + x + "</sup>" : (t === "√" ? "√" : "") + '<span class="gmx-ov">' + x + "</span>"; })
      .replace(/⟦\/([^⟦⟧|]*)\|([^⟦⟧|]*)⟧/g, '<span class="gmx-fr"><span>$1</span><span>$2</span></span>'); } while (h !== p && ++k < 6);
    h = h.replace(/⟦\{([^⟦⟧]*)⟧/g, function (m, x) { return '<span class="gmx-bc">' + x.split("|").join("<br>") + "</span>"; });
    h = h.replace(/⟦X⟧/g, '<svg class="gmx-x" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L100 100M100 0L0 100" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/></svg>');   /* 빗금 친 빈칸 */
    h = h.replace(/⟦D⟧/g, '<svg class="gmx-x" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L100 100" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/></svg>');   /* 대각선 하나 그은 칸 */
    h = h.replace(/⟦G⟧/g, '<svg class="gmx-x g" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H1V1H0z" fill="#d4d4d4"/></svg>');   /* 회색 칸 */
    h = h.replace(/⟦([OB])⟧/g, function (m, x) { return '<span class="gmx-sh" style="display:inline-block;width:1.9em;height:.95em;border:1px solid currentColor;vertical-align:-.12em' + (x === "O" ? ";border-radius:.35em" : "") + '"></span>'; });   /* 글 속 도형 상자 */
    return h.replace(/\n?⟦r⟧([^\n]*)\n?/g, '<span class="gmx-rl">$1</span>').replace(/\n/g, "<br>");
  }
  function cropH(T, f) {
    var c = f.c || [0, 0, f.W, f.H], w = c[2] - c[0], h = c[3] - c[1], we = w * 72 / (f.dpi || T.dpi || 200) / (T.pt || 10);
    return '<div class="gmx-crop" style="width:' + we.toFixed(2) + "em;aspect-ratio:" + w + "/" + h + '"><img src="' + esc(/^\//.test(f.s) ? f.s : (T._b || B) + "i/" + f.s) + '" alt="" style="width:' + (f.W / w * 100).toFixed(3) + "%;left:" + (-c[0] / w * 100).toFixed(3) + "%;top:" + (-c[1] / h * 100).toFixed(3) + '%"></div>';
  }
  function rb(T, L, pr) {
    return (L || []).map(function (b) {
      if (typeof b === "string") b = { t: "p", s: b };
      var p = b.s != null ? plain(b.s) : "";
      if (b.t === "p") return '<div class="' + (pr ? "pp" : "gmx-bp") + (b.a || NOIND.test(p) || /^[*＊]/.test(p) || p.length < 20 ? " ni" : "") + (b.a ? " gmx-a" + b.a : "") + '">' + mth(String(b.s).trim()) + "</div>";
      if (b.t === "poem") return '<div class="gmx-pm">' + mth(b.s) + "</div>";
      if (b.t === "fig") return cropH(T, b);
      if (b.t === "brk") return '<div class="gmx-brk' + (b.d === "R" ? " r" : "") + (b.o || !/^[\[(㉠-㉾]/.test(b.l || "") ? " sd" : "") + '"><span class="gmx-brl">' + esc(b.l) + "</span>" + rb(T, b.b, pr) + "</div>";
      if (b.t === "box") { var k = pr ? ["qb", "qbl", "qbt"] : ["gmx-qb", "gmx-qbl", "gmx-qbt"];
        return '<div class="' + k[0] + " par" + (b.lab ? " lab" : "") + '">' + (b.lab ? '<div class="' + k[1] + '">' + esc(b.lab) + "</div>" : "") + '<div class="' + k[2] + '">' + rb(T, b.b, pr) + "</div></div>"; }
      if (b.t === "tb") { var tw = b.w ? b.w.reduce(function (x, y) { return x + y; }, 0) : 0;
        return '<table class="gmx-tb' + (b.n ? " nb" : "") + '">' + (b.w ? "<colgroup>" + b.w.map(function (x) { return '<col style="width:' + (x / tw * 100).toFixed(1) + '%">'; }).join("") + "</colgroup>" : "") + b.r.map(function (r) {
          return "<tr>" + r.map(function (c) {
            if (typeof c === "string") c = { s: c };
            var t = c.s != null ? plain(c.s) : "", al = c.a || (c.b || t.length > 14 || /\n/.test(t) ? "l" : "c");
            return "<td" + (c.rs > 1 ? ' rowspan="' + c.rs + '"' : "") + (c.cs > 1 ? ' colspan="' + c.cs + '"' : "") + ' class="a' + al + (!c.b && t.length < 5 && t.indexOf("\n") < 0 ? " nw" : "") + '">' + (c.b ? rb(T, c.b, pr) : mth(c.s || "")) + "</td>";
          }).join("") + "</tr>"; }).join("") + "</table>"; }
      return "";
    }).join("");
  }
  function q(T, n) {
    var tq = T && T.q && T.q[String(n)]; if (!tq) return null;
    if (tq.x) {   /* v186: 표·그림이 든 문항 */
      var y = q({ q: { 0: { ask: tq.x.ask, ch: tq.x.ch, chh: tq.x.chh } } }, 0);
      y.ask = mth(tq.x.ask); y.body = rb(T, tq.x.b); if (!/	/.test((tq.x.ch || []).join(""))) y.ch = (tq.x.ch || []).map(mth);
      return y;
    }
    if (!tq.ask) return tq.img ? { img: figH(T, tq.img) } : null;
    var body = (Array.isArray(tq.body) ? tq.body : (tq.body ? [tq.body] : [])).map(function (tb) {
      var raw = String(tb), m = /^<\s*([^<>]{1,24}?)\s*>\s*/.exec(raw.replace(/[\uFDD0-\uFDD7]/g, "")), lab = "", body = raw;
      if (m) { lab = m[1].replace(/\s+/g, " ").trim(); var k = 0, j = 0; while (j < m[0].length && k < raw.length) { if (!/[\uFDD0-\uFDD7]/.test(raw[k])) j++; k++; } body = raw.slice(k); }
      var l2 = lab.replace(/\s/g, "");
      /* v147: 이름표 없는 상자(PSAT 지문 상자 등)는 문단마다 들여 쓴다(목록·대화 줄은 그대로) */
      var poemB = !lab && isPoem(String(body).replace(/[\uFDD0-\uFDD7]/g, ""));   /* v152: 이름표 없는 상자의 시는 줄 그대로 */
      var bt = (lab || poemB) ? em(poemB ? String(body).replace(/^\n+|\s+$/g, "") : body) : String(body).trim().split(/\n+/).map(function (x) { var p = x.replace(/[\uFDD0-\uFDD7]/g, "").trim(); return '<div class="gmx-bp' + (NOIND.test(p) || p.length < 20 ? " ni" : "") + '">' + em(x.trim()) + "</div>"; }).join("");
      return '<div class="gmx-qb' + (lab ? " lab" : poemB ? "" : " par") + '">' + (lab ? '<div class="gmx-qbl">&lt;' + esc(l2.length <= 2 ? Array.from(l2).join(" ") : lab) + "&gt;</div>" : "") + '<div class="gmx-qbt">' + bt + "</div></div>";
    }).join("");
    /* v147: 상자 밖 글(주석 ※ 등) — 테두리 없이 */
    if (tq.free) body += '<div class="gmx-free">' + String(tq.free).trim().split(/\n+/).map(function (x) { return "<div>" + em(x.trim()) + "</div>"; }).join("") + "</div>";
    var ch = tq.ch || [], tk = ch.length && /\t/.test(ch.join("")) ? ch[0].split("\t").length : 0, tl = tk && ch.some(function (c) { return String(c).split("\t").some(function (x) { return x.replace(/[\uFDD0-\uFDD7]/g, "").length > 10; }); }),
      tr = function (c) { return '<span class="gmx-tr' + (tl ? " tl" : "") + '" style="--k:' + tk + '">' + String(c).split("\t").map(function (x) { return "<span>" + em(x) + "</span>"; }).join("") + "</span>"; };
    /* v145: 표처럼 칸을 나눈 선택지 — 칸마다 같은 너비, 머리 줄(㉠ ㉡ …)은 chh */
    return { ask: em(tq.ask), fig: tq.fig ? figH(T, tq.fig) : "", body: body, ch: tk ? ch.map(tr) : ch.map(function (c) { return em(c).replace(/\n/g, "<br>"); }),
      chh: tk && tq.chh && tq.chh.length === tk ? '<div class="gmx-chh"><span class="c">①</span>' + tr(tq.chh.join("\t")) + "</div>" : "" };
  }
  /* 글자 크기·줄 간격·들여쓰기·상자: 인쇄 양식(asgprint SHEET_CSS)과 같은 비율로 */
  var CSS = ".gmx,.gmx-q{text-justify:inter-word;font-family:\"KMA Serif\",\"Noto Serif KR\",\"Noto Serif CJK KR\",serif;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}" +
    ".gmx{line-height:1.8;text-align:justify}.gmx-pp{text-indent:.6em}.gmx-pp.gmx-ph{text-indent:0;font-weight:700}" +
    ".gmx-poem{white-space:pre-wrap;text-align:left;line-height:1.8}" +
    ".gmx-box{border:1px solid currentColor;padding:.55em .8em}.gmx-free{margin:.4em 0 .2em;text-align:justify}.gmx-pimg{margin:0 auto}" +
    ".gmx-q{line-height:1.7}.gmx-ask{text-align:justify;margin:2px 0 6px}" +
    ".gmx-fig{display:block;max-width:100%;height:auto;margin:8px auto}" +
    ".gmx-qb{position:relative;border:1px solid currentColor;padding:.5em .75em .55em;margin:.7em 0 .5em}.gmx-qb.lab{margin-top:1.2em;padding-top:.85em}" +
    ".gmx-qbl{position:absolute;left:50%;top:0;transform:translate(-50%,-55%);background:var(--gmx-bg,#fff);padding:0 .45em;white-space:nowrap;line-height:1.2}" +
    ".gmx-qbt{white-space:pre-wrap;text-align:justify}.gmx-qb.par .gmx-qbt{white-space:normal}.gmx-bp{text-indent:.6em}.gmx-bp.ni{text-indent:0}" +
    ".gmx-rl{display:block;text-align:right}.gmx-bc{display:inline-block;vertical-align:middle;line-height:1.25;padding:0 .5em;margin:0 .2em;text-align:center;text-indent:0;position:relative}.gmx-bc:before,.gmx-bc:after{content:'{';position:absolute;top:50%;left:0;font-weight:300;line-height:1;transform:translateY(-54%) scaleY(3.4)}.gmx-bc:after{content:'}';left:auto;right:0}" +
    ".gmx-qb .gmx-qb,.qb .qb{margin:.5em 0}.gmx-qb .gmx-qb.lab,.qb .qb.lab{margin-top:1em}.gmx-ar{text-align:right}.gmx-ac{text-align:center}.gmx-ah{font-weight:700}.gmx-pm{white-space:pre-wrap;text-align:left;text-indent:0}" +
    ".gmx-tb{border-collapse:collapse;width:100%;margin:.6em 0;line-height:1.5;text-indent:0}.gmx-x{position:absolute;left:0;top:0;width:100%;height:100%}.gmx-x.g{z-index:-1}.gmx-tb td{position:relative;z-index:0;border:1px solid currentColor;padding:.25em .45em;vertical-align:middle}.gmx-tb td.nw{white-space:nowrap}.gmx-tb td .pp,.gmx-tb td .gmx-bp{text-align:left}.gmx-tb td.ac{text-align:center}.gmx-tb td.al{text-align:left}.gmx-tb td.ar{text-align:right}.gmx-tb.nb>tbody>tr>td{border:0;padding:0 .3em 0 0}.gmx-tb.nb{margin:0}" +
    ".gmx-crop{position:relative;overflow:hidden;max-width:100%;margin:.5em auto}.gmx-crop img{position:absolute!important;max-width:none!important;height:auto!important;margin:0!important}" +
    ".gmx-fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.2;font-size:.9em;margin:0 .15em;text-indent:0}.gmx-fr>span:first-child{border-bottom:1px solid currentColor;padding:0 .2em}.gmx-ov{text-decoration:overline}.gmx sub,.gmx sup,.gmx-q sub,.gmx-q sup,.sheet sub,.sheet sup{font-size:.7em;line-height:0}" +
    ".gmx-brk{position:relative;padding-left:2.5em}.gmx-brk.r{padding:0 2.5em 0 0}.gmx-brl{position:absolute;left:0;top:.3em;bottom:.3em;width:1.9em;display:flex;flex-direction:column;align-items:center;gap:.2em;line-height:1;white-space:nowrap;text-indent:0;letter-spacing:0}.gmx-brk.r>.gmx-brl{left:auto;right:0}.gmx-brl::before,.gmx-brl::after{content:\"\";flex:1 1 0;min-height:.3em;width:50%;box-sizing:border-box;align-self:flex-end;border-left:1px solid currentColor}.gmx-brl::before{border-top:1px solid currentColor}.gmx-brl::after{border-bottom:1px solid currentColor}.gmx-brk.r>.gmx-brl::before,.gmx-brk.r>.gmx-brl::after{align-self:flex-start;border-left:0;border-right:1px solid currentColor}" +
    ".gmx-brk.sd{padding-left:3em}.gmx-brk.sd>.gmx-brl{flex-direction:row;justify-content:flex-end;width:2.7em}.gmx-brk.sd>.gmx-brl::before{content:none}.gmx-brk.sd>.gmx-brl::after{flex:none;align-self:stretch;width:.5em;border-top:1px solid currentColor}" +   /* 이름이 [가]·㉠ 꼴이 아니거나 o:1 이면 이어진 꺾쇠 왼쪽에 이름(원본 모양) */
    ".gmx-tr{flex:1;display:grid;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:0 1em;text-align:center}.gmx-tr.tl{text-align:left}" +
    ".gmx-chh{display:flex;gap:10px;padding:0 15px;margin:10px 0 -4px;font-family:\"KMA Serif\",\"Noto Serif KR\",serif;font-size:16px;letter-spacing:-.02em}.gmx-chh .c{visibility:hidden}" +
    ".gmx .gt,.gmx-q .gt{font-family:\"KMA Sans\",\"Noto Sans KR\",\"Noto Sans CJK KR\",sans-serif;font-weight:500}" +
    ".gmx u.ul,.gmx-q u.ul{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.22em;text-decoration-skip-ink:none}" +
    ".gmx .bx,.gmx-q .bx{border:1px solid currentColor;padding:0 .15em;margin:0 .05em;-webkit-box-decoration-break:clone;box-decoration-break:clone}.bx.bk{display:inline-block;white-space:nowrap;text-indent:0;line-height:1.4}";
  function css() {
    if (!document.getElementById("kma-font")) { var l = document.createElement("link"); l.id = "kma-font"; l.rel = "stylesheet"; l.href = "/suneung-korean/fonts/kma/kma.css?v=186"; document.head.appendChild(l); }
    if (!document.getElementById("gmx-css")) { var s = document.createElement("style"); s.id = "gmx-css"; s.textContent = CSS; document.head.appendChild(s); }
  }
  css();
  window.GMText = { load: load, get: function (e, kind) { return C[(kind && kind !== "gm" ? kind + ":" : "") + e] || null; }, pas: pas, q: q, rb: rb, mth: mth, isPoem: isPoem, isHead: isHead, css: css };
})();

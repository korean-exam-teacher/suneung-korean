/* 국어의 모든 것 — 제출방 (v190 과제물 모으기 → v195 제출방, 선생님 화면 collect.html)
 * v195: 이름을 붙여 방을 만든다(학습지 제출방·소감문 제출방…). 주소 #new=ws|essay|link|poll 로 틀을 골라 연다. 과제 테마(asg.theme)도 정한다.
 * 선생님이 물음을 만들어 학급에 내고(asg/{과제}, kind:"form"), 학생은 '과제'에서 써서 낸다(account.js).
 * 낸 글은 subs/{과제} 문서 하나에 학생마다 쌓이고, 이 화면은 그 문서를 듣고 있어서 내는 대로 표에 나타난다.
 * v197: 제출방 → 과제방. 과제 내용(asg.body, 4,000자)과 첨부파일(asg.files — KMA.fileUp, 한 파일 10MB·한 방 5개)을 담고, 물음은 없어도 된다(학생은 '확인했어요').
 * v208: 과제방 목록을 유형별로 묶고, 제출물을 표·담벼락·한 명씩으로 본다. 담벼락 학급 공개(walls/{과제})는 새 규칙이 필요하다. QR 띄우기. 한 명씩에서 의견을 달아 돌려주고 고쳐 낸 글과 견준다(새 규칙 필요 없음).
 * 만들기·내기 규칙은 보통 과제와 같다. 문서 하나가 1MiB까지라 학급을 꼭 정하고, 한 사람 4,000자까지. */
(function () {
  var M = document.getElementById("cmain"), $ = function (i) { return document.getElementById(i); };
  var DB, UID, FV, CLS = [], ADM = false, FORMS = [], STU = null, STOP = null, COPY = null;
  var KIND = { l: "긴 글", s: "짧은 글", u: "링크", c: "고르기", e: "근거 고르기" }, CIR = ["", "①", "②", "③", "④", "⑤"];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function two(n) { return ("0" + n).slice(-2); }
  function when(t) { var d = new Date(t); return (d.getMonth() + 1) + "." + d.getDate() + ". " + two(d.getHours()) + ":" + two(d.getMinutes()); }
  function full(t) { var d = new Date(t); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + " " + two(d.getHours()) + ":" + two(d.getMinutes()); }
  function dayOf(t) { return full(t || Date.now()).slice(0, 10); }
  function inC(v, n) { return String(v || "").split("\n").map(function (x) { return x.trim(); }).indexOf(n) >= 0; }
  function late(a, s) { return !!(a.due && s && dayOf(s.at) > a.due); }
  function link(v) { return /^https?:\/\/\S+$/i.test(v) ? '<a href="' + esc(v) + '" target="_blank" rel="noopener noreferrer">' + esc(v) + "</a>" : esc(v); }
  function note(t) { M.innerHTML = '<div class="qp-h"><h1>과제방</h1></div><p class="qb-e">' + esc(t) + "</p>"; }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }

  function start() {
    if (!window.KMA || !KMA.fbApp) return note("서버에 연결하지 못했습니다.");
    note("불러오는 중…");
    KMA.fbApp().then(function (app) {
      var u = app.auth().currentUser; if (!u) throw new Error("먼저 선생님 아이디로 로그인해 주세요.");
      DB = app.firestore(); UID = u.uid; FV = firebase.firestore.FieldValue;
      return KMA.call("teacherPing", []);
    }).then(function (r) {
      if (!r || !r.ok) throw new Error("선생님 아이디로 들어가야 볼 수 있습니다.");
      if (!r.admin && r.perm && r.perm.asg === 0) throw new Error("과제를 낼 권한이 꺼져 있습니다. 관리자에게 말씀해 주세요.");
      ADM = !!r.admin; return KMA.call("teacherClasses", ["fb"]);
    }).then(function (r) {
      CLS = ((r && r.list) || []).filter(function (n) { return !/^국어[12] (다지기|되짚기)·/.test(n); });
      return load();
    }).then(function () { window.addEventListener("hashchange", route); route(); })
      .catch(function (e) { note(e && e.code ? "불러오지 못했습니다. 새로 고쳐 주세요." : e.message); });
  }
  function load() {
    return DB.collection("asg").where("kind", "==", "form").get().then(function (q) {
      FORMS = []; q.forEach(function (d) { var a = d.data(); a.id = d.id; if (ADM || a.by === UID || CLS.indexOf(a.cls) >= 0) FORMS.push(a); });
      FORMS.sort(function (x, y) { return y.created - x.created; });
    });
  }
  function students() {
    return STU || (STU = DB.collection("users").get().then(function (q) {
      var l = []; q.forEach(function (d) { var x = d.data() || {}; if (!x.moved && !x.tch && d.id !== UID) l.push({ uid: d.id, id: x.id || "", name: x.name || "", cls: x.cls || "" }); });
      return l.sort(function (a, b) { return (a.name || a.id).localeCompare(b.name || b.id, "ko", { numeric: true }); });
    }).catch(function (e) { STU = null; throw e; }));
  }
  function route() {
    if (STOP) { STOP(); STOP = null; }
    var dl = $("cv"); if (dl) dl.remove();
    var m = /^#f=(s\d+)$/.exec(location.hash), a = m && FORMS.filter(function (x) { return x.id === m[1]; })[0];
    if (a) return table(a);
    /* v201: 선생님 화면 과제 목록의 '복사해서 다시 내기' — #copy=<과제> 로 그 과제방 내용·첨부를 담은 채 만들기 화면을 연다 */
    var cpm = /^#copy=(s\d+)$/.exec(location.hash), cpa = cpm && FORMS.filter(function (x) { return x.id === cpm[1]; })[0];
    if (cpa) { COPY = cpa; try { history.replaceState(null, "", "#new"); } catch (e) {} return make(); }
    var nw = /^#new(?:=(\w+))?$/.exec(location.hash); if (nw) return make(nw[1]);
    home();
  }

  /* ---------- 낸 과제방 ---------- */
  /* v208: 유형별로 묶어 접어 둔다. 유형은 만들 때 고른 틀(asg.tp), 없으면 받을 것의 모양으로 정한다 */
  var ROOM = { page: "수업 페이지", ws: "학습지", essay: "소감문", link: "활동 결과", poll: "설문", give: "자료 나눔", etc: "그 밖의 과제방" }, GOP = {};
  function roomOf(a) {
    if (a.tp && ROOM[a.tp]) return a.tp;
    var I = a.items || [], has = function (f) { return I.some(function (i) { return i.ft === f; }); };
    if (!I.length) return "give"; if (has("c")) return "poll";
    if (has("u")) return /학습지/.test(a.title + I[0].title) ? "ws" : "link";
    return I[0].ft === "l" ? "essay" : "etc";
  }
  function tiles(sm) { return '<div class="ctp' + (sm ? " sm" : "") + '">' + Object.keys(TPL).map(function (k) { return '<a href="#new=' + k + '"><b>' + esc(TPL[k].t) + "</b>" + (sm ? "" : "<small>" + esc(TPL[k].d) + "</small>") + "</a>"; }).join("") + "</div>"; }
  function home() {
    var now = Date.now(), G = {}; FORMS.forEach(function (a) { var k = roomOf(a); (G[k] = G[k] || []).push(a); });
    M.innerHTML = '<div class="qp-h"><div><h1>과제방</h1><span class="qw">학생에게 자료를 나눠 주고 결과를 받는 방이에요.</span></div><button class="qbtn pri" type="button" id="cN">＋ 과제방 만들기</button></div>' +
      (FORMS.length ? Object.keys(ROOM).filter(function (k) { return G[k]; }).map(function (k) {
        var on = G[k].filter(function (a) { return !a.dl || now <= a.dl; }).length, op = GOP[k] == null ? on > 0 : GOP[k];
        return '<details class="gp" data-gp="' + k + '"' + (op ? " open" : "") + "><summary>" + ROOM[k] + " <small>" + G[k].length + '</small><span class="gr">' + (on ? "진행 중 " + on : "모두 마감") + '</span></summary><div class="gl">' + G[k].map(function (a) {
          return '<a href="#f=' + esc(a.id) + '"><b>' + esc(a.title) + "</b><small>" + esc(a.cls) + (a.due ? " · " + (+a.due.slice(5, 7)) + "." + (+a.due.slice(8)) + (a.dl && now > a.dl ? ". 마감 지남" : ".까지") : "") + (a.wall ? " · 담벼락 공개 중" : "") + '</small><em data-n="' + esc(a.id) + '">–</em></a>';
        }).join("") + "</div></details>";
      }).join("") : '<p class="qb-e">아직 만든 과제방이 없습니다. 틀을 골라 만들어 보세요.</p>' + tiles());
    $("cN").onclick = function () { COPY = null; go("#new"); };
    M.querySelectorAll(".gp>summary").forEach(function (s) { s.onclick = function () { GOP[s.parentNode.dataset.gp] = !s.parentNode.open; }; });
    if (!FORMS.length) return;
    students().then(function (st) {
      FORMS.forEach(function (a) {
        DB.collection("subs").doc(a.id).get().then(function (d) {
          var s = d.data() || {}, aud = st.filter(function (x) { return inC(x.cls, a.cls); }), e = M.querySelector('[data-n="' + a.id + '"]');
          if (e) e.innerHTML = aud.filter(function (x) { return s[x.uid]; }).length + " <i>/ " + aud.length + "명</i>";
        }).catch(function () {});
      });
    }).catch(function () {});
  }

  /* ---------- 만들기 ---------- */
  /* v195: 틀 — 고르면 방 이름과 물음이 채워진다(모두 고칠 수 있음). v197: 이름을 과제방으로, '나눠 주기'(물음 없음) 틀
   * v208: 수업 페이지 — 과제 내용·첨부파일·물음을 한 줄로 쌓는다. asg.blk = [{b:"h"|"p", x} | {b:"t", x 지문, brs 꺾쇠, src} | {b:"f", id 파일} | {b:"q", k 물음·기출 문항}]. 기출 문항은 채점되는 보통 문항(nc·txt)이고 정답은 asgKey 에 둔다
   *   물음은 그대로 asg.items, 파일은 asg.files 에도 있어 표·담벼락·돌려주기는 예전과 같다. blk 가 없는 옛 방은 body·files·items 차례로 보인다 */
  var TPL = {
    page: { t: "수업 페이지", d: "글·지문·파일·질문을 차례로 쌓기", msg: "", b: ["h", "p", "t"], q: [{ t: "내 생각", f: "l" }] },
    ws: { t: "학습지 과제방", d: "학습지 파일을 주고, 푼 사진 링크와 한 줄 소감 받기", msg: "학습지를 사진으로 찍거나 파일로 올린 뒤 그 링크를 붙여 주세요.", b: ["f"], q: [{ t: "학습지 사진·파일 링크", f: "u" }, { t: "어려웠던 점이나 알게 된 점 한 줄", f: "s" }] },
    essay: { t: "소감문 과제방", d: "긴 글(감상문·성찰문)", msg: "", b: ["p"], q: [{ t: "소감문", f: "l" }] },
    link: { t: "활동 결과 과제방", d: "모둠 결과물·발표 자료 링크", msg: "", b: ["p"], q: [{ t: "결과물 링크", f: "u" }, { t: "모둠 이름과 맡은 일", f: "s" }] },
    poll: { t: "설문 과제방", d: "고르기와 짧은 답", msg: "", b: [], q: [{ t: "오늘 수업은 어땠나요?", f: "c", c: "잘 이해했다\n조금 어려웠다\n많이 어려웠다" }, { t: "더 알고 싶은 것", f: "s" }] },
    give: { t: "자료 나눠 주기", d: "글과 파일만 — 학생은 '확인했어요'", msg: "", b: ["p", "f"], q: [] }
  };
  var BN = { g: "문항", p: "글", h: "소제목", t: "지문", f: "파일", q: "질문" };
  function blocksOf(a) {   /* 다시 내기: 옛 방(body·files·items)도 쌓은 꼴로 바꾼다 */
    var it = function (i) { return i.nc ? { b: "g", it: i, ans: 0 } : { b: "q", t: i.title, f: i.ft, c: (i.ch || []).join("\n") }; };
    if (!a.blk) return (a.body ? [{ b: "p", x: a.body }] : []).concat((a.files || []).map(function (f) { return { b: "f", f: f }; }), (a.items || []).map(it));
    return a.blk.map(function (b) {
      if (b.b === "q") { var i = a.items.filter(function (x) { return x.k === b.k; })[0]; return i && it(i); }
      if (b.b === "f") { var f = (a.files || []).filter(function (x) { return x.id === b.id; })[0]; return f && { b: "f", f: f }; }
      return JSON.parse(JSON.stringify(b));
    }).filter(Boolean);
  }
  function make(tp) {
    var T0 = TPL[tp] || null, c0 = COPY || (T0 ? { title: T0.t, msg: T0.msg } : {});
    var B = COPY ? blocksOf(COPY) : ((T0 && T0.b) || ["p"]).map(function (k) { return { b: k, x: "" }; }).concat((T0 ? T0.q : [{ t: "", f: "l" }]).map(function (q) { return { b: "q", t: q.t, f: q.f, c: q.c || "" }; }));
    var SRC = COPY, KP = COPY && B.some(function (b) { return b.b === "g"; }) ? DB.collection("asgKey").doc(COPY.id).get().then(function (d) { var K = (d.data() || {}).key || {}; B.forEach(function (b) { if (b.b === "g" && !b.ans) b.ans = K[b.it.k] || 0; }); }) : Promise.resolve();   /* 다시 내기: 기출 문항의 정답 */
    var th0 = (COPY && COPY.theme) || "과제방", AT = B.length - 1, SEE = false;
    M.innerHTML = '<div class="qp-h"><h1>' + (T0 ? esc(T0.t) + " 만들기" : "과제방 만들기") + '</h1><button class="qbtn" type="button" id="cX">목록</button></div><form class="cf" id="cF">' +
      (COPY || T0 ? "" : tiles(1)) + '<div class="g">' +
      '<label>방 이름<input id="cT" maxlength="60" placeholder="예: 3단원 학습지 과제방" value="' + esc(c0.title || "") + '"></label>' +
      '<label>학급<select id="cC">' + (CLS.length ? CLS.map(function (n) { return "<option>" + esc(n) + "</option>"; }).join("") : '<option value="">학급이 없습니다</option>') + "</select></label>" +
      '<label>기한<input type="date" id="cD" min="' + dayOf() + '"></label></div>' +
      '<details class="cmo"' + (c0.msg || th0 !== "과제방" ? " open" : "") + '><summary>안내 말과 테마</summary><label>안내 말<input id="cG" maxlength="400" placeholder="목록에 한 줄로 보여요(선택)" value="' + esc(c0.msg || "") + '"></label>' +
      '<p class="cth"><span>테마</span>' + (KMA.thSel ? KMA.thSel("cTh", th0) : '<input id="cTh" maxlength="20" value="' + esc(th0) + '">') + "</p></details>" +
      '<div class="cb bkh"><h3>내용</h3><span class="sp"></span><button class="qbtn sm" type="button" id="cSee" aria-pressed="false">학생에게 보일 모습</button></div><div id="cQ" class="bks"></div>' +
      '<input type="file" id="cFi" multiple hidden><div class="cb"><span class="sp"></span><button class="qbtn pri" type="submit" id="cGo">학급에 내기</button></div><p class="qmsg" id="cM" role="alert"></p></form>';
    var say = function (t) { $("cM").textContent = t; }, sz = KMA.fileSz || function (n) { return Math.round(n / 1024) + "KB"; }, box = $("cQ");
    var qs = function () { return B.filter(function (b) { return b.b === "q" || b.b === "g"; }); }, fs = function () { return B.filter(function (b) { return b.b === "f" && b.f; }).map(function (b) { return b.f; }); };
    function one(b, i) {
      var n = qs().indexOf(b) + 1, h = "";
      if (b.b === "p") h = '<textarea data-x="' + i + '" maxlength="4000" rows="3" aria-label="글" placeholder="글을 적어 주세요. 링크를 적으면 눌러서 열 수 있어요.">' + esc(b.x || "") + "</textarea>";
      else if (b.b === "h") h = '<input class="bh" data-x="' + i + '" maxlength="100" aria-label="소제목" placeholder="소제목" value="' + esc(b.x || "") + '">';
      else if (b.b === "f") h = b.f ? '<p class="bf">' + esc(b.f.name) + " <small>" + sz(b.f.size || 0) + "</small></p>" : '<button class="qbtn sm" type="button" data-pf="' + i + '">파일 고르기</button> <small>한 파일 10MB · 모두 합쳐 20MB · 5개까지</small>';
      else if (b.b === "t") h = b.x && !b.own ? '<div class="bt">' + KMA.pasH(b.x, "", b.brs) + '</div><p class="bs">' + esc(b.src || "") + (b.pk ? ' <button class="qlk" type="button" data-gq="' + i + '">이 지문의 문항 넣기</button>' : "") + ' <button class="qlk" type="button" data-pc="' + i + '">다른 지문</button></p><div class="bgq" data-gb="' + i + '"></div>' :
        b.own ? '<textarea data-x="' + i + '" maxlength="7000" rows="8" aria-label="지문" placeholder="지문을 붙여 넣어 주세요.">' + esc(b.x || "") + '</textarea><input data-src="' + i + '" maxlength="120" aria-label="출처" placeholder="출처(작가, 작품, 책 이름)" value="' + esc(b.src || "") + '"><button class="qlk" type="button" data-pc="' + i + '">기출에서 불러오기</button>' :
        '<div class="bp" data-bp="' + i + '"><button class="qbtn sm" type="button" data-bk="' + i + '">기출 지문 불러오기</button> <button class="qbtn sm" type="button" data-own="' + i + '">직접 붙여 넣기</button> <small>불러오면 꺾쇠와 밑줄까지 그대로 들어와요</small></div>';
      else if (b.b === "g") h = '<div class="bq g"><b>' + n + "</b><span>" + esc((b.it.txt && b.it.txt.ask) || b.it.title) + "<small>" + esc(b.it.title) + (b.ans ? " · 정답 " + CIR[b.ans] : "") + '</small></span><button class="qlk" type="button" data-ge="' + i + '">근거도 고르게 하기</button></div>';
      else h = '<div class="bq"><b>' + n + '</b><input data-t="' + i + '" maxlength="120" aria-label="' + n + '번 물음" placeholder="물음" value="' + esc(b.t) + '"><select data-f="' + i + '" aria-label="답 모양">' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (b.f === k ? " selected" : "") + ">" + KIND[k] + "</option>"; }).join("") + "</select></div>" +
        (b.f === "c" ? '<textarea data-c="' + i + '" rows="3" aria-label="고를 것" placeholder="고를 것을 한 줄에 하나씩">' + esc(b.c) + "</textarea>" : "");
      return '<div class="bk" data-i="' + i + '"><span class="bn">' + BN[b.b] + '</span><div class="bb">' + h + '</div><span class="bc"><button type="button" data-m="' + i + '" data-d="-1" aria-label="위로"' + (i ? "" : " disabled") + '>↑</button><button type="button" data-m="' + i + '" data-d="1" aria-label="아래로"' + (i < B.length - 1 ? "" : " disabled") + '>↓</button><button type="button" data-r="' + i + '" aria-label="빼기">✕</button></span></div>';
    }
    function bar() {   /* '넣기' 줄은 마지막으로 만진 칸 바로 아래에 있다 */
      var e = $("bkA") || document.createElement("div"); e.id = "bkA"; e.className = "bka";
      e.innerHTML = "<span>여기에 넣기</span>" + ["p", "h", "t", "f", "q"].map(function (k) { return '<button type="button" data-add="' + k + '">＋ ' + BN[k] + "</button>"; }).join("");
      e.querySelectorAll("[data-add]").forEach(function (b) { b.onclick = function () {
        var k = b.dataset.add; if (k === "q" && qs().length >= 20) return say("질문은 20개까지예요."); if (k === "t" && B.filter(function (x) { return x.b === "t"; }).length >= 5) return say("지문은 5개까지예요."); if (B.length >= 40) return say("40칸까지 쌓을 수 있어요.");
        say(""); B.splice(AT + 1, 0, k === "q" ? { b: "q", t: "", f: "l", c: "" } : { b: k, x: "" }); AT++; paint(true); }; });
      var at = box.querySelector('[data-i="' + AT + '"]'); if (at) box.insertBefore(e, at.nextSibling); else box.insertBefore(e, box.firstChild);
    }
    function paint(focus) {
      var y = window.scrollY; $("cSee").setAttribute("aria-pressed", SEE); $("cSee").textContent = SEE ? "계속 만들기" : "학생에게 보일 모습";
      if (SEE) { var A = pack(true); box.innerHTML = '<div class="bsee">' + (KMA.blkH(A, function (it, n) { return '<div class="sq"><b>' + (n + 1) + ". " + esc(it.title || "(물음)") + "</b>" + (it.nc ? "<p>" + KMA.em((it.txt && it.txt.ask) || "") + "</p>" + ((it.txt && it.txt.ch) || []).map(function (c, j) { return "<p>" + CIR[j + 1] + " " + KMA.em(c) + "</p>"; }).join("") : it.ft === "e" ? "<p>지문에서 근거가 되는 구절을 골라요.</p>" : it.ft === "c" ? it.ch.map(function (c) { return "<p>○ " + esc(c) + "</p>"; }).join("") : '<i class="' + it.ft + '"></i>') + "</div>"; }) || '<p class="qb-e sm">아직 넣은 것이 없어요.</p>') + "</div>"; return; }
      box.innerHTML = B.map(one).join(""); if (AT >= B.length) AT = B.length - 1; bar();
      var on = function (s, ev, f) { box.querySelectorAll(s).forEach(function (e) { e[ev] = function (x) { f(e, x); }; }); };
      on(".bk", "onfocusin", function () {}); box.querySelectorAll(".bk").forEach(function (e) { var f = function () { var i = +e.dataset.i; if (i !== AT) { AT = i; bar(); } }; e.addEventListener("focusin", f); e.addEventListener("mouseup", function (x) { if (!x.target.closest("button")) f(); }); });
      on("[data-x]", "oninput", function (e) { B[+e.dataset.x].x = e.value; }); on("[data-src]", "oninput", function (e) { B[+e.dataset.src].src = e.value; });
      on("[data-t]", "oninput", function (e) { B[+e.dataset.t].t = e.value; }); on("[data-c]", "oninput", function (e) { B[+e.dataset.c].c = e.value; });
      on("[data-f]", "onchange", function (e) { B[+e.dataset.f].f = e.value; paint(); });
      on("[data-r]", "onclick", function (e) { B.splice(+e.dataset.r, 1); AT = Math.min(+e.dataset.r, B.length) - 1; paint(); });
      on("[data-m]", "onclick", function (e) { var i = +e.dataset.m, j = i + +e.dataset.d, x = B[i]; B[i] = B[j]; B[j] = x; AT = j; paint(); var f = box.querySelector('[data-m="' + j + '"][data-d="' + e.dataset.d + '"]'); if (f && !f.disabled) f.focus(); });
      on("[data-pf]", "onclick", function (e) { AT = +e.dataset.pf; $("cFi").click(); }); on("[data-own]", "onclick", function (e) { B[+e.dataset.own].own = 1; paint(); });
      on("[data-pc]", "onclick", function (e) { var i = +e.dataset.pc; B[i] = { b: "t", x: "" }; paint(); pick(i); }); on("[data-bk]", "onclick", function (e) { pick(+e.dataset.bk); });
      on("[data-ge]", "onclick", function (e) { var i = +e.dataset.ge, x = B[i + 1]; if (qs().length >= 20) return say("질문은 20개까지예요."); if (!x || x.f !== "e") B.splice(i + 1, 0, { b: "q", t: B[i].it.title.replace(/^.* (?=\S+ \d+번$)/, "") + "의 답을 고른 근거", f: "e", c: "" }); AT = i + 1; paint(true); });
      on("[data-gq]", "onclick", function (e) { gpick(+e.dataset.gq); });
      window.scrollTo(0, y);
      if (focus) { var f = box.querySelector('[data-i="' + AT + '"]'), g = f && f.querySelector("textarea,input,button"); if (g) g.focus(); }
    }
    /* 불러온 지문의 기출 문항 고르기 */
    function gpick(i) {
      var e = box.querySelector('[data-gb="' + i + '"]'), pk = B[i].pk; if (!e) return; if (e.innerHTML) { e.innerHTML = ""; return; } e.innerHTML = "<small>문항을 받는 중…</small>";
      Promise.all([KMA.snBank(), KP]).then(function (r) {
        if (!e.isConnected) return; var L = r[0].items.filter(function (x) { return x.pk === pk; }), inn = function (x) { return B.some(function (b) { return b.b === "g" && b.it.k === x.it.k; }); };
        e.innerHTML = L.map(function (x, j) { return '<label><input type="checkbox" value="' + j + '"' + (inn(x) ? " checked disabled" : "") + "> " + x.n + "번 " + esc((x.it.txt && x.it.txt.ask) || x.s || "") + "</label>"; }).join("") + '<button class="qbtn sm pri" type="button">고른 문항 넣기</button>';
        e.querySelector("button").onclick = function () {
          var G = [].filter.call(e.querySelectorAll("input"), function (c) { return c.checked && !c.disabled; }).map(function (c) { var it = JSON.parse(JSON.stringify(L[+c.value].it)), an = +it.ans || 0; delete it.ans; if (it.txt) { delete it.txt.pas; delete it.txt.pk; delete it.txt.brs; } return { b: "g", it: it, ans: an }; });
          if (!G.length) return say("넣을 문항을 골라 주세요."); if (qs().length + G.length > 20) return say("질문은 20개까지예요."); say("");
          var at = i; while (B[at + 1] && (B[at + 1].b === "g" || B[at + 1].f === "e")) at++;
          B.splice.apply(B, [at + 1, 0].concat(G)); AT = at + G.length; paint(); };
      }).catch(function () { if (e.isConnected) e.innerHTML = "<small>문항을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.</small>"; });
    }
    /* 기출 지문 불러오기 — 시험을 고르고 지문을 고른다 */
    function pick(i) {
      var e = box.querySelector('[data-bp="' + i + '"]'); if (!e) return; e.innerHTML = "<small>기출 지문 목록을 받는 중…</small>";
      KMA.snBank().then(function (S) {
        if (!e.isConnected) return; var X = [], G = {};
        S.items.forEach(function (x) { if (!x.pk || !S.pas[x.pk]) return; var y = x.i.split("||")[0]; if (!G[y]) { G[y] = { n: x.it.title.replace(/ (독서|문학|화법|작문|언어|문법|매체|화법과 작문|언어와 매체|국어).*$/, ""), p: [], s: {} }; X.push(y); } if (!G[y].s[x.pk]) { G[y].s[x.pk] = 1; G[y].p.push([x.pk, x.a, x.s]); } });
        X.sort().reverse();
        e.innerHTML = '<select aria-label="시험">' + X.map(function (y) { return '<option value="' + esc(y) + '">' + esc(G[y].n) + "</option>"; }).join("") + '</select><select aria-label="지문"></select><button class="qbtn sm pri" type="button">넣기</button>';
        var s = e.querySelectorAll("select"), f = function () { s[1].innerHTML = G[s[0].value].p.map(function (p) { return '<option value="' + esc(p[0]) + '">' + esc(p[1] + " · " + p[2]) + "</option>"; }).join(""); };
        s[0].onchange = f; f(); s[0].focus();
        e.querySelector("button").onclick = function () { var pk = s[1].value, m = window.ASG_SN_MARK, br = m && m.b && m.b[pk], it = S.items.filter(function (x) { return x.pk === pk; })[0].it;
          B[i] = { b: "t", pk: pk, x: KMA.snPas(pk, S.pas[pk]), src: it.src.replace(/ \d+번 ·/, " ·") }; if (br) B[i].brs = br.map(function (r) { return r.join("|"); }); paint(); };
      }).catch(function () { if (e.isConnected) e.innerHTML = "<small>기출 지문을 불러오지 못했어요.</small> " + '<button class="qbtn sm" type="button">직접 붙여 넣기</button>'; var b = e.querySelector("button"); if (b) b.onclick = function () { B[i].own = 1; paint(); }; });
    }
    /* 쌓은 칸 → asg 의 blk·items·files. see 는 미리보기(파일이 아직 올라가지 않음) */
    function pack(see, up) {
      var items = [], files = [], blk = [], bad = "", u = 0, key = {};
      B.forEach(function (b) {
        var x = String(b.x || "").trim();
        if (b.b === "g") { items.push(b.it); if (b.ans) key[b.it.k] = b.ans; blk.push({ b: "q", k: b.it.k }); }
        else if (b.b === "q") {
          var n = items.length + 1, t = b.t.trim(), ch = b.f === "c" ? b.c.split("\n").map(function (v) { return v.trim().slice(0, 200); }).filter(function (v, j, l) { return v && l.indexOf(v) === j; }).slice(0, 20) : [];
          if (!t) bad = bad || n + "번 물음을 적어 주세요."; else if (b.f === "c" && ch.length < 2) bad = bad || n + "번에서 고를 것을 두 개 이상 적어 주세요.";
          items.push({ k: "seo:form:" + n, a: "", title: t, topic: "", src: "", nc: 0, q: [], p: null, gm: null, txt: null, ft: b.f, ch: ch }); blk.push({ b: "q", k: "seo:form:" + n });
        } else if (b.b === "f") { if (!b.f) return; var f = b.f.id ? b.f : see ? { id: "new" + files.length, name: b.f.name, size: b.f.size, n: 0 } : (up || [])[u++]; if (f) { files.push(f); blk.push({ b: "f", id: f.id }); } }
        else if (x) { var o = { b: b.b, x: b.b === "t" ? b.x.slice(0, 9000) : x.slice(0, 4000) }; if (b.b === "t") { o.src = String(b.src || "").trim().slice(0, 160); if (b.brs) o.brs = b.brs.slice(0, 10); if (b.pk) o.pk = b.pk; } blk.push(o); }
      });
      if (!bad && items.some(function (i) { return i.ft === "e"; }) && !blk.some(function (b) { return b.b === "t"; })) bad = "근거 고르기 질문에는 지문이 하나 이상 있어야 해요.";
      return { items: items, files: files, blk: blk, bad: bad, key: key };
    }
    COPY = null;   /* 다음에 여는 만들기 화면에 옛 내용이 남지 않게 */
    paint(); $("cT").focus(); if (KMA.thBind) KMA.thBind("cTh");
    $("cSee").onclick = function () { SEE = !SEE; paint(); };
    $("cFi").onchange = function () {
      var bad = "", at = AT;
      [].forEach.call(this.files, function (f) {
        var F = fs();
        if (F.length >= 5) bad = "첨부파일은 5개까지예요."; else if (f.size > 10485760) bad = f.name + " — 한 파일 10MB까지예요."; else if (F.reduce(function (t, x) { return t + (+x.size || 0); }, 0) + f.size > 20971520) bad = f.name + " — 첨부파일은 모두 합쳐 20MB까지예요."; else if (!f.size) bad = f.name + " — 빈 파일이에요.";
        else if (B[at] && B[at].b === "f" && !B[at].f) B[at].f = f; else B.splice(++at, 0, { b: "f", f: f });
      });
      AT = at; this.value = ""; say(bad); paint();
    };
    $("cX").onclick = function () { go("#"); };
    $("cF").onsubmit = function (e) {
      e.preventDefault();
      var cls = $("cC").value, due = $("cD").value, P = pack(true), bad = P.bad;
      if (!P.blk.length) bad = "내용이나 질문을 하나 이상 넣어 주세요.";
      if (due && due < dayOf()) bad = "기한은 오늘이나 그 뒤로 정해 주세요.";
      if (!cls) bad = "학생 현황에서 학급을 먼저 만들어 주세요.";
      if (!$("cT").value.trim()) bad = "방 이름을 적어 주세요.";
      if (bad) return say(bad);
      var id = "s" + Date.now(), b = $("cGo"), up = [], k = 0, FN = fs().filter(function (f) { return !f.id; }); b.disabled = true; say("");
      /* 새 파일을 하나씩 올린 뒤 과제를 쓴다. 다시 내기(COPY)에서 남긴 파일은 같은 조각을 함께 쓴다 */
      var p = KP;
      FN.forEach(function (f) { p = p.then(function () { k++; return KMA.fileUp(f, function (r) { say("첨부파일 올리는 중… " + k + "/" + FN.length + " (" + Math.round(r * 100) + "%)"); }).then(function (m) { up.push(m); }); }); });
      p.then(function () {
        var wb = DB.batch(), A = pack(false, up);
        wb.set(DB.collection("asg").doc(id), { tp: A.items.length ? (SRC ? roomOf(SRC) : tp || (A.blk.some(function (x) { return x.b === "t"; }) ? "page" : "")) : "give", title: $("cT").value.trim(), msg: $("cG").value.trim(), body: "", blk: A.blk, files: A.files, due: due, dl: (function (m) { return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], 23, 59, 59, 999) - 9 * 3600000 : 0; })(/^(\d{4})-(\d{2})-(\d{2})$/.exec(due || "")), cls: cls, items: A.items, created: Date.now(), by: UID, byId: KMA.user() || "", kind: "form", theme: (($("cTh").value || "") === "__new" ? "" : $("cTh").value || "").trim().slice(0, 20) || "과제방" });
        wb.set(DB.collection("asgKey").doc(id), { key: A.key });
        return wb.commit();
      }).then(load).then(function () { go("#f=" + id); }).catch(function (e) { b.disabled = false; up.forEach(function (m) { KMA.fileDel(m); }); say((e && e.message && !e.code ? e.message : "내지 못했습니다.") + " 잠시 뒤 다시 눌러 주세요."); });
    };
  }

  /* ---------- 제출물 보기 ----------
   * v208: 표 · 담벼락 · 한 명씩. 담벼락은 선생님이 '학급에 공개'를 눌러야 학생에게 보인다.
   *   asgKey/_g_{과제}.wl = { on, nm(이름 보이기), ok:{학생: 공개한 글의 낸 때}, no:{학생:1(뺀 글)} } — 선생님만 읽는다
   *   walls/{과제} = { posts:[{w 이름(이름 보이기일 때만), a:[물음 차례대로 답]}], t:[물음], at } — 그 학급에서 과제를 낸 학생만 읽는다. 학생 uid·아이디는 적지 않는다
   *   공개한 뒤 새로 들어온 글은 선생님이 다시 누를 때까지 공개되지 않는다 */
  var SITE = "https://korean-exam-teacher.github.io/suneung-korean/";
  function qrLib() {
    return window.qrcode ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"; s.onload = ok; s.onerror = function () { s.remove(); no(new Error("load")); }; document.head.appendChild(s); });
  }
  function qrShow(a) {
    var u = SITE + "#asg=" + a.id, d = $("cv"); if (d) d.remove();
    d = document.createElement("dialog"); d.id = "cv"; d.className = "cv qr"; document.body.appendChild(d);
    d.innerHTML = '<div class="in"><h2>' + esc(a.title) + '</h2><p class="qw">로그인한 학생에게 이 과제가 바로 열려요.</p><div class="qrb">QR을 만드는 중…</div><p class="qru">' + esc(u) + '</p><button class="qbtn" type="button">닫기</button></div>';
    d.querySelector("button").onclick = function () { d.close(); };
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.showModal();
    qrLib().then(function () { var q = window.qrcode(0, "M"); q.addData(u); q.make(); d.querySelector(".qrb").innerHTML = q.createSvgTag({ cellSize: 8, margin: 32, scalable: true }); })
      .catch(function () { d.querySelector(".qrb").textContent = "QR을 만들지 못했습니다. 아래 주소를 알려 주세요."; });
  }
  /* v208: 처음 낸 글과 고쳐 낸 글의 다른 곳 — 어절 단위로 견준다. [빠진 곳을 표시한 처음 글, 더한 곳을 표시한 고친 글] */
  function diff(o, n) {
    var A = o.split(/(\s+)/), B = n.split(/(\s+)/), W = B.length + 1, T = new Uint16Array((A.length + 1) * W), i, j, x = "", y = "";
    for (i = A.length - 1; i >= 0; i--) for (j = B.length - 1; j >= 0; j--) T[i * W + j] = A[i] === B[j] ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
    var m = function (t, s) { return s.trim() ? "<" + t + ">" + esc(s) + "</" + t + ">" : esc(s); };
    for (i = j = 0; i < A.length || j < B.length;) {
      if (i < A.length && j < B.length && A[i] === B[j]) { x += esc(A[i++]); y += esc(B[j++]); }
      else if (j >= B.length || (i < A.length && T[(i + 1) * W + j] >= T[i * W + j + 1])) x += m("del", A[i++]); else y += m("ins", B[j++]);
    }
    return [x.replace(/<\/del>(\s+)<del>/g, "$1"), y.replace(/<\/ins>(\s+)<ins>/g, "$1")];
  }
  function hash(t) { for (var h = 7, i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h; }

  function table(a) {
    var ST = null, SUBS = {}, SEEN = null, FILT = "all", ERR = false, VW = "tb", PICK = "", WL = {}, LAST = null, WQ = Promise.resolve(), READY = false, GOT = false, RT = {}, MEMO = {}, ONEK = "", KEY = {}, EV = {}, EVK = "", EVP = null;
    var TI = a.items.filter(function (i) { return !i.nc; }), EI = a.items.filter(function (i) { return i.ft === "e"; });   /* TI 글로 답하는 물음, EI 근거 고르기 */
    var mine = ADM || a.by === UID, here = function () { return location.hash === "#f=" + a.id; };
    M.innerHTML = '<div class="qp-h"><div><h1>' + esc(a.title) + '</h1><span class="qw">' + esc(a.cls) + (a.due ? " · " + esc(a.due) + "까지" : "") + '</span></div><span class="cb"><button class="qbtn" type="button" id="cQr">QR 띄우기</button><button class="qbtn" type="button" id="cX">목록</button></span></div>' +
      (a.blk && a.blk.some(function (b) { return b.b !== "q"; }) ? '<details class="cbd"><summary>과제 내용</summary><div class="bsee">' + KMA.blkH(a, null) + "</div></details>" : a.body || (a.files || []).length ? '<details class="cbd"><summary>과제 내용' + ((a.files || []).length ? " · 첨부 " + a.files.length + "개" : "") + "</summary>" + (a.body ? '<p class="qx">' + esc(a.body) + "</p>" : "") + (a.files || []).map(function (f, i) { return '<button type="button" class="qbtn sm" data-kf="' + i + '">' + esc(f.name) + "</button>"; }).join(" ") + "</details>" : "") +
      '<div class="cs" id="cS"></div><div class="cb tools">' + (a.items.length ? '<span class="sg" id="cVw" role="group" aria-label="보는 방식"></span>' : "") + '<span id="cFl" class="cb"></span><span class="sp"></span>' +
      '<details class="mo"><summary class="qbtn sm">더 보기</summary><div><button type="button" id="cCp">시트에 붙일 표 복사</button><button type="button" id="cCsv">엑셀 파일로 받기</button><button type="button" id="cRe">다른 학급에 내기</button>' + (mine ? '<button type="button" id="cDel">과제방 지우기</button>' : "") + "</div></details></div>" +
      '<p class="qmsg" id="cM" role="alert"></p><div id="cB"><p class="qb-e">불러오는 중…</p></div>';
    $("cX").onclick = function () { go("#"); };
    $("cQr").onclick = function () { qrShow(a); };
    M.querySelectorAll("[data-kf]").forEach(function (b) { b.onclick = function () { b.disabled = true; KMA.fileSave(a.files[+b.dataset.kf]).catch(function () { say("파일을 받지 못했습니다."); }).then(function () { b.disabled = false; }); }; });
    $("cRe").onclick = function () { COPY = a; go("#new"); };
    function say(t) { var m = $("cM"); if (m) m.textContent = t; }
    function has(u) { return Object.prototype.hasOwnProperty.call(SUBS, u); }
    /* 학급에서 나간 학생이 낸 것도 버리지 않고 보인다 */
    function rows() {
      var l = ST.filter(function (s) { return inC(s.cls, a.cls) || has(s.uid); }), k = {}; l.forEach(function (s) { k[s.uid] = 1; });
      return l.concat(Object.keys(SUBS).filter(function (u) { return !k[u]; }).map(function (u) { return { uid: u, id: SUBS[u].id || "", name: "", cls: "" }; }));
    }
    /* v208: 돌려주기 — asgKey/_g_{과제}.r{학생:[{at 낸 때, ans 그때 글, fb 의견, rat 돌려준 때, c:1 의견만}]} (선생님만), 학생에게는 users.rt.{과제}{fb, at, ans, c} */
    function back(u) { return (RT[u] || []).filter(function (x) { return !x.c; }); }
    function sent(u) { return !has(u) && back(u).length > 0; }
    function done() { return rows().filter(function (s) { return has(s.uid); }); }
    function shown() { return rows().filter(function (s) { return FILT === "all" || (FILT === "in") === has(s.uid); }); }
    function val(s, it) { var v = ((SUBS[s.uid] || {}).ans || {})[it.k]; return v == null ? "" : String(v); }
    function pic(s, it) { var v = +val(s, it), k = KEY[it.k]; return v ? CIR[v] + (k ? (v === k ? " <small>맞음</small>" : ' <small class="no">틀림</small>') : "") : ""; }   /* 기출 문항의 답 */
    function paint() {
      if (!ST || !here()) return;
      var R = rows(), n = done().length, lt = R.filter(function (s) { return late(a, SUBS[s.uid]); }).length, bk = R.filter(function (s) { return sent(s.uid); }).length;
      $("cS").innerHTML = "<div><small>제출</small><b>" + n + " / " + R.length + "</b></div>" + (bk ? "<div><small>돌려줌</small><b>" + bk + "</b></div>" : "") + (lt ? "<div><small>늦게 냄</small><b>" + lt + "</b></div>" : "") + '<span class="live' + (ERR ? " off" : "") + '">' + (ERR ? "연결 끊김" : "실시간") + "</span>";
      if ($("cVw")) {
        $("cVw").innerHTML = [["tb", "표"]].concat(TI.length ? [["wl", "담벼락"]] : [], [["one", "한 명씩"]], EI.length ? [["ev", "근거"]] : []).map(function (x) { return '<button type="button" data-v="' + x[0] + '" aria-pressed="' + (VW === x[0]) + '"' + (VW === x[0] ? ' class="on"' : "") + ">" + x[1] + "</button>"; }).join("");
        $("cVw").querySelectorAll("button").forEach(function (b) { b.onclick = function () { if (EVP) { EVP(); EVP = null; } VW = b.dataset.v; say(""); paint(); var f = $("cVw").querySelector(".on"); if (f) f.focus(); }; });
      }
      $("cFl").innerHTML = VW !== "tb" ? "" : [["all", "전체"], ["in", "낸 학생"], ["no", "아직"]].map(function (x) { return '<button type="button" class="qbtn sm' + (FILT === x[0] ? " pri" : "") + '" data-v="' + x[0] + '" aria-pressed="' + (FILT === x[0]) + '">' + x[1] + "</button>"; }).join("");
      $("cFl").querySelectorAll("button").forEach(function (b) { b.onclick = function () { FILT = b.dataset.v; paint(); }; });
      if (VW === "wl") wall(); else if (VW === "one") one(); else if (VW === "ev") evi(); else tbl(R);
      SEEN = {}; Object.keys(SUBS).forEach(function (u) { SEEN[u] = 1; });
    }
    function tbl(R) {
      var L = shown(), box = $("cB"), old = box.querySelector(".ct"), sx = old ? old.scrollLeft : 0, sy = old ? old.scrollTop : 0;
      box.innerHTML = '<div class="ct">' + (!L.length ? '<p class="qb-e">' + (R.length ? "해당하는 학생이 없습니다." : "이 학급에 학생이 없습니다.") + "</p>" :
        "<table><thead><tr><th>이름</th><th>낸 때</th>" + a.items.map(function (i) { return "<th>" + esc(i.nc ? i.title.replace(/^.* (?=\S+ \d+번$)/, "") : i.title) + "</th>"; }).join("") + "</tr></thead><tbody>" + L.map(function (s) {
          var x = SUBS[s.uid], c = !has(s.uid) ? "no" : SEEN && !SEEN[s.uid] ? "new" : "", bk = sent(s.uid), tap = (c !== "no" || bk) && a.items.length;
          return '<tr data-u="' + esc(s.uid) + '" class="' + c + '"' + (tap ? ' tabindex="0"' : "") + "><td>" + esc(s.name || s.id) + (s.name ? "<small>" + esc(s.id) + "</small>" : "") + "</td><td>" +
            (x ? when(x.at) + (late(a, x) ? ' <span class="qc late">늦게 냄</span>' : "") + (back(s.uid).length ? ' <span class="qc">고쳐 냄</span>' : "") : bk ? '<span class="qc">돌려줌</span>' : "아직") + "</td>" + a.items.map(function (i) { return '<td class="a"><span>' + (i.nc ? pic(s, i) : link(val(s, i))) + "</span></td>"; }).join("") + "</tr>";
        }).join("") + "</tbody></table>") + "</div>";
      var ct = box.querySelector(".ct"); ct.scrollLeft = sx; ct.scrollTop = sy;
      box.querySelectorAll("tr[tabindex]").forEach(function (t) {
        var f = function (e) { if (!e.target.closest("a")) { PICK = t.dataset.u; VW = "one"; paint(); } };
        t.onclick = f; t.onkeydown = function (e) { if (e.key === "Enter") f(e); };
      });
    }

    /* ---- 담벼락 ---- */
    function okd(u) { return !!(WL.ok && WL.ok[u] && WL.ok[u] === SUBS[u].at); }
    function out(u) { return !!(WL.no && WL.no[u]); }
    function txt(s) { return TI.map(function (i) { return val(s, i).trim(); }); }
    function posts() {
      var l = done().filter(function (s) { return okd(s.uid) && !out(s.uid) && txt(s).some(Boolean); }).map(function (s) { var p = { a: txt(s) }; if (WL.nm) p.w = s.name || "이름 없음"; return p; });
      return WL.nm ? l : l.sort(function (x, y) { return hash(x.a.join()) - hash(y.a.join()); });   /* 이름을 가리면 이름 차례로 누군지 알 수 없게 섞는다 */
    }
    /* 공개 상태를 적는다. 바뀐 것이 없으면 쓰지 않는다 */
    function sync(force) {
      if (!mine || !READY || !GOT || !ST) return;
      var P = WL.on ? posts() : null, now = JSON.stringify(P); if (!force && now === LAST) return;
      var prev = LAST; LAST = now; var keep = JSON.parse(JSON.stringify(WL));
      WQ = WQ.then(function () {
        var wb = DB.batch(), w = DB.collection("walls").doc(a.id);
        if (P) wb.set(w, { posts: P, t: TI.map(function (i) { return i.title; }), at: Date.now() }); else wb.delete(w);
        wb.set(DB.collection("asgKey").doc("_g_" + a.id), { wl: keep }, { mergeFields: ["wl"] });
        wb.update(DB.collection("asg").doc(a.id), { wall: P ? 1 : 0 });
        return wb.commit().then(function () { a.wall = P ? 1 : 0; });
      }).catch(function () { LAST = prev; say("담벼락을 저장하지 못했습니다. 새로 고친 뒤 다시 눌러 주세요."); });
    }
    function approve() { WL.ok = {}; done().forEach(function (s) { if (!out(s.uid)) WL.ok[s.uid] = SUBS[s.uid].at; }); }
    function wall() {
      var D = done().filter(function (s) { return txt(s).some(Boolean); }), wait = D.filter(function (s) { return !out(s.uid) && !okd(s.uid); }).length, pub = D.filter(function (s) { return !out(s.uid) && okd(s.uid); }).length;
      $("cB").innerHTML = '<div class="wb">' + '<label><input type="checkbox" id="wN"' + (WL.nm ? " checked" : "") + (mine ? "" : " disabled") + '> 이름 보이기</label><span class="sp"></span>' +
        (!mine ? '<span class="qw">공개는 과제를 낸 선생님만 할 수 있어요.</span>' : !READY ? "" : WL.on ? '<span class="won">학급에 ' + pub + '개 공개 중</span>' + (wait ? '<button class="qbtn sm pri" type="button" id="wA">새 글 ' + wait + '개도 공개</button>' : "") + '<button class="qbtn sm" type="button" id="wF">공개 끄기</button>' :
          '<span class="qw">지금은 선생님만 보여요.</span><button class="qbtn sm pri" type="button" id="wO"' + (D.length ? "" : " disabled") + ">학급에 공개</button>") + "</div>" +
        (D.length ? '<div class="wl">' + D.map(function (s) {
          var u = s.uid, x = out(u);
          return '<article class="' + (x ? "x" : SEEN && !SEEN[u] ? "new" : "") + '">' + TI.map(function (i) { var v = val(s, i).trim(); return v ? (TI.length > 1 ? "<h3>" + esc(i.title) + "</h3>" : "") + '<p class="qx">' + link(v) + "</p>" : ""; }).join("") +
            "<footer><b>" + (WL.nm ? esc(s.name || s.id) : "") + "</b>" + (mine ? (WL.on && !x && !okd(u) ? '<span class="qc">공개 전</span>' : "") + '<button class="qlk" type="button" data-w="' + esc(u) + '">' + (x ? "다시 넣기" : "빼기") + "</button>" : "") + "</footer></article>";
        }).join("") + "</div>" : '<p class="qb-e">아직 낸 글이 없습니다.</p>');
      if (KMA.cut) KMA.cut($("cB"), ".wl .qx");
      if (!mine) return;
      $("wN").onchange = function () { WL.nm = this.checked ? 1 : 0; sync(true); wall(); $("wN").focus(); };
      if ($("wO")) $("wO").onclick = function () { WL.on = 1; approve(); sync(true); wall(); };
      if ($("wA")) $("wA").onclick = function () { approve(); sync(true); wall(); };
      if ($("wF")) $("wF").onclick = function () { WL.on = 0; WL.ok = {}; sync(true); wall(); };
      $("cB").querySelectorAll("[data-w]").forEach(function (b) { b.onclick = function () {
        var u = b.dataset.w; WL.no = WL.no || {}; WL.ok = WL.ok || {};
        if (out(u)) { delete WL.no[u]; if (WL.on) WL.ok[u] = SUBS[u].at; } else { WL.no[u] = 1; delete WL.ok[u]; }
        sync(true); wall(); }; });
    }

    /* ---- 근거 ---- 학생이 고른 구절을 지문 위에 겹쳐 보인다. 기준 구절은 선생님이 정한다(asgKey/_g_.ev) */
    function evi() {
      if (EVP) return;   /* 기준을 고르는 동안에는 다시 그리지 않는다 */
      var it = EI.filter(function (i) { return i.k === EVK; })[0] || EI[0], k = it.k, at = function (s) { return ((SUBS[s.uid] || {}).ans || {})[k + "@"] || ""; };
      var D = done().filter(at), std = EV[k], pv = a.items[a.items.indexOf(it) - 1], g = pv && pv.nc && KEY[pv.k] ? pv : null, G = {}, O = [];
      D.forEach(function (s) { var v = at(s); if (!G[v]) { G[v] = []; O.push(v); } G[v].push(s); }); O.sort(function (x, y) { return G[y].length - G[x].length; });
      var nm = function (l) { return l.map(function (s) { return esc(s.name || s.id); }).join(", "); }, hit = D.filter(function (s) { return KMA.wdHit(at(s), std); }), odd = g ? D.filter(function (s) { return +val(s, g) === KEY[g.k] && !KMA.wdHit(at(s), std); }) : [];
      $("cB").innerHTML = '<div class="wb">' + (EI.length > 1 ? '<select id="eS" aria-label="물음">' + EI.map(function (i) { return '<option value="' + esc(i.k) + '"' + (i === it ? " selected" : "") + ">" + (a.items.indexOf(i) + 1) + ". " + esc(i.title) + "</option>"; }).join("") + "</select>" : "<b>" + esc(it.title) + "</b>") + '<span class="qw">' + D.length + '명이 골랐어요. 색이 진할수록 많이 고른 곳이에요.</span><span class="sp"></span>' +
        (mine && READY ? '<button class="qbtn sm" type="button" id="eP">' + (std ? "기준 구절 바꾸기" : "기준 구절 정하기") + "</button>" : "") + '</div><div class="evw"><div class="bsee" id="eT">' + KMA.blkH({ blk: (a.blk || []).filter(function (b) { return b.b === "t"; }) }, null) + '</div><div class="evl" id="eL"></div></div>';
      var T = $("eT"), C = {}, mx = 1; KMA.wdWrap(T);
      D.forEach(function (s) { KMA.wdMark(T, at(s), "h").forEach(function (e) { var w = e.dataset.wi; C[w] = (C[w] || 0) + 1; mx = Math.max(mx, C[w]); }); });
      T.querySelectorAll(".wd.h").forEach(function (e) { var n = C[e.dataset.wi]; e.style.background = "rgba(255,196,0," + (0.18 + 0.62 * n / mx).toFixed(2) + ")"; e.title = n + "명"; }); if (std) KMA.wdMark(T, std, "std");
      function list(w) {
        var L = w ? O.filter(function (v) { return KMA.wdHit(v, w); }) : O;
        $("eL").innerHTML = (std ? '<p class="es"><b>기준과 겹침 ' + hit.length + "명</b>, 다른 곳 " + (D.length - hit.length) + '명</p><p class="qw">밑줄 친 곳이 기준이에요. 한 낱말이라도 겹치면 같은 곳으로 셉니다.</p>' + (odd.length ? '<p class="eo"><b>답은 맞고 근거가 다른 학생</b><br>' + nm(odd) + "</p>" : "") : mine && READY && D.length ? '<p class="qw">기준 구절을 정하면 근거가 다른 학생을 찾아 드려요.</p>' : "") +
          (w ? '<p><button class="qlk" type="button" id="eA">모두 보기</button></p>' : "") + (L.length ? "<ul>" + L.map(function (v) { return "<li><p>“" + esc(val(G[v][0], it)) + "”</p><small>" + G[v].length + "명 · " + nm(G[v]) + (std ? (KMA.wdHit(v, std) ? " · 기준과 겹침" : " · 다른 곳") : "") + "</small></li>"; }).join("") + "</ul>" : '<p class="qb-e sm">아직 고른 학생이 없습니다.</p>');
        if ($("eA")) $("eA").onclick = function () { list(); };
      }
      list(); T.onclick = function (e) { var w = !EVP && e.target.closest(".wd.h"); if (w) { var p = w.dataset.wi.split(","); list(p[0] + "," + p[1] + "," + p[1]); } };
      if ($("eS")) $("eS").onchange = function () { EVK = this.value; evi(); $("eS").focus(); };
      if ($("eP")) $("eP").onclick = function () {
        var P = "", end = function () { EVP(); EVP = null; paint(); }; T.querySelectorAll(".wd").forEach(function (e) { e.style.background = ""; e.classList.remove("std"); }); T.classList.add("wds");
        $("eL").innerHTML = '<p>지문에서 첫 낱말과 끝 낱말을 차례로 누르거나 끌어서 골라 주세요.</p><p id="eQ" role="status"></p><div class="cb"><button class="qbtn sm pri" type="button" id="eO" disabled>기준으로 정하기</button>' + (std ? '<button class="qbtn sm" type="button" id="eD">기준 지우기</button>' : "") + '<button class="qbtn sm" type="button" id="eX">그만두기</button></div>';
        this.disabled = true; EVP = function () {}; EVP = KMA.wdPick(T, std || "", function (v, t) { P = v; $("eQ").textContent = "“" + t + "”"; $("eO").disabled = !t; });
        var save = function (v) { var o = {}; o[k] = v || FV.delete(); say(""); DB.collection("asgKey").doc("_g_" + a.id).set({ ev: o }, { merge: true }).then(function () { if (v) EV[k] = v; else delete EV[k]; if (here() && EVP) end(); }).catch(function () { say("저장하지 못했습니다. 다시 눌러 주세요."); }); };
        $("eO").onclick = function () { save(P); }; if ($("eD")) $("eD").onclick = function () { save(""); }; $("eX").onclick = end;
      };
    }

    /* ---- 한 명씩 ---- */
    function one(force) {
      var L = rows().filter(function (s) { return has(s.uid) || sent(s.uid); }), i = L.map(function (s) { return s.uid; }).indexOf(PICK); if (i < 0) i = 0;
      var s = L[i], box = $("cB"); if (!s) { box.innerHTML = '<p class="qb-e">아직 낸 학생이 없습니다.</p>'; return; }
      var u = PICK = s.uid, x = SUBS[u], B = back(u), old = B[B.length - 1], H = RT[u] || [], last = H[H.length - 1], key = JSON.stringify([u, x, H]);
      if (!force && key === ONEK && document.activeElement && document.activeElement.id === "oF") return;   /* 의견을 쓰는 동안 다른 학생이 내도 다시 그리지 않는다 */
      ONEK = key;
      var shut = a.dl && Date.now() > a.dl, dr = MEMO[u] != null ? MEMO[u] : last && last.c && x && last.at === x.at ? last.fb : "";
      var fbs = H.filter(function (r) { return r.fb && !(r.c && x && r.at === x.at); });
      box.innerHTML = '<div class="on1' + (x && old ? " two" : "") + '"><div class="cb"><button class="qbtn sm" type="button" data-g="-1"' + (i ? "" : " disabled") + '>이전</button><select id="oS" aria-label="학생">' + L.map(function (r) { return '<option value="' + esc(r.uid) + '"' + (r.uid === u ? " selected" : "") + ">" + esc(r.name || r.id) + (sent(r.uid) ? " (돌려줌)" : "") + "</option>"; }).join("") + '</select><button class="qbtn sm" type="button" data-g="1"' + (i < L.length - 1 ? "" : " disabled") + '>다음</button><span class="qw">' + (i + 1) + " / " + L.length + " · " + (x ? when(x.at) : when(old.rat) + " 돌려줌, 학생이 고치는 중") + "</span>" + (late(a, x) ? '<span class="qc late">늦게 냄</span>' : "") + "</div>" +
        fbs.map(function (r) { return '<div class="ofb"><small>돌려주며 쓴 의견 · ' + when(r.rat) + '</small><p class="qx">' + esc(r.fb) + "</p></div>"; }).join("") +
        a.items.map(function (it) {
          if (it.nc) return "<h3>" + esc((it.txt && it.txt.ask) || it.title) + '</h3><p class="qx">' + (x ? pic(s, it) || "–" : "–") + (KEY[it.k] ? ' <small class="qw">정답 ' + CIR[KEY[it.k]] + "</small>" : "") + "</p>";
          var n = val(s, it), o = old ? String((old.ans || {})[it.k] || "") : "";
          if (!x) return "<h3>" + esc(it.title) + '</h3><p class="qx">' + (link(o) || "–") + "</p>";
          if (!old) return "<h3>" + esc(it.title) + '</h3><p class="qx">' + (link(n) || "–") + "</p>";
          if (o === n) return "<h3>" + esc(it.title) + ' <span class="qw">바뀌지 않음</span></h3><p class="qx">' + (link(n) || "–") + "</p>";
          var D = it.ft === "u" || it.ft === "c" || it.ft === "e" ? [link(o), link(n)] : diff(o, n);
          return "<h3>" + esc(it.title) + '</h3><div class="df"><div><small>처음 낸 글 · ' + when(old.at) + '</small><p class="qx">' + (D[0] || "–") + '</p></div><div><small>고쳐 낸 글 · ' + when(x.at) + '</small><p class="qx">' + (D[1] || "–") + "</p></div></div>";
        }).join("") +
        (mine && x && READY ? '<div class="fbw"><label for="oF">학생에게 줄 의견</label><textarea id="oF" maxlength="1000" placeholder="잘한 점과 고칠 점을 적어 주세요">' + esc(dr) + '</textarea><div class="cb"><button class="qbtn pri" type="button" id="oR"' + (shut ? " disabled" : "") + '>의견 달아 돌려주기</button><button class="qbtn" type="button" id="oC">의견만 보내기</button></div><p class="qw">' +
          (shut ? "마감이 지나 학생이 고쳐 낼 수 없어요. 돌려주려면 과제 목록의 ‘고치기’에서 마감일을 늘려 주세요." : "돌려주면 학생이 쓴 글을 이어서 고쳐 다시 내요. 처음 낸 글은 그대로 남아요.") + "</p></div>" : "") +
        (mine && x ? '<p class="re"><button class="qlk" type="button" id="cvR">글을 지우고 처음부터 다시 내게 하기</button></p>' : "") + "</div>";
      box.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { PICK = L[i + +b.dataset.g].uid; say(""); one(true); var f = $("cB").querySelector('[data-g="' + b.dataset.g + '"]'); if (f) f.focus(); }; });
      $("oS").onchange = function () { PICK = this.value; say(""); one(true); $("oS").focus(); };
      if ($("oF")) $("oF").oninput = function () { MEMO[u] = this.value; };
      function give(only) {
        var fb = $("oF").value.trim(); if (!fb) { say("의견을 적어 주세요."); $("oF").focus(); return; }
        $("oR").disabled = $("oC").disabled = true; say("보내는 중…");
        var now = Date.now(), G = {}, o = {}, p = {}, e = only ? { at: x.at, fb: fb, rat: now, c: 1 } : { at: x.at, ans: x.ans || {}, fb: fb, rat: now };
        G[u] = H.filter(function (r) { return !(r.c && r.at === x.at); }).slice(-2).concat([e]);
        var wb = DB.batch(); wb.set(DB.collection("asgKey").doc("_g_" + a.id), { r: G }, { merge: true });
        p["rt." + a.id] = only ? { fb: fb, at: now, c: 1 } : { fb: fb, at: now, ans: x.ans || {} };
        if (!only) { p["sub." + a.id] = FV.delete(); o[u] = FV.delete(); wb.update(DB.collection("subs").doc(a.id), o); }
        wb.update(DB.collection("users").doc(u), p);
        var was = RT[u]; RT[u] = G[u];   /* 듣고 있는 표가 먼저 바뀌므로 미리 적어 둔다 */
        wb.commit().then(function () { delete MEMO[u]; say(only ? (s.name || s.id) + " 학생에게 의견을 보냈습니다." : (s.name || s.id) + " 학생에게 돌려주었습니다."); if (here() && VW === "one") paint(); if (here() && VW === "one") one(true); })
          .catch(function () { RT[u] = was; say("보내지 못했습니다. 다시 눌러 주세요."); if (here() && VW === "one") one(true); });
      }
      if ($("oR")) { $("oR").onclick = function () { give(false); }; $("oC").onclick = function () { give(true); }; }
      if ($("cvR")) $("cvR").onclick = function () {
        var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "정말 지우기"; return; }
        b.disabled = true; var wb = DB.batch(), o = {}, p = {}; o[u] = FV.delete(); p["sub." + a.id] = FV.delete(); p["rt." + a.id] = FV.delete(); var g = {}; g[u] = FV.delete();
        wb.update(DB.collection("subs").doc(a.id), o); wb.update(DB.collection("users").doc(u), p); wb.set(DB.collection("asgKey").doc("_g_" + a.id), { r: g }, { merge: true });
        delete RT[u]; delete MEMO[u];
        wb.commit().catch(function () { b.disabled = false; say("바꾸지 못했습니다. 다시 눌러 주세요."); });
      };
    }

    /* 표 계산 프로그램이 글을 수식으로 읽지 않게 = + - @ 앞에 작은따옴표 */
    function grid() {
      return [["이름", "아이디", "낸 때", "늦게 냄"].concat(a.items.map(function (i) { return i.title; }))].concat(shown().map(function (s) {
        var x = SUBS[s.uid]; return [s.name, s.id, x ? full(x.at) : "", late(a, x) ? "늦음" : ""].concat(a.items.map(function (i) { return val(s, i); }));
      })).map(function (r) { return r.map(function (v) { v = String(v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }); });
    }
    function q(v) { return '"' + v.replace(/"/g, '""') + '"'; }
    $("cCp").onclick = function () {
      if (!ST) return; var b = this, t = grid().map(function (r) { return r.map(function (v) { return /[\t\r\n"]/.test(v) ? q(v) : v; }).join("\t"); }).join("\n");
      navigator.clipboard.writeText(t).then(function () { b.textContent = "복사했습니다"; setTimeout(function () { b.textContent = "시트에 붙일 표 복사"; }, 2000); }).catch(function () { say("복사하지 못했습니다. ‘엑셀 파일로 받기’를 써 주세요."); });
    };
    $("cCsv").onclick = function () {
      if (!ST) return; var l = document.createElement("a"); l.href = URL.createObjectURL(new Blob(["\ufeff" + grid().map(function (r) { return r.map(q).join(","); }).join("\r\n")], { type: "text/csv" }));
      l.download = (a.title + "_" + a.cls).replace(/[\\/:*?"<>|]/g, " ") + ".csv"; l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 5000);
    };
    if ($("cDel")) $("cDel").onclick = function () {
      var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "낸 글까지 모두 지우기"; return; }
      b.disabled = true; if (STOP) { STOP(); STOP = null; }
      WQ.then(function () { return DB.collection("walls").doc(a.id).delete(); }).catch(function () {}).then(function () {
        var wb = DB.batch(); ["asg", "asgKey", "subs"].forEach(function (c) { wb.delete(DB.collection(c).doc(a.id)); }); wb.delete(DB.collection("asgKey").doc("_g_" + a.id));
        return wb.commit();
        /* 첨부파일 조각은 같은 파일을 쓰는 다른 방(다시 내기)이 없을 때만 지운다 */
      }).then(load).then(function () { var used = {}; FORMS.forEach(function (x) { (x.files || []).forEach(function (f) { used[f.id] = 1; }); }); return Promise.all((a.files || []).filter(function (f) { return !used[f.id]; }).map(KMA.fileDel)); }).then(function () { go("#"); }).catch(function () { b.disabled = false; say("지우지 못했습니다."); });
    };
    var g0 = !a.items.length ? Promise.resolve(false) : Promise.all([DB.collection("asgKey").doc("_g_" + a.id).get(), DB.collection("walls").doc(a.id).get().catch(function () { return null; }), DB.collection("asgKey").doc(a.id).get()]).then(function (x) {
      KEY = (x[2].data() || {}).key || {}; EV = (x[0].data() || {}).ev || {};
      WL = (x[0].data() || {}).wl || {}; RT = (x[0].data() || {}).r || {}; LAST = JSON.stringify(x[1] && x[1].exists ? x[1].data().posts : null); return true;
    }).catch(function () { return false; });
    students().then(function (l) {
      if (!here()) return; ST = l;
      STOP = DB.collection("subs").doc(a.id).onSnapshot(function (d) { SUBS = d.data() || {}; ERR = false; GOT = true; paint(); sync(); }, function () { ERR = true; paint(); if (here()) say("실시간 연결이 끊겼습니다. 새로 고쳐 주세요."); });
      g0.then(function (ok) { READY = ok; if (here()) { paint(); sync(); } });
    }).catch(function () { if (here()) $("cB").innerHTML = '<p class="qb-e">학생 목록을 불러오지 못했습니다. 새로 고쳐 주세요.</p>'; });
  }
  start();
})();

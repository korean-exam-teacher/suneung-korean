/* 국어의 모든 것 — 질문 게시판 (v190)
 * 첫 화면(#qbox: 최근 질문)과 board.html(#qmain: 전체)이 함께 쓴다.
 * board/{id}: {t 제목, b 내용, at 쓴 때, n 답 수, ans:[{t, by, at}]} — 로그인한 사람은 모두 읽음
 * boardBy/{id}: {uid, id, name} — 쓴 사람. 본인과 선생님만 읽음(다른 학생에게는 이름이 보이지 않는다)
 * 답은 선생님만 단다(firestore.rules). */
(function () {
  if (!window.KMA || !KMA.fbApp || !KMA.user()) return;
  var DB = null, UID = "", T = false, FV = null;
  var $ = function (i) { return document.getElementById(i); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function two(n) { return ("0" + n).slice(-2); }
  function day(t) {
    if (!t) return ""; var d = new Date(t), n = new Date();
    if (d.toDateString() === n.toDateString()) return two(d.getHours()) + ":" + two(d.getMinutes());
    return (d.getFullYear() !== n.getFullYear() ? d.getFullYear() + "." : "") + (d.getMonth() + 1) + "." + d.getDate() + ".";
  }
  function row(d) {
    var x = d.data({ serverTimestamps: "estimate" }) || {};
    return { id: d.id, t: x.t || "", b: x.b || "", n: x.n || 0, ans: x.ans || [], at: x.at && x.at.toMillis ? x.at.toMillis() : 0 };
  }
  function chip(q) { return q.n ? '<span class="qc on">답변 ' + q.n + "</span>" : '<span class="qc">답변 전</span>'; }
  function init() {
    return KMA.fbApp().then(function (app) {
      DB = app.firestore(); var u = app.auth().currentUser; if (!u) throw { code: "relogin" };
      UID = u.uid; FV = firebase.firestore.FieldValue;
    });
  }
  function why(e) { return e && e.code === "relogin" ? "다시 로그인해 주세요." : "불러오지 못했습니다. 새로 고쳐 주세요."; }

  /* ---------- 첫 화면 ---------- */
  function home(box) {
    box.innerHTML = '<div class="qb-h"><h2 id="qbH"><a href="board.html">질문 게시판</a></h2><a class="qbtn pri" href="board.html#new">질문하기</a></div><div id="qbL" class="qb-l"><p class="qb-e">불러오는 중…</p></div>';
    init().then(function () { return DB.collection("board").orderBy("at", "desc").limit(6).get(); }).then(function (s) {
      var l = []; s.forEach(function (d) { l.push(row(d)); });
      $("qbL").innerHTML = l.length ? l.slice(0, 5).map(function (q) {
        return '<a href="board.html#q=' + esc(q.id) + '"><b>' + esc(q.t) + "</b>" + chip(q) + "<small>" + day(q.at) + "</small></a>";
      }).join("") + (l.length > 5 ? '<a class="more" href="board.html">모두 보기</a>' : "") : '<p class="qb-e">첫 질문을 남겨 보세요.</p>';
    }).catch(function (e) { $("qbL").innerHTML = '<p class="qb-e">' + why(e) + "</p>"; });
  }

  /* ---------- 전체 화면 ---------- */
  var LIM = 30, MODE = "all", OPEN = "", LIST = [], MORE = false, MINE = {}, WHO = {}, STOP = null, DRAFT = {}, RUN = 0;
  function form(on) { $("qForm").hidden = !on; $("qNew").hidden = on; if (on) $("qT").focus(); }
  function page(M) {
    M.innerHTML = '<div class="qp-h"><h1>질문 게시판</h1><button class="qbtn pri" type="button" id="qNew">질문하기</button></div>' +
      '<form class="qf" id="qForm" hidden><input id="qT" maxlength="60" placeholder="제목" aria-label="제목"><textarea id="qB" maxlength="2000" placeholder="궁금한 것을 적어 주세요." aria-label="내용"></textarea>' +
      '<div class="qf-b"><small>이름은 선생님에게만 보입니다.</small><button class="qbtn" type="button" id="qNo">취소</button><button class="qbtn pri" type="submit" id="qGo">올리기</button></div><p class="qmsg" id="qM" role="alert"></p></form>' +
      '<div class="qt" id="qTabs"></div><div id="qL" class="ql"><p class="qb-e">불러오는 중…</p></div>';
    $("qNew").onclick = function () { form(true); };
    $("qNo").onclick = function () { form(false); };
    $("qForm").onsubmit = function (e) {
      e.preventDefault();
      var t = $("qT").value.trim(), b = $("qB").value.trim(), m = $("qM"), go = $("qGo");
      if (!t) { m.textContent = "제목을 적어 주세요."; return; }
      if (!DB) { m.textContent = "연결하는 중입니다. 잠시 뒤 다시 눌러 주세요."; return; }
      go.disabled = true; m.textContent = "";
      post(t, b).then(function (id) { go.disabled = false; $("qT").value = $("qB").value = ""; form(false); OPEN = id; MODE = "all"; tabs(); listen(); })
        .catch(function () { go.disabled = false; m.textContent = "올리지 못했습니다. 잠시 뒤 다시 눌러 주세요."; });
    };
    function hash() { var h = /^#q=([\w-]+)$/.exec(location.hash); if (h) OPEN = h[1]; if (location.hash === "#new") form(true); }
    hash(); window.addEventListener("hashchange", function () { hash(); listen(); });
    init().then(function () { return KMA.call("teacherPing", []); }).then(function (r) {
      T = !!(r && r.ok); if (T) return null;
      return DB.collection("boardBy").where("uid", "==", UID).get().then(function (s) { s.forEach(function (d) { MINE[d.id] = 1; }); });
    }).then(function () { tabs(); listen(); }).catch(function (e) { $("qL").innerHTML = '<p class="qb-e">' + why(e) + "</p>"; });
  }
  function post(t, b) {
    var ref = DB.collection("board").doc(), wb = DB.batch();
    return DB.collection("users").doc(UID).get().then(function (u) {
      u = u.data() || {};
      wb.set(ref, { t: t, b: b, at: FV.serverTimestamp(), n: 0, ans: [] });
      wb.set(DB.collection("boardBy").doc(ref.id), { uid: UID, id: u.id || "", name: u.name || "" });
      return wb.commit();
    }).then(function () { MINE[ref.id] = 1; return ref.id; });
  }
  function tabs() {
    $("qTabs").innerHTML = [["all", "전체"], T ? ["wait", "답변 전"] : ["mine", "내 질문"]].map(function (x) {
      return '<button type="button" data-m="' + x[0] + '"' + (MODE === x[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + ">" + x[1] + "</button>";
    }).join("");
    $("qTabs").querySelectorAll("button").forEach(function (b) { b.onclick = function () { MODE = b.dataset.m; LIM = 30; tabs(); listen(); }; });
  }
  function byTime(x, y) { return y.at - x.at; }
  /* 새 질문과 답이 바로 나타나게 듣는다. 무료 한도(하루 읽기 5만)를 아끼려고 30개씩 */
  function listen() {
    if (!DB) return;
    if (STOP) STOP(); STOP = null;
    var my = ++RUN, bad = function (e) { if (RUN === my) $("qL").innerHTML = '<p class="qb-e">' + why(e) + "</p>"; };
    if (MODE === "mine") {
      Promise.all(Object.keys(MINE).map(function (id) { return DB.collection("board").doc(id).get(); })).then(function (a) {
        if (RUN !== my) return; LIST = a.filter(function (d) { return d.exists; }).map(row).sort(byTime); MORE = false; names();
      }).catch(bad);
      return;
    }
    var q = MODE === "wait" ? DB.collection("board").where("n", "==", 0).limit(100) : DB.collection("board").orderBy("at", "desc").limit(LIM);
    STOP = q.onSnapshot(function (s) {
      if (RUN !== my) return;
      var l = []; s.forEach(function (d) { l.push(row(d)); });
      LIST = l.sort(byTime); MORE = MODE === "all" && l.length >= LIM; names();
      /* 첫 화면이나 주소로 연 옛 질문이 목록 밖이면 그 질문만 따로 받는다 */
      var id = OPEN;
      if (id && MODE === "all" && !has(id)) DB.collection("board").doc(id).get().then(function (d) { if (RUN === my && d.exists && !has(id)) { LIST.push(row(d)); names(); } }).catch(function () {});
    }, bad);
  }
  function has(id) { return LIST.some(function (x) { return x.id === id; }); }
  /* 선생님: 쓴 사람 이름 */
  function names() {
    paint(); if (!T) return;
    var need = LIST.filter(function (q) { return !(q.id in WHO); }); if (!need.length) return;
    Promise.all(need.map(function (q) {
      WHO[q.id] = "";
      return DB.collection("boardBy").doc(q.id).get().then(function (d) { var x = d.data() || {}; WHO[q.id] = x.name ? x.name + " (" + x.id + ")" : x.id || ""; }).catch(function () { delete WHO[q.id]; });
    })).then(paint);
  }
  function item(q) {
    var on = q.id === OPEN, own = !!MINE[q.id];
    var h = '<article class="qi' + (on ? " on" : "") + '"><button type="button" class="qi-h" data-o="' + esc(q.id) + '" aria-expanded="' + on + '"><b>' + esc(q.t) + "</b>" +
      (own ? '<span class="qc me">내 질문</span>' : "") + (T && WHO[q.id] ? '<span class="qw">' + esc(WHO[q.id]) + "</span>" : "") + chip(q) + "<small>" + day(q.at) + "</small></button>";
    if (!on) return h + "</article>";
    h += '<div class="qi-b">' + (q.b ? '<p class="qx">' + esc(q.b) + "</p>" : "");
    h += q.ans.map(function (a, i) {
      return '<div class="qa"><div class="qa-h"><b>' + esc(a.by || "선생님") + "</b><small>" + day(a.at) + "</small>" + (T ? '<button type="button" class="qlk" data-da="' + i + '">지우기</button>' : "") + '</div><p class="qx">' + esc(a.t) + "</p></div>";
    }).join("");
    if (T) h += '<form class="qr" data-r><textarea data-a="' + esc(q.id) + '" maxlength="3000" placeholder="답변" aria-label="답변">' + esc(DRAFT[q.id] || "") + '</textarea><button class="qbtn pri" type="submit">답변하기</button></form>';
    if (T || (own && !q.n)) h += '<button type="button" class="qlk" data-dq>질문 지우기</button>';
    return h + '<p class="qmsg" role="alert"></p></div></article>';
  }
  function sure(b) { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = "정말 지우기"; return false; }
  function paint() {
    var L = $("qL"), f = document.activeElement, keep = f && f.dataset && f.dataset.a ? [f.dataset.a, f.selectionStart] : null;
    L.innerHTML = LIST.length ? LIST.map(item).join("") + (MORE ? '<button class="qbtn more" type="button" id="qMore">더 보기</button>' : "") :
      '<p class="qb-e">' + (MODE === "wait" ? "답을 기다리는 질문이 없습니다." : MODE === "mine" ? "아직 올린 질문이 없습니다." : "첫 질문을 남겨 보세요.") + "</p>";
    var ta = L.querySelector("textarea[data-a]");
    if (keep && ta && ta.dataset.a === keep[0]) { ta.focus(); ta.setSelectionRange(keep[1], keep[1]); }
    if (ta) ta.oninput = function () { DRAFT[ta.dataset.a] = ta.value; };
    L.querySelectorAll("[data-o]").forEach(function (b) { b.onclick = function () {
      OPEN = OPEN === b.dataset.o ? "" : b.dataset.o; history.replaceState(null, "", OPEN ? "#q=" + OPEN : location.pathname); paint();
    }; });
    var m = $("qMore"); if (m) m.onclick = function () { LIM += 30; listen(); };
    var cur = LIST.filter(function (q) { return q.id === OPEN; })[0]; if (!cur) return;
    var ref = DB.collection("board").doc(cur.id), again = function () { if (!STOP) listen(); };
    var say = function (s) { var e = L.querySelector(".qi.on .qmsg"); if (e) e.textContent = s; };
    var rf = L.querySelector("[data-r]");
    if (rf) rf.onsubmit = function (e) {
      e.preventDefault();
      var v = (DRAFT[cur.id] || "").trim(), b = rf.querySelector("button"); if (!v) return; b.disabled = true;
      DB.collection("users").doc(UID).get().then(function (u) {
        var nm = ((u.data() || {}).name || "").trim();
        return ref.update({ ans: FV.arrayUnion({ t: v, by: nm ? nm + " 선생님" : "선생님", at: Date.now() }), n: FV.increment(1) });
      }).then(function () { delete DRAFT[cur.id]; paint(); again(); }).catch(function () { b.disabled = false; say("답을 올리지 못했습니다. 다시 눌러 주세요."); });
    };
    L.querySelectorAll("[data-da]").forEach(function (b) { b.onclick = function () {
      if (!sure(b)) return; b.disabled = true;
      ref.update({ ans: FV.arrayRemove(cur.ans[+b.dataset.da]), n: FV.increment(-1) }).then(again).catch(function () { b.disabled = false; say("지우지 못했습니다."); });
    }; });
    var dq = L.querySelector("[data-dq]");
    if (dq) dq.onclick = function () {
      if (!sure(dq)) return; dq.disabled = true;
      var wb = DB.batch(), id = cur.id; wb.delete(ref); wb.delete(DB.collection("boardBy").doc(id));
      wb.commit().then(function () { OPEN = ""; delete MINE[id]; history.replaceState(null, "", location.pathname); paint(); again(); }).catch(function () { dq.disabled = false; say("지우지 못했습니다."); });
    };
  }
  if ($("qbox")) home($("qbox"));
  if ($("qmain")) page($("qmain"));
})();

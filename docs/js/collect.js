/* 국어의 모든 것 — 제출방 (v190 과제물 모으기 → v195 제출방, 선생님 화면 collect.html)
 * v195: 이름을 붙여 방을 만든다(학습지 제출방·소감문 제출방…). 주소 #new=ws|essay|link|poll 로 틀을 골라 연다. 과제 테마(asg.theme)도 정한다.
 * 선생님이 물음을 만들어 학급에 내고(asg/{과제}, kind:"form"), 학생은 '과제'에서 써서 낸다(account.js).
 * 낸 글은 subs/{과제} 문서 하나에 학생마다 쌓이고, 이 화면은 그 문서를 듣고 있어서 내는 대로 표에 나타난다.
 * v197: 제출방 → 과제방. 과제 내용(asg.body, 4,000자)과 첨부파일(asg.files — KMA.fileUp, 한 파일 10MB·한 방 5개)을 담고, 물음은 없어도 된다(학생은 '확인했어요').
 * 규칙은 보통 과제와 같다(새 규칙이 필요 없음). 문서 하나가 1MiB까지라 학급을 꼭 정하고, 한 사람 4,000자까지. */
(function () {
  var M = document.getElementById("cmain"), $ = function (i) { return document.getElementById(i); };
  var DB, UID, FV, CLS = [], ADM = false, FORMS = [], STU = null, STOP = null, COPY = null;
  var KIND = { l: "긴 글", s: "짧은 글", u: "링크", c: "고르기" };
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
  function home() {
    M.innerHTML = '<div class="qp-h"><div><h1>과제방</h1><span class="qw">과제 내용과 첨부파일(학습지·자료)을 학생에게 나눠 주고, 필요하면 결과도 받는 방이에요. 학생은 \'과제\'에서 보고 내고, 낸 것은 여기 표에 바로 모여요.</span></div><button class="qbtn pri" type="button" id="cN">＋ 과제방 만들기</button></div>' +
      '<div class="ctp">' + Object.keys(TPL).map(function (k) { return '<a href="#new=' + k + '"><b>' + esc(TPL[k].t) + "</b><small>" + esc(TPL[k].d) + "</small></a>"; }).join("") + "</div>" +
      (FORMS.length ? '<div class="cl">' + FORMS.map(function (a) {
        return '<a href="#f=' + esc(a.id) + '"><b>' + esc(a.title) + "</b><small>" + esc(a.cls) + (a.due ? " · " + (+a.due.slice(5, 7)) + "." + (+a.due.slice(8)) + ".까지" : "") + '</small><em data-n="' + esc(a.id) + '">–</em></a>';
      }).join("") + "</div>" : '<p class="qb-e">아직 만든 과제방이 없습니다. 위에서 틀을 골라 만들어 보세요.</p>');
    $("cN").onclick = function () { COPY = null; go("#new"); };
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
  /* v195: 틀 — 고르면 방 이름과 물음이 채워진다(모두 고칠 수 있음). v197: 이름을 과제방으로, '나눠 주기'(물음 없음) 틀 */
  var TPL = {
    give: { t: "자료 나눠 주기", d: "과제 내용과 첨부파일만 — 학생은 '확인했어요'", msg: "", q: [] },
    ws: { t: "학습지 과제방", d: "학습지 파일을 주고, 푼 사진 링크와 한 줄 소감 받기", msg: "학습지를 사진으로 찍거나 파일로 올린 뒤 그 링크를 붙여 주세요.", q: [{ t: "학습지 사진·파일 링크", f: "u" }, { t: "어려웠던 점이나 알게 된 점 한 줄", f: "s" }] },
    essay: { t: "소감문 과제방", d: "긴 글(감상문·성찰문)", msg: "", q: [{ t: "소감문", f: "l" }] },
    link: { t: "활동 결과 과제방", d: "모둠 결과물·발표 자료 링크", msg: "", q: [{ t: "결과물 링크", f: "u" }, { t: "모둠 이름과 맡은 일", f: "s" }] },
    poll: { t: "설문 과제방", d: "고르기와 짧은 답", msg: "", q: [{ t: "오늘 수업은 어땠나요?", f: "c", c: "잘 이해했다\n조금 어려웠다\n많이 어려웠다" }, { t: "더 알고 싶은 것", f: "s" }] }
  };
  function make(tp) {
    var T0 = TPL[tp] || null;
    var c0 = COPY || (T0 ? { title: T0.t, msg: T0.msg } : {}), Q = COPY ? COPY.items.map(function (i) { return { t: i.title, f: i.ft, c: (i.ch || []).join("\n") }; }) : T0 ? T0.q.map(function (x) { return { t: x.t, f: x.f, c: x.c || "" }; }) : [{ t: "", f: "l", c: "" }];
    var th0 = (COPY && COPY.theme) || "과제방", F = COPY ? (COPY.files || []).slice() : [], FN = [];   /* F 이미 올린 파일(다시 내기), FN 새로 고른 파일 */
    M.innerHTML = '<div class="qp-h"><h1>' + (T0 ? esc(T0.t) + " 만들기" : "과제방 만들기") + '</h1><button class="qbtn" type="button" id="cX">목록</button></div><form class="cf" id="cF">' +
      '<p class="cth"><span>테마</span>' + (KMA.thSel ? KMA.thSel("cTh", th0) : '<input id="cTh" maxlength="20" value="' + esc(th0) + '">') + "</p>" +
      (COPY || T0 ? "" : '<div class="ctp sm">' + Object.keys(TPL).map(function (k) { return '<a href="#new=' + k + '"><b>' + esc(TPL[k].t) + "</b></a>"; }).join("") + "</div>") + '<div class="g">' +
      '<label>방 이름<input id="cT" maxlength="60" placeholder="예: 3단원 학습지 과제방" value="' + esc(c0.title || "") + '"></label>' +
      '<label>학급<select id="cC">' + (CLS.length ? CLS.map(function (n) { return "<option>" + esc(n) + "</option>"; }).join("") : '<option value="">학급이 없습니다</option>') + "</select></label>" +
      '<label>기한<input type="date" id="cD" min="' + dayOf() + '"></label></div>' +
      '<label>안내 말<input id="cG" maxlength="400" placeholder="목록에 한 줄로 보여요(선택)" value="' + esc(c0.msg || "") + '"></label>' +
      '<label>과제 내용<textarea id="cBody" maxlength="4000" rows="6" placeholder="학생에게 보일 과제 설명을 적어 주세요. 링크를 적으면 눌러서 열 수 있어요.">' + esc(c0.body || "") + "</textarea></label>" +
      '<div class="cfi"><span>첨부파일 <small>한 파일 10MB · 모두 합쳐 20MB · 5개까지</small></span><label class="qbtn sm">파일 고르기<input type="file" id="cFi" multiple hidden></label><ul id="cFl"></ul></div>' +
      '<h3 class="cqh">학생에게 받을 것 <small>없으면 물음을 모두 빼세요 — 학생은 ‘확인했어요’만 눌러요</small></h3><div id="cQ" class="cqs"></div>' +
      '<div class="cb"><button class="qbtn" type="button" id="cA">물음 더하기</button><span class="sp"></span><button class="qbtn pri" type="submit" id="cGo">학급에 내기</button></div><p class="qmsg" id="cM" role="alert"></p></form>';
    function paint(focus) {
      var box = $("cQ");
      box.innerHTML = Q.map(function (q, i) {
        return '<div class="cq"><b>' + (i + 1) + '</b><input data-t="' + i + '" maxlength="120" aria-label="' + (i + 1) + '번 물음" placeholder="물음" value="' + esc(q.t) + '">' +
          '<select data-f="' + i + '" aria-label="답 모양">' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (q.f === k ? " selected" : "") + ">" + KIND[k] + "</option>"; }).join("") + "</select>" +
          '<button type="button" class="x" data-x="' + i + '" aria-label="물음 빼기"' + "" + ">✕</button>" +
          (q.f === "c" ? '<textarea data-c="' + i + '" aria-label="고를 것" placeholder="고를 것을 한 줄에 하나씩">' + esc(q.c) + "</textarea>" : "") + "</div>";
      }).join("");
      box.querySelectorAll("[data-t]").forEach(function (e) { e.oninput = function () { Q[+e.dataset.t].t = e.value; }; });
      box.querySelectorAll("[data-c]").forEach(function (e) { e.oninput = function () { Q[+e.dataset.c].c = e.value; }; });
      box.querySelectorAll("[data-f]").forEach(function (e) { e.onchange = function () { Q[+e.dataset.f].f = e.value; paint(); }; });
      box.querySelectorAll("[data-x]").forEach(function (e) { e.onclick = function () { Q.splice(+e.dataset.x, 1); paint(); }; });
      if (!Q.length) box.innerHTML = '<p class="qb-e sm">받을 것이 없어요. 학생은 내용과 첨부파일을 보고 ‘확인했어요’를 눌러요.</p>';
      if (focus) box.querySelector('[data-t="' + (Q.length - 1) + '"]').focus();
      $("cA").disabled = Q.length >= 20;
    }
    paint(); $("cT").focus(); if (KMA.thBind) KMA.thBind("cTh");
    var sz = KMA.fileSz || function (n) { return Math.round(n / 1024) + "KB"; };
    function files() {
      $("cFl").innerHTML = F.map(function (f, i) { return '<li>' + esc(f.name) + " <small>" + sz(f.size || 0) + '</small><button type="button" class="x" data-fo="' + i + '" aria-label="빼기">✕</button></li>'; }).join("") +
        FN.map(function (f, i) { return '<li>' + esc(f.name) + " <small>" + sz(f.size) + '</small><button type="button" class="x" data-fn="' + i + '" aria-label="빼기">✕</button></li>'; }).join("");
      $("cFl").querySelectorAll("[data-fo]").forEach(function (b) { b.onclick = function () { F.splice(+b.dataset.fo, 1); files(); }; });
      $("cFl").querySelectorAll("[data-fn]").forEach(function (b) { b.onclick = function () { FN.splice(+b.dataset.fn, 1); files(); }; });
    }
    files();
    $("cFi").onchange = function () {
      var bad = "";
      [].forEach.call(this.files, function (f) { if (F.length + FN.length >= 5) bad = "첨부파일은 5개까지예요."; else if (f.size > 10485760) bad = f.name + " — 한 파일 10MB까지예요."; else if (F.concat(FN).reduce(function (t, x) { return t + (+x.size || 0); }, 0) + f.size > 20971520) bad = f.name + " — 첨부파일은 모두 합쳐 20MB까지예요(v199)."; else if (!f.size) bad = f.name + " — 빈 파일이에요."; else FN.push(f); });
      this.value = ""; $("cM").textContent = bad; files();
    };
    $("cX").onclick = function () { go("#"); };
    $("cA").onclick = function () { Q.push({ t: "", f: "l", c: "" }); paint(true); };
    $("cF").onsubmit = function (e) {
      e.preventDefault();
      var say = function (t) { $("cM").textContent = t; }, cls = $("cC").value, due = $("cD").value, bad = "";
      var items = Q.map(function (q, i) {
        var t = q.t.trim(), ch = q.f === "c" ? q.c.split("\n").map(function (x) { return x.trim().slice(0, 200); }).filter(function (x, j, l) { return x && l.indexOf(x) === j; }).slice(0, 20) : [];
        if (!t) bad = bad || (i + 1) + "번 물음을 적어 주세요.";
        else if (q.f === "c" && ch.length < 2) bad = bad || (i + 1) + "번에서 고를 것을 두 개 이상 적어 주세요.";
        return { k: "seo:form:" + (i + 1), a: "", title: t, topic: "", src: "", nc: 0, q: [], p: null, gm: null, txt: null, ft: q.f, ch: ch };
      });
      if (due && due < dayOf()) bad = "기한은 오늘이나 그 뒤로 정해 주세요.";
      if (!cls) bad = "학생 현황에서 학급을 먼저 만들어 주세요.";
      if (!$("cT").value.trim()) bad = "제목을 적어 주세요.";
      if (bad) return say(bad);
      var id = "s" + Date.now(), b = $("cGo"), up = [], k = 0; b.disabled = true; say("");
      /* 새 파일을 하나씩 올린 뒤 과제를 쓴다. 다시 내기(COPY)에서 남긴 파일은 같은 조각을 함께 쓴다 */
      var p = Promise.resolve();
      FN.forEach(function (f) { p = p.then(function () { k++; return KMA.fileUp(f, function (r) { say("첨부파일 올리는 중… " + k + "/" + FN.length + " (" + Math.round(r * 100) + "%)"); }).then(function (m) { up.push(m); }); }); });
      p.then(function () {
        var wb = DB.batch();
        wb.set(DB.collection("asg").doc(id), { title: $("cT").value.trim(), msg: $("cG").value.trim(), body: $("cBody").value.trim().slice(0, 4000), files: F.concat(up), due: due, dl: (function (m) { return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], 23, 59, 59, 999) - 9 * 3600000 : 0; })(/^(\d{4})-(\d{2})-(\d{2})$/.exec(due || "")), cls: cls, items: items, created: Date.now(), by: UID, byId: KMA.user() || "", kind: "form", theme: (($("cTh").value || "") === "__new" ? "" : $("cTh").value || "").trim().slice(0, 20) || "과제방" });
        wb.set(DB.collection("asgKey").doc(id), { key: {} });
        return wb.commit();
      }).then(load).then(function () { go("#f=" + id); }).catch(function (e) { b.disabled = false; up.forEach(function (m) { KMA.fileDel(m); }); say((e && e.message && !e.code ? e.message : "내지 못했습니다.") + " 잠시 뒤 다시 눌러 주세요."); });
    };
  }

  /* ---------- 모은 표 ---------- */
  function table(a) {
    var ST = null, SUBS = {}, SEEN = null, FILT = "all", ERR = false, here = function () { return location.hash === "#f=" + a.id; };
    M.innerHTML = '<div class="qp-h"><div><h1>' + esc(a.title) + '</h1><span class="qw">' + esc(a.cls) + (a.due ? " · " + esc(a.due) + "까지" : "") + '</span></div><button class="qbtn" type="button" id="cX">목록</button></div>' +
      (a.body || (a.files || []).length ? '<details class="cbd"><summary>과제 내용' + ((a.files || []).length ? " · 첨부 " + a.files.length + "개" : "") + "</summary>" + (a.body ? '<p class="qx">' + esc(a.body) + "</p>" : "") + (a.files || []).map(function (f, i) { return '<button type="button" class="qbtn sm" data-kf="' + i + '">' + esc(f.name) + "</button>"; }).join(" ") + "</details>" : "") +
      '<div class="cs" id="cS"></div><div class="cb tools"><span id="cFl" class="cb"></span><span class="sp"></span><button class="qbtn sm" type="button" id="cCp">시트에 붙일 표 복사</button><button class="qbtn sm" type="button" id="cCsv">엑셀 파일</button><button class="qbtn sm" type="button" id="cRe">다른 학급에 내기</button><button class="qbtn sm" type="button" id="cDel">지우기</button></div>' +
      '<p class="qmsg" id="cM" role="alert"></p><div class="ct" id="cB"><p class="qb-e">불러오는 중…</p></div>';
    $("cX").onclick = function () { go("#"); };
    M.querySelectorAll("[data-kf]").forEach(function (b) { b.onclick = function () { b.disabled = true; KMA.fileSave(a.files[+b.dataset.kf]).catch(function () { say("파일을 받지 못했습니다."); }).then(function () { b.disabled = false; }); }; });
    $("cRe").onclick = function () { COPY = a; go("#new"); };
    function say(t) { var m = $("cM"); if (m) m.textContent = t; }
    function has(u) { return Object.prototype.hasOwnProperty.call(SUBS, u); }
    /* 학급에서 나간 학생이 낸 것도 버리지 않고 보인다 */
    function rows() {
      var l = ST.filter(function (s) { return inC(s.cls, a.cls) || has(s.uid); }), k = {}; l.forEach(function (s) { k[s.uid] = 1; });
      return l.concat(Object.keys(SUBS).filter(function (u) { return !k[u]; }).map(function (u) { return { uid: u, id: SUBS[u].id || "", name: "", cls: "" }; }));
    }
    function shown() { return rows().filter(function (s) { return FILT === "all" || (FILT === "in") === has(s.uid); }); }
    function val(s, it) { var v = ((SUBS[s.uid] || {}).ans || {})[it.k]; return v == null ? "" : String(v); }
    function paint() {
      if (!ST || !here()) return;
      var R = rows(), L = shown(), n = R.filter(function (s) { return has(s.uid); }).length, lt = R.filter(function (s) { return late(a, SUBS[s.uid]); }).length;
      $("cS").innerHTML = "<div><small>제출</small><b>" + n + " / " + R.length + "</b></div>" + (a.due ? "<div><small>늦게 냄</small><b>" + lt + "</b></div>" : "") + '<span class="live' + (ERR ? " off" : "") + '">' + (ERR ? "연결 끊김" : "실시간") + "</span>";
      $("cFl").innerHTML = [["all", "전체"], ["in", "낸 학생"], ["no", "아직"]].map(function (x) { return '<button type="button" class="qbtn sm' + (FILT === x[0] ? " pri" : "") + '" data-v="' + x[0] + '" aria-pressed="' + (FILT === x[0]) + '">' + x[1] + "</button>"; }).join("");
      $("cFl").querySelectorAll("button").forEach(function (b) { b.onclick = function () { FILT = b.dataset.v; paint(); }; });
      var box = $("cB"), sx = box.scrollLeft, sy = box.scrollTop;
      box.innerHTML = !L.length ? '<p class="qb-e">' + (R.length ? "해당하는 학생이 없습니다." : "이 학급에 학생이 없습니다.") + "</p>" :
        "<table><thead><tr><th>이름</th><th>낸 때</th>" + a.items.map(function (i) { return "<th>" + esc(i.title) + "</th>"; }).join("") + "</tr></thead><tbody>" + L.map(function (s) {
          var x = SUBS[s.uid], c = !has(s.uid) ? "no" : SEEN && !SEEN[s.uid] ? "new" : "";
          return '<tr data-u="' + esc(s.uid) + '" class="' + c + '"' + (c === "no" ? "" : ' tabindex="0"') + "><td>" + esc(s.name || s.id) + (s.name ? "<small>" + esc(s.id) + "</small>" : "") + "</td><td>" +
            (x ? when(x.at) + (late(a, x) ? ' <span class="qc late">늦게 냄</span>' : "") : "아직") + "</td>" + a.items.map(function (i) { return '<td class="a"><span>' + link(val(s, i)) + "</span></td>"; }).join("") + "</tr>";
        }).join("") + "</tbody></table>";
      box.scrollLeft = sx; box.scrollTop = sy;
      SEEN = {}; Object.keys(SUBS).forEach(function (u) { SEEN[u] = 1; });
      box.querySelectorAll("tr[data-u]").forEach(function (t) {
        var f = function (e) { if (has(t.dataset.u) && !e.target.closest("a")) read(t.dataset.u); };
        t.onclick = f; t.onkeydown = function (e) { if (e.key === "Enter") f(e); };
      });
    }
    /* 한 사람씩 크게 읽기 */
    function read(u) {
      var d = $("cv");
      if (!d) { d = document.createElement("dialog"); d.id = "cv"; d.className = "cv"; document.body.appendChild(d); d.addEventListener("click", function (e) { if (e.target === d) d.close(); }); }
      var L = rows().filter(function (s) { return has(s.uid); }), i = L.map(function (s) { return s.uid; }).indexOf(u), s = L[i], x = SUBS[u]; if (!s) return d.close();
      d.innerHTML = '<div class="in"><div class="cb"><h2>' + esc(s.name || s.id) + '</h2><span class="qw">' + when(x.at) + "</span>" + (late(a, x) ? '<span class="qc late">늦게 냄</span>' : "") + '<span class="sp"></span>' +
        '<button class="qbtn sm" type="button" data-g="-1"' + (i ? "" : " disabled") + '>이전</button><button class="qbtn sm" type="button" data-g="1"' + (i < L.length - 1 ? "" : " disabled") + '>다음</button><button class="qbtn sm" type="button" id="cvX">닫기</button></div>' +
        a.items.map(function (it) { return "<h3>" + esc(it.title) + '</h3><p class="qx">' + (link(val(s, it)) || "–") + "</p>"; }).join("") +
        '<p class="re"><button class="qlk" type="button" id="cvR">다시 내게 하기</button></p><p class="qmsg" role="alert"></p></div>';
      d.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { read(L[i + +b.dataset.g].uid); }; });
      $("cvX").onclick = function () { d.close(); };
      $("cvR").onclick = function () {
        var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "낸 글을 지우고 다시 내게 하기"; return; }
        b.disabled = true; var wb = DB.batch(), o = {}, p = {}; o[u] = FV.delete(); p["sub." + a.id] = FV.delete();
        wb.update(DB.collection("subs").doc(a.id), o); wb.update(DB.collection("users").doc(u), p);
        wb.commit().then(function () { d.close(); }).catch(function () { b.disabled = false; d.querySelector(".qmsg").textContent = "바꾸지 못했습니다. 다시 눌러 주세요."; });
      };
      if (!d.open) d.showModal(); d.scrollTop = 0;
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
      navigator.clipboard.writeText(t).then(function () { b.textContent = "복사했습니다"; setTimeout(function () { b.textContent = "시트에 붙일 표 복사"; }, 2000); }).catch(function () { say("복사하지 못했습니다. ‘엑셀 파일’을 써 주세요."); });
    };
    $("cCsv").onclick = function () {
      if (!ST) return; var l = document.createElement("a"); l.href = URL.createObjectURL(new Blob(["﻿" + grid().map(function (r) { return r.map(q).join(","); }).join("\r\n")], { type: "text/csv" }));
      l.download = (a.title + "_" + a.cls).replace(/[\\/:*?"<>|]/g, " ") + ".csv"; l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 5000);
    };
    $("cDel").onclick = function () {
      var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "낸 글까지 모두 지우기"; return; }
      b.disabled = true; var wb = DB.batch(); ["asg", "asgKey", "subs"].forEach(function (c) { wb.delete(DB.collection(c).doc(a.id)); });
      /* 첨부파일 조각은 같은 파일을 쓰는 다른 방(다시 내기)이 없을 때만 지운다 */
      wb.commit().then(load).then(function () { var used = {}; FORMS.forEach(function (x) { (x.files || []).forEach(function (f) { used[f.id] = 1; }); }); return Promise.all((a.files || []).filter(function (f) { return !used[f.id]; }).map(KMA.fileDel)); }).then(function () { go("#"); }).catch(function () { b.disabled = false; say("지우지 못했습니다."); });
    };
    students().then(function (l) {
      if (!here()) return; ST = l;
      STOP = DB.collection("subs").doc(a.id).onSnapshot(function (d) { SUBS = d.data() || {}; ERR = false; paint(); }, function () { ERR = true; paint(); if (here()) say("실시간 연결이 끊겼습니다. 새로 고쳐 주세요."); });
    }).catch(function () { if (here()) $("cB").innerHTML = '<p class="qb-e">학생 목록을 불러오지 못했습니다. 새로 고쳐 주세요.</p>'; });
  }
  start();
})();

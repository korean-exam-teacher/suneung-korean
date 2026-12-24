/*
 * 국어의 모든 것 — 학생 아이디 · 기록 · 과제 (2026-11-10 v99)
 * 다섯 갈래가 함께 쓰는 파일: /suneung-korean/js/account.js
 *
 * KMA_URL 이 비어 있으면 아무것도 나타나지 않고, 사이트는 지금처럼(기록은 각 브라우저에) 움직입니다.
 * 앱스 스크립트(Site.gs)를 배포한 뒤 나온 웹 앱 주소(…/exec)를 아래에 넣으면 켜집니다.
 *
 * 각 갈래에서 쓰는 법
 *   KMA.record('adv:psat:PS2024a-12', true, 'PSAT', 3)   // 학생이 채점한 순간 한 번 부르면 됨(로그인 안 했으면 무시). 끝의 3은 고른 번호(없으면 생략)
 * v208(2026-12-21): 과제 유형(typeOf — 문제 풀이·모의고사·서·논술형·제출받기·자료 나눔), 과제방 담벼락(walls/{과제}) — 선생님이 공개하면 과제를 낸 학생의 '다시 보기' 화면 아래에 보인다.
 * v199(2026-12-21): 학급·소유자·시각을 서버 규칙(rules/firestore.rules)에서도 확인 — 제출·모의고사 시작 시각은 서버 시각(srvNow)에 맞춰 적고, 시작 시각은 exst/{과제}_{학생}에도 남긴다.
 *   과제 asg.dl(마감일 끝 시각, 한국 시각 23:59:59) · asg.ka(1 = 정답은 마감 뒤 공개) · asg.lk(1 = 마감 뒤에는 받지 않기). resetSub(다시 풀게 하기), editSiteAssign 으로 마감일·안내 말도 고친다.
 * v193(2026-12-20): 과제 테마 — asg.theme(개념 학습·최소 성취수준 보장지도·기초학력·수능·LEET… 선생님이 새로 적어도 됨). 과제 창 맨 위에 테마, 제목은 고칠 수 있음.
 *   테마를 안 주면 문항 열쇠로 정한다(KMA.themeAuto). 테마가 없는 예전 과제(2026-12-21 전)는 '공무원반 과제'로 보인다(보장지도 학급 과제만 '최소 성취수준 보장지도').
 *   editSiteAssign(pw, 과제, {title, theme, msg, due, ka, lk, cls}) — 제목·테마·학급 등 고치기(관리자는 모든 과제, 선생님은 자기 과제)
 * v145(2026-11-25): 과제 화면의 공무원 문항을 인쇄와 같은 글(gm/t, gmtext.js)로 보여 준다(글자로 못 옮긴 문항만 그림). 문제 글꼴은 인쇄와 같은 KMA Serif.
 * v121(2026-11-17): 과제 화면의 공무원 문항 그림을 문항마다 따로 받는다(/advanced-korean/gm/i/…, 크기·지문 범위는 gm/imap.json). 받지 못하면 스스로 다시 받고(그림 3번·회차 파일 3번), 끝내 안 되면 '다시 불러오기' 단추. 실패를 기억해 두지 않는다. KMA.gmExam(회차) — 선생님 화면·인쇄도 함께 씀. 모든 화면의 그림: 받지 못하면 두 번 더 받아 본다.
 * v117(2026-11-12): 관리자가 학급의 담임을 바꾼다 — classOwner(학급 id, 선생님 uid). teacherSite 가 관리자에게 선생님 목록(tch)을 함께 준다
 * v110(2026-11-11): 혼자 푼 문제도 고른 번호를 남긴다 — KMA.record(열쇠, 맞았나, 영역, 고른 번호). ev 기록 [첫, 마지막, 횟수, 시각, 영역, 첫 번호, 마지막 번호]
 * v108(2026-11-11): 학생 한 명이 여러 학급에 — users/{uid}.cls 에 학급 이름을 줄바꿈(\n)으로 이어 적는다(하나뿐이면 전과 같음)
 * v107(2026-11-11): 과제 인쇄(js/asgprint.js), 학생 화면 위쪽 '과제' 탭, 새 공지 알림 창, 학급(선생님이 만들고 학생을 넣음 — asgKey/_cls)
 * v106(2026-11-11): 모의고사(제한 시간·자동 제출), 선택지별 응답 수(선생님만), 지운 과제의 응답 보관(asgKey/_stat)
 *   KMA.assign([{k, title, topic, src, nc, q:[{s,w,h}], p:{lab, imgs:[…]}, txt:{pas, ask, body, ch}, ans}])  // 선생님: 과제로 내기
 */
(function () {
  /* Firebase 프로젝트 korean-exam-teacher 의 웹 앱 설정(공개해도 되는 값). 비우면(null) 아래 앱스 스크립트 주소를 씀 */
  var FBCFG = { apiKey: "AIzaSyA4jWTXoOIetaV6Nf4cGVFnoXyBtICYh50", authDomain: "korean-exam-teacher.firebaseapp.com", projectId: "korean-exam-teacher",
    storageBucket: "korean-exam-teacher.firebasestorage.app", messagingSenderId: "281878664512", appId: "1:281878664512:web:ccfe7ef3f651fd6eff56a5" };
  var KMA_URL = "";   // (예비) 앱스 스크립트 웹 앱 주소
  try { var o = localStorage.getItem("kma.url"); if (o) { KMA_URL = o; FBCFG = null; } if (localStorage.getItem("kma.off")) { FBCFG = null; KMA_URL = ""; } } catch (e) {}
  var NOUI = !!(document.currentScript && document.currentScript.hasAttribute("data-noui"));   // 선생님 화면: 단추 없이 주소만 씀
  var SKEY = "kma.s", QKEY = "kma.q", CIR = "①②③④⑤";
  var G = { hak: "개념 학습", seo: "서·논술형", sn: "수능", non: "대학 논술", adv: "PSAT·LEET·임용·공무원" }, GO = ["hak", "seo", "sn", "non", "adv"];
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pct(c, t) { return t ? Math.round(c / t * 100) + "%" : "–"; }
  function call(fn, args) {
    if (FBCFG) return fbCall(fn, args);
    return fetch(KMA_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: fn, args: args || [] }) })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, msg: "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요." }; });
  }
  /* ===================== Firebase 연결 (v100) =====================
   * 아이디 → 'u'+base32(아이디)+'@students.kme' 형식의 이메일로 바꿔 Firebase 로그인에 씀(실제 메일 아님).
   * users/{uid}: {id, created, cls, days:{날짜:푼 수}, agg:{n,f,wrong,byG,byA}, last, sub:{과제:{at,sc,n,ans}}, moved}
   * users/{uid}/ev/{갈래}: {m:{문항키:[첫 결과, 마지막 결과, 횟수, 시각, 영역]}}
   * asg/{과제}, asgKey/{과제}:{key}, subs/{과제}:{uid:{at,ans,id}}, notices/{id}, teachers/{uid}(콘솔에서만)
   */
  var GMC = {}, GMD = {}, GMN = 0, GMW = [], GMAP = null, GMAPP = null;   /* v121: 공무원 문항 그림 받아 둔 것(선생님 화면에서도 쓰므로 맨 위에) */
  var ISADM = false, FB_VER = "10.12.5", FBP = null, AU = null, DB = null, ME = null, EV = null, TROWS = null;
  var IDRE = /^[0-9A-Za-z가-힣_.-]{2,12}$/;
  /* v193: 과제 테마 */
  var THEMES = ["개념 학습", "학력평가", "기초학력", "서·논술형", "수능", "대학 논술", "공무원", "PSAT", "LEET", "임용", "과제방", "공무원반 과제"];   /* v197: 보장지도 뺌, 제출방 → 과제방 */
  var TH_OLD = 1797778800000, TH_GD = /^국어[12] (?:다지기|되짚기)·/;   /* 2026-12-21 0시(한국) 전에 낸, 테마 없는 과제 = 예전 과제 */
  function themeKey(k) {
    k = String(k || "");
    if (/^hak:(basic:mas:|ws\|mas)/.test(k)) return "최소 성취수준 보장지도";
    if (/^hak:(basic:|ws\|cu\|)/.test(k)) return "기초학력";
    if (/^hak:[^|]*\|\|/.test(k)) return "학력평가";
    if (/^hak:/.test(k)) return "개념 학습";
    if (/^seo:/.test(k)) return "서·논술형";
    if (/^sn:/.test(k)) return "수능";
    if (/^non:/.test(k)) return "대학 논술";
    var m = /^adv:(gm|psat|leet|im):/.exec(k); if (m) return { gm: "공무원", psat: "PSAT", leet: "LEET", im: "임용" }[m[1]];
    return "";
  }
  function themeAuto(items, cls, kind) {
    if (kind === "seo") return "서·논술형"; if (kind === "form") return "과제방";
    if (TH_GD.test(String(cls || ""))) return "최소 성취수준 보장지도";
    var n = {}, best = "", bn = 0;
    (items || []).forEach(function (x) { var t = themeKey(x && x.k); if (t) { n[t] = (n[t] || 0) + 1; if (n[t] > bn) { bn = n[t]; best = t; } } });
    return best || "기타";
  }
  /* v208: 과제 유형 — 저장된 값으로 저절로 나뉜다(예전 과제도 그대로) */
  var TYPES = ["문제 풀이", "모의고사", "서·논술형", "제출받기", "자료 나눔"];
  function typeOf(a) { a = a || {}; return a.kind === "seo" ? "서·논술형" : a.kind === "form" ? ((a.items || []).length ? "제출받기" : "자료 나눔") : a.mode === "exam" ? "모의고사" : "문제 풀이"; }
  function themeShow(a) {
    a = a || {}; if (a.theme) return String(a.theme);
    var t = themeAuto(a.items, a.cls, a.kind);
    if ((a.created || 0) < TH_OLD && t !== "최소 성취수준 보장지도") return "공무원반 과제";
    return t;
  }
  var THL = null;   /* v195: 선생님이 만든 테마 목록(불러온 것) */
  function themeList() { return call("themeGet", []).then(function (r) { THL = r && r.ok && r.list ? r.list : null; return THL || THEMES.slice(); }).catch(function () { return THL || THEMES.slice(); }); }
  /* v195: 테마 고르기 칸 — 내 테마 목록 + '＋ 새 테마 만들기…'(이름을 적으면 목록에 더해 저장) */
  function thOpts(val) { var L = (THL || THEMES).slice(); if (val && L.indexOf(val) < 0) L.unshift(val); return L.map(function (t) { return '<option' + (t === val ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + '<option value="__new">＋ 새 테마 만들기…</option>'; }
  function thSel(id, val, cls) { return '<select id="' + esc(id) + '" class="' + esc(cls || "") + '" aria-label="과제 테마" data-th0="' + esc(val || "") + '">' + thOpts(val) + "</select>"; }
  function thBind(id) {
    var el = document.getElementById(id); if (!el) return;
    var last = el.value;
    el.onchange = function () {
      if (el.value !== "__new") { last = el.value; return; }
      var n = themeClean(window.prompt("새 테마 이름을 적어 주세요. (예: 공무원반 개념 다지기)", "") || "");
      if (!n) { el.value = last; return; }
      var L = (THL || THEMES).slice(); if (L.indexOf(n) < 0) L.push(n);
      THL = L; el.innerHTML = thOpts(n); el.value = n; last = n; call("themeSave", [ss("kma.tpw") || "fb", L]);
    };
    themeList().then(function () { var v = el.value === "__new" ? last : el.value; el.innerHTML = thOpts(v); el.value = v; });
  }
  function themeClean(t) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, 20); }
  /* v121: 받지 못하면 1초·2.5초 뒤 다시(모두 3번) */
  /* v125: 원본 문제지의 밑줄(U+FDD0…FDD1)·글자 상자(U+FDD2…FDD3) 표시를 태그로. 잘린 조각이어도 짝을 맞춘다(수능 화면 markHtml과 같은 규칙) */
  var MKRE = /[\uFDD0-\uFDD7]/;
  function mkh(s) {
    var h = esc(s); if (MKRE.test(h)) h = mkRender(h);
    return h.indexOf("■◤") < 0 ? h : h.split("■◤").join('<img class="inl" src="/suneung-korean/fig/inl_shape01.png" alt="■◤">');   /* v142: 2014-09-A 21번 도형은 원본 그림 */
  }
  var mkRender = function (h) {
    var out = "", u = 0, d = 0, g = 0, box = 0, i, k, nu, nd, ng;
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
  };

  /* 표시 자리 파일(/suneung-korean/asg_sn_mark.js, 245KB): 자리 = 글자 위치×4 + (0 밑줄 시작·1 밑줄 끝·2 상자 시작·3 상자 끝) */
  var SNMP = null;
  function snm() { return SNMP || (SNMP = loadJs("/suneung-korean/asg_sn_mark.js?v=142").catch(function () { SNMP = null; })); }
  /* v141: 굵은 글씨·고딕 자리(q: 자리×4 + 0 굵게 시작·1 굵게 끝·2 고딕 시작·3 고딕 끝)를 밑줄·상자 자리와 합쳐 끼운다 */
  function insM(t, arr, q) {
    t = String(t == null ? "" : t); arr = arr || []; q = q || [];
    if ((!arr.length && !q.length) || !t || MKRE.test(t)) return t;
    if ((arr.length && (arr[arr.length - 1] >> 2) > t.length) || (q.length && (q[q.length - 1] >> 2) > t.length)) return t;   /* 글이 잘려 자리가 안 맞으면 그대로 */
    var all = [], i; for (i = 0; i < arr.length; i++) all.push([arr[i] >> 2, 0xFDD0 + (arr[i] & 3), i]); for (i = 0; i < q.length; i++) all.push([q[i] >> 2, 0xFDD4 + (q[i] & 3), arr.length + i]);
    all.sort(function (x, y) { return x[0] - y[0] || x[2] - y[2]; });
    var out = "", p = 0; for (i = 0; i < all.length; i++) { out += t.slice(p, all[i][0]) + String.fromCharCode(all[i][1]); p = all[i][0]; }
    return out + t.slice(p);
  }
  /* v140: 글을 고친 곳 — 예전에 낸 과제에 저장된 옛 글(길이로 가려냄)에는 옛 자리(M.o)를 쓴다 */
  function oldH(t) { for (var h = 0, i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h; }
  function isOld(o, t) { t = String(t == null ? "" : t); return !!o && t.length === o[0] && (o[2] == null || oldH(t) === o[2]); }
  function oldM(o, t, arr) { return isOld(o, t) ? o[1] : arr; }
  function snPas(pk, t) { var M = window.ASG_SN_MARK; if (!M || !pk) return String(t == null ? "" : t); var o = M.o && M.o.p[pk], old = isOld(o, t); return insM(t, old ? o[1] : M.p[pk], old ? null : M.q && M.q[pk]); }
  function snApply(it) {
    var M = window.ASG_SN_MARK, t = it && it.txt; if (!M || !t || !/^sn:/.test(it.k || "")) return it;
    var key = it.k.slice(3), e = M.i[key] || {}, o = (M.o && M.o.i[key]) || {}, pk = t.pk || it._pk;
    if (t.ask) t.ask = isOld(o.a, t.ask) ? insM(t.ask, o.a[1]) : insM(t.ask, e.a, e.qa);
    if (t.body) t.body = isOld(o.b, t.body) ? insM(t.body, o.b[1]) : insM(t.body, e.b, e.qb);
    if (t.ch && (e.c || o.c || e.qc)) t.ch = t.ch.map(function (c, i) { var oc = o.c && o.c[i]; return isOld(oc, c) ? insM(c, oc[1]) : insM(c, e.c && e.c[i], e.qc && e.qc[i]); });
    if (t.pas && pk) t.pas = snPas(pk, t.pas);
    return it;
  }
  /* v125: 꺾쇠 묶음([A]~[E]) — 수능 화면(brkPrep·brkInline)과 같은 규칙. 자리 파일의 b[지문 키] = [[표시, 쪽(L/R, X=네모 빈칸), 첫 줄 앞 글자, 끝 줄 뒤 글자]] */
  function brkPrep(t, brs) {
    brs = brs || [];
    var labs = brs.filter(function (b) { return b[1] !== "X"; }).map(function (b) { return b[0]; });
    brs.filter(function (b) { return b[1] === "X" && labs.indexOf(b[0]) < 0; }).forEach(function (b) { t = t.split("[" + b[0] + "]").join("\uE000" + (b[2] === "wide" ? "W" : "N") + b[0]); });
    var list = brs.filter(function (b) { return b[1] !== "X"; }); if (!list.length) return t;
    var masked = t.replace(/\[[A-E]\]/g, "\uE003\uE003\uE003"), map = [], buf = [], i;
    for (i = 0; i < masked.length; i++) if (/[가-힣0-9A-Za-z]/.test(masked.charAt(i))) { buf.push(masked.charAt(i)); map.push(i); }
    var N = buf.join(""), ranges = [];
    list.forEach(function (b) {
      var li = t.indexOf("[" + b[0] + "]"), best = -1, bd = 1e9, k = -1, dd;
      while ((k = N.indexOf(b[2], k + 1)) >= 0) { dd = Math.abs(map[k] - li); if (dd < bd) { bd = dd; best = k; } }
      if (best < 0) return;
      var ib = N.indexOf(b[3], best); if (ib < 0) return;
      var s = map[best], e = map[ib + b[3].length - 1] + 1;
      while (s > 0 && !/\s/.test(t.charAt(s - 1))) s--;
      while (e < t.length && !/\s/.test(t.charAt(e)) && t.charAt(e) !== "[") e++;
      if (ranges.some(function (r) { return s < r.e && e > r.s; })) return;
      ranges.push({ s: s, e: e, l: b[0], side: b[1] === "L" ? "L" : "R" });
    });
    ranges.sort(function (x, y) { return y.s - x.s; }).forEach(function (r) { t = t.slice(0, r.e) + "\uE002" + t.slice(r.e); t = t.slice(0, r.s) + "\uE001" + r.side + r.l + t.slice(r.s); });
    ranges.forEach(function (r) { var lab = "[" + r.l + "]"; t = t.split("\n" + lab + "\n").join("\n").split(" " + lab + "\n").join("\n").split(lab).join(""); });
    return t;
  }
  /* v177: 대화 지문(협상·토론·면담·희곡 등) — 화자 표시(시청 담당자:, Y동 대표:, 학생 1: …) 앞에서 줄을 바꾼다(원본 문제지처럼). 화자 표시가 3번 이상 나올 때만. 과제 화면·인쇄가 함께 쓴다 */
  var SPK_W = "[가-힣A-Za-z0-9]{1,6}";
  function speakers(t) {
    t = String(t == null ? "" : t);
    var M = "[\\uFDD0-\\uFDD7]*", lab = M + SPK_W + M + "(?: " + M + SPK_W + M + "){0,2}" + " ?[:：]" + M + "(?=\\s)";
    var cnt = (t.replace(/[\uFDD0-\uFDD7]/g, "").match(new RegExp("(?:^|\\s)" + SPK_W + "(?: " + SPK_W + "){0,2} ?[:：](?=\\s)", "g")) || []).length;
    if (cnt < 3) return t;
    return t.replace(new RegExp("([.?!”’\"')…~」』][\\uFDD0-\\uFDD7]*)((?:\\s+\\[[A-E]\\])?)[ \\t]+(" + lab + ")", "g"), "$1$2\n$3");
  }
  /* 지문·제시 자료의 HTML: 밑줄·글자 상자 + 꺾쇠 묶음. key = 지문 키, 제시 자료는 "보기:" + 문항 키 */
  function pasH(t, key, own) {
    t = speakers(t);
    var M = window.ASG_SN_MARK, brs = M && M.b && key ? M.b[key] : null;
    if (!brs && own && own.length) brs = own.map(function (b) { return String(b).split("|"); });   /* v175: 문항에 실려 온 꺾쇠(학력평가) */
    if (!brs || !t) return mkh(t);
    var x = brkPrep(String(t), brs); if (!/[\uE000-\uE002]/.test(x)) return mkh(t);
    x = x.replace(/\n+(?=\uE001)/g, "").replace(/\uE002\n/g, "\uE002"); var st = [];
    return mkh(x).replace(/\uE001([RL])([A-E])|\uE002/g, function (m, sd, l) {
      if (sd) { st.push(l); return '<span class="kbr kbr-' + sd.toLowerCase() + '"><span class="kbr-t">'; }
      return '</span><span class="kbr-lab">[' + (st.pop() || "") + "]</span></span>";
    }).replace(/\uE000([WN])([A-E])/g, function (m, w, l) { return '<span class="kbl' + (w === "W" ? " wide" : "") + '">[' + l + "]</span>"; });
  }
  /* v208: 수업 페이지 — asg.blk 를 차례대로 그린다. q(문항, 번호)는 물음을 그리는 함수(없으면 물음은 건너뛴다) */
  function blkH(a, q) {
    return (a.blk || []).map(function (b) {
      if (b.b === "h") return '<h3 class="bkh3">' + esc(b.x) + "</h3>";
      if (b.b === "p") return '<p class="bkp">' + linkify(esc(b.x)) + "</p>";
      if (b.b === "t") return '<div class="pas bkt">' + pasH(b.x, "", b.brs) + "</div>" + (b.src ? '<p class="bksrc">' + esc(b.src) + "</p>" : "");
      var i = -1; (b.b === "f" ? a.files || [] : a.items || []).forEach(function (x, j) { if ((b.b === "f" ? x.id === b.id : x.k === b.k)) i = j; }); if (i < 0) return "";
      if (b.b === "f") return '<p class="bkfile"><button class="btn qbtn sm" type="button" data-kf="' + i + '">' + esc(a.files[i].name) + " <small>" + fileSz(a.files[i].size || 0) + "</small></button></p>";
      return q ? q(a.items[i], i) : "";
    }).join("");
  }
  /* v208: 근거 구절 — 지문(.bkt)의 낱말마다 번호를 붙인다. 자리는 "지문 번호,첫 낱말,끝 낱말"로 적는다(답 칸 k + "@") */
  function wdWrap(root) {
    [].forEach.call(root.querySelectorAll(".bkt"), function (box, p) {
      if (box._wd) return; box._wd = 1; var tw = document.createTreeWalker(box, 4), N = [], n, i = 0; while ((n = tw.nextNode())) if (!n.parentNode.closest(".kbr-lab,.kbl")) N.push(n);
      N.forEach(function (n) {
        var f = document.createDocumentFragment(); n.nodeValue.split(/(\s+)/).forEach(function (s) { if (!s) return; if (/^\s/.test(s)) return f.appendChild(document.createTextNode(s)); var e = document.createElement("span"); e.className = "wd"; e.setAttribute("data-wi", p + "," + i++); e.textContent = s; f.appendChild(e); });
        n.parentNode.replaceChild(f, n);
      });
    });
  }
  function wdNo(v) { var m = /^(\d+),(\d+),(\d+)$/.exec(String(v || "")); return m ? [+m[1], Math.min(+m[2], +m[3]), Math.max(+m[2], +m[3])] : null; }
  function wdHit(x, y) { x = wdNo(x); y = wdNo(y); return !!(x && y && x[0] === y[0] && x[1] <= y[2] && y[1] <= x[2]); }
  function wdOf(root, v) { v = wdNo(v); var l = []; if (v) for (var i = v[1]; i <= v[2]; i++) { var e = root.querySelector('[data-wi="' + v[0] + "," + i + '"]'); if (e) l.push(e); } return l; }
  function wdMark(root, v, c) { var l = wdOf(root, v); l.forEach(function (e) { e.classList.add(c); }); return l; }
  function wdText(root, v) {
    var l = wdOf(root, v); if (!l.length) return ""; var r = document.createRange(); r.setStartBefore(l[0]); r.setEndAfter(l[l.length - 1]);
    var f = document.createElement("div"); f.appendChild(r.cloneContents()); [].forEach.call(f.querySelectorAll(".kbr-lab"), function (e) { e.parentNode.removeChild(e); });
    return f.textContent.trim().replace(/\s*\n\s*/g, " / ").replace(/[ \u3000]+/g, " ");
  }
  /* 고르기 — 첫 낱말과 끝 낱말을 차례로 누르거나, 끌어서 고른다. on(자리, 글)로 알린다 */
  function wdPick(root, v, on) {
    var one = false, drag = 0;
    function set(x, again) { v = x; one = !again; [].forEach.call(root.querySelectorAll(".wd.on"), function (e) { e.classList.remove("on"); }); wdMark(root, v, "on"); on(v, wdText(root, v)); }
    function ck(e) {
      if (Date.now() - drag < 400) return; var w = e.target.closest && e.target.closest(".wd"); if (!w) return; var p = w.getAttribute("data-wi").split(","), o = wdNo(v);
      if (one && o && o[0] === +p[0]) set(o[0] + "," + Math.min(o[1], +p[1]) + "," + Math.max(o[2], +p[1]), true); else set(p[0] + "," + p[1] + "," + p[1]);
    }
    function up() {
      var s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return; var r = s.getRangeAt(0), l = [].filter.call(root.querySelectorAll(".wd"), function (e) { return r.intersectsNode(e) && r.toString().trim(); }); if (!l.length) return;
      var a = l[0].getAttribute("data-wi").split(","), b = l.filter(function (e) { return e.getAttribute("data-wi").split(",")[0] === a[0]; }).pop().getAttribute("data-wi").split(","); if (a[1] === b[1]) return;
      drag = Date.now(); s.removeAllRanges(); set(a[0] + "," + a[1] + "," + b[1], true);
    }
    root.addEventListener("click", ck); root.addEventListener("mouseup", up); if (v) set(v, true);
    return function () { root.removeEventListener("click", ck); root.removeEventListener("mouseup", up); };
  }
  var WDCSS = ".wds .wd{cursor:pointer;border-radius:3px}.wds .wd:hover{background:#ECECE6;color:#262625}.wd.ev{background:#FFF1B8;color:#262625}.wd.on,.wds .wd.on:hover{background:#FFDD66;color:#262625}";
  (function () { var s = document.createElement("style"); s.textContent = WDCSS; document.head.appendChild(s); })();
  /* v208: 기출 지문 목록 — 과제 만들기가 쓰는 자료(asg_sn.js·asg_sn_add.js)와 밑줄·꺾쇠 자리 파일을 받는다 */
  var SNBP = null;
  function snBank() {
    var ok = function () { return window.ASG_SRC && ASG_SRC.sn; };
    return SNBP || (SNBP = (ok() ? Promise.resolve() : loadJs("/suneung-korean/asg_sn.js?v=142").then(function () { return loadJs("/suneung-korean/asg_sn_add.js?v=142").catch(function () {}); })).then(function () { return window.ASG_SN_MARK ? null : snm(); }).then(function () { if (!ok()) throw new Error("bank"); return ASG_SRC.sn; }).catch(function (e) { SNBP = null; throw e; }));
  }
  var BRKCSS = ".kbr{display:block;position:relative}.kbr-r{padding-right:2.4em}.kbr-l{padding-left:2.4em}.kbr::before,.kbr::after{content:\"\";position:absolute;width:.45em;border:1px solid currentColor}" +
    ".kbr::before{top:.25em;bottom:calc(50% + .7em)}.kbr::after{bottom:.25em;top:calc(50% + .7em)}.kbr-r::before{right:.95em;border-left:0;border-bottom:0}.kbr-r::after{right:.95em;border-left:0;border-top:0}" +
    ".kbr-l::before{left:.95em;border-right:0;border-bottom:0}.kbr-l::after{left:.95em;border-right:0;border-top:0}.kbr-t{display:block}" +
    ".kbr-lab{position:absolute;top:50%;transform:translateY(-50%);font-size:.82em;line-height:1.2;width:2.9em;text-align:center;text-indent:0;font-weight:400;white-space:nowrap}.kbr-r>.kbr-lab{right:0}.kbr-l>.kbr-lab{left:0}" +
    ".kbl{display:inline-block;border:1px solid currentColor;padding:0 .9em;margin:0 .2em;font-size:.88em;line-height:1.6;text-indent:0}.kbl.wide{display:block;text-align:center;margin:.4em 0;padding:.35em 0}";
  function loadJs(src, n) {
    n = n || 0;
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src + (n ? (src.indexOf("?") < 0 ? "?" : "&") + "r=" + n : ""); s.onload = res;
      s.onerror = function () { if (s.parentNode) s.parentNode.removeChild(s); if (n < 2) setTimeout(function () { loadJs(src, n + 1).then(res, rej); }, n ? 2500 : 1000); else rej(new Error("load")); };
      document.head.appendChild(s);
    });
  }
  /* v197: 과제방 첨부파일 — Firebase 저장소(Storage) 없이 파일을 700KB씩 잘라 notices/_<파일>_<n> 문서에 base64로 둔다.
     notices 는 선생님만 쓰고 로그인한 사람이 읽는 곳(새 규칙이 필요 없음). 공지 목록은 orderBy("created")로 읽어 created 가 없는 이 조각들은 섞이지 않는다.
     asg.files = [{id, name, size, type, n(조각 수)}] */
  var FCH = 700000;
  function b64(buf) { var s = "", u = new Uint8Array(buf); for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function fileUp(file, prog) {
    if (!FBCFG) return Promise.reject(new Error("첨부파일은 실제 사이트에서만 올릴 수 있어요."));
    return fbInit().then(function () { return file.arrayBuffer(); }).then(function (buf) {
      var id = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n = Math.max(1, Math.ceil(buf.byteLength / FCH)), i = 0;
      function next() {
        if (i >= n) return { id: id, name: String(file.name || "파일").slice(0, 120), size: buf.byteLength, type: String(file.type || "").slice(0, 100), n: n };
        return DB.collection("notices").doc("_" + id + "_" + i).set({ d: b64(buf.slice(i * FCH, (i + 1) * FCH)), i: i, of: n, fid: id }).then(function () { i++; if (prog) prog(i / n); return next(); });
      }
      return next();
    });
  }
  function fileGet(f) {
    return fbInit().then(function () { var ps = []; for (var i = 0; i < f.n; i++) ps.push(DB.collection("notices").doc("_" + f.id + "_" + i).get()); return Promise.all(ps); }).then(function (ds) {
      return new Blob(ds.map(function (d) { var s = atob((d.data() || {}).d || ""), u = new Uint8Array(s.length); for (var j = 0; j < s.length; j++) u[j] = s.charCodeAt(j); return u; }), { type: f.type || "application/octet-stream" });
    });
  }
  function fileDel(f) { return fbInit().then(function () { var ps = []; for (var i = 0; i < (f.n || 0); i++) ps.push(DB.collection("notices").doc("_" + f.id + "_" + i).delete().catch(function () {})); return Promise.all(ps); }); }
  function fileSave(f) { return fileGet(f).then(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name || "파일"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }); }
  function fileSz(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + "MB" : Math.max(1, Math.round(n / 1024)) + "KB"; }
  function linkify(h) { return h.replace(/https?:\/\/[^\s<]+/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + "</a>"; }); }
  function fbInit() {
    if (FBP) return FBP;
    var base = "https://www.gstatic.com/firebasejs/" + FB_VER + "/";
    FBP = (window.firebase && firebase.auth && firebase.firestore ? Promise.resolve() :
      (window.firebase ? Promise.resolve() : loadJs(base + "firebase-app-compat.js")).then(function () {
        return Promise.all([firebase.auth ? 0 : loadJs(base + "firebase-auth-compat.js"), firebase.firestore ? 0 : loadJs(base + "firebase-firestore-compat.js")]);
      })).then(function () {
        var app = firebase.apps.filter(function (a) { return a.name === "kma"; })[0] || firebase.initializeApp(FBCFG, "kma");
        AU = app.auth(); DB = app.firestore();
        return new Promise(function (res) { var un = AU.onAuthStateChanged(function (u) { un(); res(u); }); });
      });
    var fp = FBP; fp.catch(function () { if (FBP === fp) FBP = null; });   /* v121: 연결에 실패한 것을 기억해 두지 않는다 — 다음에 누르면 다시 연결해 본다 */
    return FBP;
  }
  var B32 = "abcdefghijklmnopqrstuvwxyz234567";
  function b32(s) { var b = new TextEncoder().encode(s), o = "", bits = 0, v = 0; for (var i = 0; i < b.length; i++) { v = (v << 8) | b[i]; bits += 8; while (bits >= 5) { o += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) o += B32[(v << (5 - bits)) & 31]; return o; }
  function unb32(s) { var out = [], bits = 0, v = 0; for (var i = 0; i < s.length; i++) { v = (v << 5) | B32.indexOf(s[i]); bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } } return new TextDecoder().decode(new Uint8Array(out)); }
  function em(id) { return "u" + b32(id) + "@students.kme"; }
  function idOf(email) { var m = /^u([a-z2-7]+)@students\.kme$/.exec(String(email || "")); return m ? unb32(m[1]) : ""; }
  function day(t) { return new Date((t || Date.now()) + 9 * 3600000).toISOString().slice(0, 10); }
  function emptyAgg() { return { n: 0, f: 0, wrong: 0, byG: {}, byA: {} }; }
  function aggOf(ev) {
    var a = emptyAgg();
    Object.keys(ev || {}).forEach(function (g) {
      var m = ev[g] || {};
      Object.keys(m).forEach(function (k) {
        var e = m[k]; a.n++; if (e[0]) a.f++; if (!e[1]) a.wrong++;
        var G = a.byG[g] || (a.byG[g] = { t: 0, c: 0 }); G.t++; if (e[0]) G.c++;
        if (e[4]) { var A = a.byA[g + "|" + e[4]] || (a.byA[g + "|" + e[4]] = { t: 0, c: 0 }); A.t++; if (e[0]) A.c++; }
      });
    });
    return a;
  }
  function sumOf(d) {
    d = d || {}; var a = d.agg || emptyAgg(), days = d.days || {}, ds = Object.keys(days).filter(function (x) { return days[x] > 0; }).sort();
    var wk = 0, lim = day(Date.now() - 6 * 86400000); ds.forEach(function (x) { if (x >= lim) wk += days[x]; });
    return { n: a.n || 0, f: a.f || 0, wrong: a.wrong || 0, wk: wk, last: d.last || 0, byG: a.byG || {}, byA: a.byA || {}, days: ds.slice(-60), cls: d.cls || "", name: d.name || "", app: null };
  }
  function errMsg(e) {
    var c = (e && e.code) || "";
    if (/email-already-in-use/.test(c)) return "이미 있는 아이디예요. 다른 아이디를 쓰거나 '들어가기'를 눌러 주세요.";
    if (/weak-password/.test(c)) return "비밀번호는 6자 이상이에요.";
    if (/invalid-credential|wrong-password|user-not-found|invalid-login|invalid-email/.test(c)) return "아이디나 비밀번호가 맞지 않아요.";
    if (/too-many-requests/.test(c)) return "여러 번 틀려서 잠시 잠겼어요. 조금 뒤에 다시 해 보세요.";
    if (/network/.test(c)) return "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.";
    if (/permission-denied/.test(c)) return "권한이 없어요.";
    return "잠시 문제가 생겼어요. 다시 해 보세요." + (c ? " (" + c + ")" : "");
  }
  function uid() { return AU && AU.currentUser && AU.currentUser.uid; }
  function uref(u) { return DB.collection("users").doc(u || uid()); }
  /* v199: 서버 시각 — 내 문서에 서버 시각(tz)을 한 번 적고 읽어 기기 시계와의 차이를 안다. 제출 시각·모의고사 시작 시각은 이 값으로 적는다(규칙이 3분 넘게 다르면 받지 않음) */
  var SKEW = null;
  function srvNow() {
    if (SKEW != null) return Promise.resolve(Date.now() + SKEW);
    var t0 = Date.now();
    return uref().update({ tz: firebase.firestore.FieldValue.serverTimestamp() }).then(function () { return uref().get({ source: "server" }); }).then(function (d) {
      var ts = (d.data() || {}).tz; SKEW = ts && ts.toMillis ? ts.toMillis() - Math.round((t0 + Date.now()) / 2) : 0; return Date.now() + SKEW;
    }).catch(function () { return Date.now(); });
  }
  /* v199: 마감일(YYYY-MM-DD) → 그날 한국 시각 23:59:59.999 의 ms. 마감이 없으면 0 */
  function dlOf(d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || "")); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], 23, 59, 59, 999) - 9 * 3600000 : 0; }
  function dlA(a) { return (a && (a.dl || dlOf(a.due))) || 0; }
  function scT(d, sep) { return d && d.n ? (d.sc == null ? sep + "채점은 마감 뒤" : sep + d.sc + "/" + d.n) : ""; }
  function loadMe() {
    return uref().get().then(function (s) {
      if (s.exists) { ME = s.data(); ME.days = ME.days || {}; ME.sub = ME.sub || {}; return; }
      var id = idOf(AU.currentUser.email) || "";
      ME = { id: id, created: Date.now(), days: {}, agg: emptyAgg(), last: 0, sub: {} };
      return uref().set(ME);
    });
  }
  function loadEv() {
    if (EV) return Promise.resolve(EV);
    return uref().collection("ev").get().then(function (q) { EV = {}; q.forEach(function (d) { EV[d.id] = (d.data() || {}).m || {}; }); return EV; });
  }
  function need() { return fbInit().then(function () { if (!uid()) throw { code: "relogin" }; return ME ? null : loadMe(); }); }
  function cleanItems(items) {
    function pic(p) { p = p || {}; var s = String(p.s || ""); if (!/^\/(suneung|middle|nonsul|advanced|seonsul)-korean\//.test(s) || s.indexOf("..") >= 0) return null;
      var o = { s: s, w: +p.w || 800, h: +p.h || 600 };
      /* v175: 쪽 그림의 한 부분(학력평가 지문·자료) — c = [x0, y0, x1, y1](w·h와 같은 단위) */
      if (Array.isArray(p.c) && p.c.length === 4 && p.c.every(function (v) { return isFinite(+v); }) && +p.c[2] > +p.c[0] && +p.c[3] > +p.c[1]) o.c = p.c.map(function (v) { return Math.round(+v * 10) / 10; });
      return o; }
    function st(s, n) { return String(s == null ? "" : s).trim().slice(0, n); }
    return (items || []).slice(0, 60).map(function (x) {
      if (!/^(hak|seo|sn|non|adv):/.test(String(x.k || ""))) return null;
      return { k: String(x.k).slice(0, 90), a: st(x.a, 30), title: st(x.title, 120), topic: st(x.topic, 160), src: st(x.src, 200), nc: Math.max(0, Math.min(5, +x.nc || 0)),
        q: (x.q || []).slice(0, 6).map(pic).filter(Boolean), p: x.p && x.p.imgs ? { lab: st(x.p.lab, 60), imgs: x.p.imgs.slice(0, 6).map(pic).filter(Boolean) } : null,
        gm: x.gm && /^[a-z]\w?\d?-20\d\d[a-z]?$/.test(String(x.gm.e || "")) ? { e: String(x.gm.e), n: +x.gm.n || 0 } : null,
        txt: x.txt ? txtOf(x.txt) : null };
    }).filter(Boolean);
    function txtOf(t) {
      var o = { pk: st(t.pk, 80), pas: st(t.pas, 7000), ask: st(t.ask, 600), body: st(t.body, 4000), ch: (t.ch || []).slice(0, 5).map(function (c) { return st(c, 600); }) };
      /* v175: 꺾쇠 묶음 — "표시|쪽|첫 줄 앞 글자|끝 줄 뒤 글자" 글줄(학력평가 지문. 수능 지문은 자리 파일에서) */
      if (Array.isArray(t.brs) && t.brs.length) o.brs = t.brs.slice(0, 10).map(function (b) { return st(b, 160); }).filter(function (b) { return /^[A-E]\|[RLX]\|/.test(b); });
      if (o.brs && !o.brs.length) delete o.brs;
      return o;
    }
  }
  function score(items, key, ans) { var sc = 0, n = 0; (items || []).forEach(function (it) { if (it.nc && key[it.k]) { n++; if (+ans[it.k] === key[it.k]) sc++; } }); return { sc: sc, n: n }; }
  function applyBatch(batch) {
    var ch = {}, now = Date.now();
    batch.forEach(function (b) {
      var k = String(b.k || ""); if (!/^(hak|seo|sn|non|adv):.{1,85}$/.test(k)) return;
      var g = k.split(":")[0], m = EV[g] || (EV[g] = {}), e = m[k], ok = b.ok ? 1 : 0, t = Math.min(now, +b.t || now), c = +b.c; c = c >= 1 && c <= 5 ? c : 0;
      if (e) { e[1] = ok; e[2] = (e[2] || 1) + 1; e[3] = t; if (b.a) e[4] = String(b.a).slice(0, 30); if (c) { if (e[4] == null) e[4] = ""; if (e[5] == null) e[5] = 0; e[6] = c; } }
      else m[k] = c ? [ok, ok, 1, t, String(b.a || "").slice(0, 30), c, c] : [ok, ok, 1, t, String(b.a || "").slice(0, 30)];
      (ch[g] = ch[g] || {})[k] = m[k];
      var d = day(t); ME.days[d] = (ME.days[d] || 0) + 1; if (t > (ME.last || 0)) ME.last = t;
    });
    var keep = Object.keys(ME.days).sort().slice(-150), nd = {}; keep.forEach(function (d) { nd[d] = ME.days[d]; }); ME.days = nd;
    ME.agg = aggOf(EV);
    return ch;
  }
  function writeBatch(ch, extra) {
    var wb = DB.batch(), u = uid();
    Object.keys(ch).forEach(function (g) { wb.set(uref(u).collection("ev").doc(g), { m: ch[g] }, { merge: true }); });
    var up = { agg: ME.agg, days: ME.days, last: ME.last || 0 }; if (extra) Object.keys(extra).forEach(function (k) { up[k] = extra[k]; });
    wb.update(uref(u), up);
    return wb.commit();
  }
  /* v106: 선택지별 응답 수 — {문항키: [무응답, ①, ②, ③, ④, ⑤]} */
  function respOf(items, subs) {
    var m = {};
    (items || []).forEach(function (it) { if (it.nc) m[it.k] = [0, 0, 0, 0, 0, 0]; });
    Object.keys(subs || {}).forEach(function (u) { var an = (subs[u] || {}).ans || {}; Object.keys(m).forEach(function (k) { var v = +an[k]; m[k][v >= 1 && v <= 5 ? v : 0]++; }); });
    return m;
  }
  function statDoc() { return DB.collection("asgKey").doc("_stat"); }
  /* v107: 학급 — asgKey/_cls { c: { 학급id: {name, own(담임 uid), ownId, ownName, at} } }. 선생님만 읽고 쓴다. 학생의 반은 users/{uid}.cls(학급 이름) */
  /* v108: 학급 여러 개 — cls 글자열을 줄바꿈으로 나눠 본다 */
  function clsOf(v) { return String(v || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean); }
  function inCls(v, name) { return clsOf(v).indexOf(name) >= 0; }
  function clsDoc() { return DB.collection("asgKey").doc("_cls"); }
  function clsGet() { return clsDoc().get().then(function (d) { return (d.data() || {}).c || {}; }).catch(function () { return {}; }); }
  function myId() { return idOf(AU.currentUser && AU.currentUser.email) || ""; }
  /* v113: 선생님 기능 켜고 끄기 — asgKey/_perm { p: { 선생님 uid: { asg, nt, cls, rs, live, mv: 0|1 } } }. 적혀 있지 않으면 쓸 수 있다. 관리자는 늘 모두 */
  var MYPERM = {};
  function permDoc() { return DB.collection("asgKey").doc("_perm"); }
  function permGet() { return permDoc().get().then(function (d) { return (d.data() || {}).p || {}; }).catch(function () { return {}; }); }
  function off(f) { return !ISADM && MYPERM && MYPERM[f] === 0; }
  var NOPERM = { ok: false, msg: "관리자가 이 기능을 꺼 두었어요." };
  function teacherRows() {
    return DB.collection("users").get().then(function (q) {
      var rows = []; q.forEach(function (d) { var x = d.data() || {}; if (x.moved || d.id === uid()) return; rows.push({ uid: d.id, id: x.id || "?", name: x.name || "", created: x.created || 0, sum: sumOf(x), sub: {}, mysub: x.sub || {}, ex: x.ex || {}, tch: x.tch ? 1 : 0 }); });
      return rows;
    });
  }
  /* v180: 서·논술형 채점 자료(선생님만 읽는 asgKey/_g_{과제}) */
  function seoG(aid) { return DB.collection("asgKey").doc("_g_" + aid); }
  function seoId(aid) { aid = String(aid || ""); return /^s\d{6,}$/.test(aid) ? aid : ""; }
  /* v208: 다시 내게 한 학생의 글을 공개된 담벼락에서도 뺀다(글이 같은 것 하나) */
  function wallCut(aid, gone) {
    var w = DB.collection("walls").doc(aid);
    return w.get().then(function (d) { var P = (d.exists && d.data().posts) || [], i = P.map(function (x) { return JSON.stringify(x.a); }).indexOf(gone); if (i < 0) return null; P.splice(i, 1); return w.update({ posts: P }); }).catch(function () {});
  }
  var FBA = {
    siteSignup: function (id, pw, name) {
      name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 20);
      if (!name) return Promise.resolve({ ok: false, msg: "이름을 적어 주세요." });
      if (!IDRE.test(String(id || ""))) return Promise.resolve({ ok: false, msg: "아이디는 2~12자 한글·영문·숫자로 적어 주세요." });
      if (String(pw || "").length < 6) return Promise.resolve({ ok: false, msg: "비밀번호는 6자 이상이에요." });
      return fbInit().then(function () { return AU.createUserWithEmailAndPassword(em(id), pw); }).then(function (c) {
        ME = { id: id, name: name, created: Date.now(), days: {}, agg: emptyAgg(), last: 0, sub: {} }; EV = {};
        return uref(c.user.uid).set(ME);
      }).then(function () { return { ok: true, id: id, token: "fb", sum: sumOf(ME) }; });
    },
    siteLogin: function (id, pw) {
      return fbInit().then(function () { return AU.signInWithEmailAndPassword(em(id), pw); }).then(function () { ME = EV = null; return loadMe(); })
        .then(function () { return { ok: true, id: ME.id, token: "fb", sum: sumOf(ME) }; });
    },
    siteResume: function () { return fbInit().then(function () { if (!uid()) return { ok: false }; return loadMe().then(function () { return { ok: true, id: ME.id, sum: sumOf(ME) }; }); }); },
    siteLogout: function () { return fbInit().then(function () { ME = EV = null; return AU.signOut(); }).then(function () { return { ok: true }; }); },
    siteSave: function (id, t, batch) {
      return need().then(loadEv).then(function () { var ch = applyBatch(batch || []); return writeBatch(ch).then(function () { return { ok: true, took: (batch || []).length }; }); });
    },
    siteMe: function () {
      return need().then(loadEv).then(function () {
        var w = []; Object.keys(EV).forEach(function (g) { Object.keys(EV[g]).forEach(function (k) { if (!EV[g][k][1]) w.push([k, EV[g][k][3]]); }); });
        w.sort(function (a, b) { return b[1] - a[1]; });
        return { ok: true, sum: sumOf(ME), wrong: w.slice(0, 200).map(function (x) { return x[0]; }) };
      });
    },
    siteAssignments: function () {
      /* v208: 내 문서를 다시 읽는다 — 선생님이 돌려준 글(rt)과 다시 내게 한 과제가 새로 고치지 않아도 보이게 */
      return need().then(function () { return Promise.all([DB.collection("asg").orderBy("created").get(), uref().get().catch(function () { return null; })]); }).then(function (x) {
        var q = x[0], me = x[1] && x[1].exists ? x[1].data() || {} : null; if (me) { ME.sub = me.sub || {}; ME.rt = me.rt || {}; ME.ex = me.ex || {}; ME.cls = me.cls || ""; }
        var list = []; q.forEach(function (d) { var a = d.data(); a.id = d.id; if (!a.cls || inCls(ME.cls, a.cls)) { a.rt = (ME.rt || {})[a.id] || null; list.push(a); } });
        return Promise.all(list.map(function (a) {
          var s = ME.sub[a.id]; a.done = s ? { at: s.at, sc: s.sc, n: s.n, ans: s.ans || {} } : null; a.st = (ME.ex || {})[a.id] || 0;
          if (!s) return a;
          return DB.collection("asgKey").doc(a.id).get().then(function (k) { a.key = (k.data() || {}).key || {};
            if (a.done.sc == null && Object.keys(a.key).length) { var s2 = score(a.items, a.key, a.done.ans); a.done.sc = s2.sc; a.done.n = s2.n; }   /* v199: 마감 뒤 공개된 정답으로 채점 */
            return a; }).catch(function () { return a; });
        }));
      }).then(function (list) { return { ok: true, list: list }; });
    },
    siteSubmit: function (id, t, aid, ans) {
      var clean = {}, A = null, at = 0;
      Object.keys(ans || {}).forEach(function (k) { var v = ans[k]; clean[k] = typeof v === "number" ? v : String(v || "").slice(0, /^seo:form:/.test(k) ? 4000 : 1500); });
      return need().then(function () { return Promise.all([DB.collection("asg").doc(aid).get(), srvNow()]); }).then(function (x) {
        var d = x[0]; if (!d.exists) throw { code: "gone" }; A = d.data(); at = x[1];
        var o = {}; o[uid()] = { at: at, ans: clean, id: ME.id };
        return DB.collection("subs").doc(aid).set(o, { merge: true });
      }).then(function () {
        /* v199: '마감 뒤 정답 공개' 과제는 마감 전에 정답을 읽지 못한다 — 그때는 채점을 미룬다(sc: null) */
        return DB.collection("asgKey").doc(aid).get().then(function (k) { return (k.data() || {}).key || {}; }, function () { return null; });
      }).then(function (key) {
        var hid = !key; key = key || {};
        var s = score(A.items, key, clean), nq = A.items.filter(function (it) { return it.nc; }).length;
        var batch = hid ? [] : A.items.filter(function (it) { return it.nc && key[it.k]; }).map(function (it) { return { k: it.k, ok: +clean[it.k] === key[it.k], t: at, a: it.a || "" }; });
        return loadEv().then(function () {
          var ch = applyBatch(batch), done = hid ? { at: at, sc: null, n: nq, ans: clean } : { at: at, sc: s.sc, n: s.n, ans: clean };
          ME.sub[aid] = done; var ex = {}; ex["sub." + aid] = done;
          return writeBatch(ch, ex).then(function () { return { ok: true, sc: done.sc, n: done.n, key: key, done: done }; });
        });
      }).catch(function (e) {
        if (e && e.code === "gone") return { ok: false, msg: "없어진 과제예요." };
        if (e && /permission-denied/.test(e.code || "")) {
          if (ME && ME.sub && ME.sub[aid]) return { ok: false, msg: "이미 제출한 과제예요." };
          if (A && dlA(A) && Date.now() > dlA(A)) return { ok: false, msg: "마감이 지나 이 과제는 더 받지 않아요." };
          return { ok: false, msg: "제출하지 못했어요. 이미 냈거나, 내 학급 과제가 아니거나, 기기 시계가 많이 틀려요(시계를 맞춘 뒤 다시 눌러 주세요)." };
        }
        throw e;
      });
    },
    /* v106: 모의고사 시작 — 시작 시각을 내 문서에 적는다(다른 기기에서 이어 풀어도 같은 시각). 이미 시작했으면 그 시각을 돌려준다 */
    siteExamStart: function (id, t, aid) {
      aid = String(aid || ""); if (!/^s\d{6,}$/.test(aid)) return Promise.resolve({ ok: false, msg: "없는 모의고사예요." });
      return need().then(function () { return uref().get(); }).then(function (d) {
        var ex = (d.data() || {}).ex || {}; ME.ex = ex;
        if (ex[aid]) return { ok: true, st: ex[aid] };
        /* v199: 서버 시각으로 적고, 고칠 수 없는 exst/{과제}_{나} 에도 남긴다(선생님 표의 걸린 시간·시간 넘김). 규칙을 아직 안 바꿨으면 exst 는 건너뛴다 */
        return srvNow().then(function (now) {
          var up = {}; up["ex." + aid] = now; ex[aid] = now;
          return Promise.all([uref().update(up), DB.collection("exst").doc(aid + "_" + uid()).set({ a: aid, u: uid(), at: now }).catch(function () { return null; })]).then(function () { return { ok: true, st: now }; });
        });
      });
    },
    siteNotices: function () {
      return need().then(function () { return DB.collection("notices").orderBy("created").get(); }).then(function (q) { var l = [], mine = ME.cls || ""; q.forEach(function (d) { var x = d.data(); x.id = d.id; if (!x.cls || inCls(mine, x.cls)) l.push(x); }); return { ok: true, list: l }; });
    },
    teacherPing: function () {
      return fbInit().then(function () {
        if (!uid()) return { ok: false, msg: "먼저 선생님 아이디로 들어가 주세요." };
        var no = { ok: false, msg: "선생님으로 등록되지 않은 아이디예요. 관리자에게 선생님 등록을 부탁해 주세요." };
        return DB.collection("admins").doc(uid()).get().catch(function () { return null; }).then(function (a) {
          if (a && a.exists) { ISADM = true; return { ok: true, admin: true }; }
          return DB.collection("teachers").doc(uid()).get().then(function (d) { if (!d.exists) return no; return permGet().then(function (p) { MYPERM = p[uid()] || {}; return { ok: true, admin: false, perm: MYPERM }; }); }).catch(function () { return no; });
        });
      });
    },
    teacherSite: function () {
      var rows, asg = [], CL = {}, PM = {}, TL = [];
      return fbInit().then(teacherRows).then(function (r) {
        rows = r; if (!ISADM) return null;
        return DB.collection("teachers").get().then(function (q) { var t = {}; q.forEach(function (d) { t[d.id] = 1; });
          rows.forEach(function (x) { if (t[x.uid] && !x.tch) uref(x.uid).update({ tch: 1 }).catch(function () {}); });
          TL = rows.filter(function (x) { return t[x.uid]; }).map(function (x) { return { uid: x.uid, id: x.id, name: x.name }; });
          rows = rows.filter(function (x) { return !t[x.uid]; }); });
      }).then(permGet).then(function (p) { PM = p; MYPERM = ISADM ? {} : (p[uid()] || {}); }).then(clsGet).then(function (c) {
        CL = c;
        if (!ISADM) return null;
        uref().update({ tch: 1 }).catch(function () {});
        /* 관리자: 학급 목록에 없는 옛 반 이름은 관리자 학급으로 넣어 둔다 */
        var have = {}, add = false; Object.keys(CL).forEach(function (k) { have[CL[k].name] = 1; });
        rows.forEach(function (r) { clsOf(r.sum.cls).forEach(function (n) { if (!have[n]) { have[n] = 1; add = true; CL["c" + Date.now() + Object.keys(CL).length] = { name: n, own: uid(), ownId: myId(), ownName: "", at: Date.now() }; } }); });
        return add ? clsDoc().set({ c: CL }).catch(function () { return null; }) : null;
      }).then(function () { return DB.collection("asg").orderBy("created").get(); }).then(function (q) {
        q.forEach(function (d) { var a = d.data(); a.id = d.id; asg.push(a); });
        /* v201: 예전 과제(마감일만 있고 dl 없음)에 마감 끝 시각을 적어 둔다 — 서버 규칙이 dl 로 마감 뒤 제출을 막는다 */
        asg.forEach(function (a) { if (a.due && !a.dl && (ISADM || a.by === uid())) { var v = dlOf(a.due); if (v) { a.dl = v; DB.collection("asg").doc(a.id).update({ dl: v }).catch(function () {}); } } });
        return Promise.all(asg.map(function (a) {
          var X = a.mode === "exam" && a.min > 0;
          /* v199: 모의고사 시작 시각은 학생이 고칠 수 없는 exst 를 먼저 본다(없으면 예전처럼 학생 문서의 ex) */
          var est = X ? DB.collection("exst").where("a", "==", a.id).get().then(function (q2) { var m = {}; q2.forEach(function (d) { var x = d.data() || {}; if (x.u) m[x.u] = +x.at || 0; }); return m; }).catch(function () { return {}; }) : Promise.resolve({});
          return Promise.all([DB.collection("asgKey").doc(a.id).get(), DB.collection("subs").doc(a.id).get(), est]).then(function (x) {
            a.key = (x[0].data() || {}).key || {}; var subs = x[1].data() || {}, ES = x[2], dl = dlA(a);
            a.resp = respOf(a.items, subs); a.nsub = Object.keys(subs).length;
            rows.forEach(function (r) { var s = subs[r.uid]; if (s) { var sc = score(a.items, a.key, s.ans || {}), at = +s.at || 0, st = ES[r.uid] || (r.ex || {})[a.id] || 0;
              r.sub[a.id] = { at: at, sc: sc.sc, n: sc.n, ans: s.ans || {}, dur: st && at > st ? at - st : 0, late: dl && at > dl ? 1 : 0, over: X && st && at > st + a.min * 60000 + 60000 ? 1 : 0, sure: X ? (ES[r.uid] ? 1 : 0) : 1 }; } });
          });
        }));
      }).then(function () { return DB.collection("notices").orderBy("created").get(); }).then(function (q) {
        var nt = []; q.forEach(function (d) { var x = d.data(); x.id = d.id; nt.push(x); });
        return statDoc().get().then(function (d) { return (d.data() || {}).it || {}; }).catch(function () { return {}; }).then(function (stat) {
          TROWS = rows; return { ok: true, at: Date.now(), rows: rows, asg: asg, nt: nt, g: G, stat: stat, cls: CL, perm: PM, tch: TL, me: { uid: uid(), id: myId(), name: (ME && ME.name) || "", admin: ISADM, perm: MYPERM } };
        });
      });
    },
    teacherStudent: function (pw, id) {
      var r = (TROWS || []).filter(function (x) { return x.id === id; })[0];
      if (!r) return Promise.resolve({ ok: false, msg: "없는 학생이에요." });
      return uref(r.uid).collection("ev").get().then(function (q) {
        var ev = []; q.forEach(function (d) { var m = (d.data() || {}).m || {}; Object.keys(m).forEach(function (k) { var e = m[k]; ev.push({ k: k, f: e[0], o: e[1], c: e[2], t: e[3], a: e[4] || "", p1: e[5] || 0, p: e[6] || e[5] || 0 }); }); });
        ev.sort(function (a, b) { return b.t - a.t; });
        return { ok: true, id: id, sum: r.sum, ev: ev.slice(0, 300), sub: r.sub };
      });
    },
    /* v110: 혼자 푼 문제의 첫 응답 — 학생들(ids)의 기록에서 문항·선택지별로 센다. {문항키: {c:[0,①..⑤], ok(첫 풀이에 맞힌 수), ans(맞힌 학생이 고른 번호), a(영역)}} */
    teacherChoices: function (pw, ids) {
      var want = {}; (ids || []).forEach(function (x) { want[x] = 1; });
      var rows = (TROWS || []).filter(function (r) { return !ids || want[r.id]; }).slice(0, 400), m = {};
      return Promise.all(rows.map(function (r) {
        return uref(r.uid).collection("ev").get().then(function (q) {
          q.forEach(function (d) { var mm = (d.data() || {}).m || {}; Object.keys(mm).forEach(function (k) {
            var e = mm[k], c = +e[5]; if (!(c >= 1 && c <= 5)) return;
            var o = m[k] || (m[k] = { c: [0, 0, 0, 0, 0, 0], ok: 0, ans: 0, a: e[4] || "" });
            o.c[c]++; if (e[0]) { o.ok++; o.ans = c; }
          }); });
        }).catch(function () { return null; });
      })).then(function () { return { ok: true, m: m, n: rows.length }; });
    },
    saveSiteAssign: function (pw, a) {
      if (off("asg")) return Promise.resolve(NOPERM);
      a = a || {}; var items = cleanItems(a.items);
      if (!items.length) return Promise.resolve({ ok: false, msg: "문제를 한 개 이상 넣어 주세요." });
      var key = {}; items.forEach(function (it) { var v = +((a.key || {})[it.k]); if (it.nc && v >= 1 && v <= it.nc) key[it.k] = v; });
      var id = /^s\d{6,}$/.test(String(a.id || "")) ? a.id : "s" + Date.now(), wb = DB.batch();
      var doc = { title: String(a.title || "").trim().slice(0, 60) || "선생님이 낸 과제", msg: String(a.msg || "").trim().slice(0, 400),
        due: /^\d{4}-\d{2}-\d{2}$/.test(String(a.due || "")) ? a.due : "", cls: String(a.cls || "").trim().slice(0, 20), items: items, created: Date.now(), by: uid(), byId: myId() };
      if (ME && ME.name) doc.bn = String(ME.name).slice(0, 20);   /* v200: 낸 선생님 이름(부장·다른 선생님 화면에 보임) */
      doc.theme = themeClean(a.theme) || themeAuto(items, doc.cls, "");   /* v193 */
      doc.dl = dlOf(doc.due); if (doc.dl && a.ka) doc.ka = 1; if (doc.dl && a.lk) doc.lk = 1;   /* v199: 마감 끝 시각, 정답은 마감 뒤 공개, 마감 뒤 받지 않기 */
      var fl = (Array.isArray(a.files) ? a.files : []).filter(function (f) { return f && /^f[0-9a-z]{6,20}$/.test(f.id || "") && f.n >= 1 && f.n <= 20; }).slice(0, 5).map(function (f) { return { id: f.id, name: String(f.name || "파일").slice(0, 120), size: +f.size || 0, type: String(f.type || "").slice(0, 100), n: +f.n }; });
      if (fl.length) doc.files = fl;   /* v198: 과제에 붙인 첨부파일(참고 자료·문제지) */
      var mn = Math.round(+a.min || 0);
      if (a.mode === "exam") { if (!(mn >= 1)) return Promise.resolve({ ok: false, msg: "모의고사는 제한 시간(분)을 넣어 주세요." }); doc.mode = "exam"; doc.min = Math.min(300, mn); }
      wb.set(DB.collection("asg").doc(id), doc);
      wb.set(DB.collection("asgKey").doc(id), { key: key });
      return wb.commit().then(function () { return { ok: true, id: id }; });
    },
    /* v195: 선생님이 만든 과제 테마 목록 — asgKey/_th_<uid> {list:[…]}. 없으면 기본 목록 */
    themeGet: function () { return fbInit().then(function () { return DB.collection("asgKey").doc("_th_" + uid()).get(); }).then(function (d) { var l = (d.exists && (d.data() || {}).list) || null; return { ok: true, list: Array.isArray(l) ? l : null }; }); },
    themeSave: function (pw, list) {
      var seen = {}, l = (list || []).map(themeClean).filter(function (t) { if (!t || seen[t]) return false; seen[t] = 1; return true; }).slice(0, 60);
      return fbInit().then(function () { return DB.collection("asgKey").doc("_th_" + uid()).set({ list: l, at: Date.now() }); }).then(function () { THL = l; return { ok: true, list: l }; });
    },
    /* v193: 제목·테마 고치기 — 관리자는 모든 과제, 선생님은 자기가 낸 과제 */
    editSiteAssign: function (pw, aid, o) {
      aid = String(aid || ""); o = o || {}; if (!/^s\d{6,}$/.test(aid)) return Promise.resolve({ ok: false, msg: "없는 과제예요." });
      return fbInit().then(function () { return DB.collection("asg").doc(aid).get(); }).then(function (d) {
        if (!d.exists) return { ok: false, msg: "없어진 과제예요." };
        if (!ISADM && (d.data() || {}).by !== uid()) return { ok: false, msg: "다른 선생님이 낸 과제는 관리자만 고칠 수 있어요." };
        var up = {};
        if (o.title != null) { up.title = String(o.title).trim().slice(0, 60); if (!up.title) return { ok: false, msg: "제목을 적어 주세요." }; }
        if (o.theme != null) { up.theme = themeClean(o.theme); if (!up.theme) return { ok: false, msg: "테마를 적어 주세요." }; }
        /* v199: 낸 뒤에도 안내 말·마감일·정답 공개·마감 뒤 받기를 고친다 */
        if (o.msg != null) up.msg = String(o.msg).trim().slice(0, 400);
        if (o.due != null) { up.due = /^\d{4}-\d{2}-\d{2}$/.test(String(o.due)) ? String(o.due) : ""; up.dl = dlOf(up.due); }
        /* v211: 낸 뒤에도 학급을 바꾼다. 낸 답(subs)은 그대로 두므로 되돌리면 다시 보인다. '모든 학생'은 관리자만, 과제방은 학급이 꼭 있어야 한다 */
        if (o.cls != null) {
          var c0 = String((d.data() || {}).cls || ""), c1 = String(o.cls).trim().slice(0, 20);
          if (c1 !== c0) {
            if (!c1 && (d.data() || {}).kind === "form") return { ok: false, msg: "과제방은 학급을 골라야 해요." };
            if (!c1 && !ISADM) return { ok: false, msg: "모든 학생에게 내는 것은 관리자만 할 수 있어요." };
            up.cls = c1;
          }
        }
        var dl0 = up.dl != null ? up.dl : dlA(d.data() || {});
        if (o.ka != null || up.dl === 0) up.ka = o.ka && dl0 ? 1 : 0;
        if (o.lk != null || up.dl === 0) up.lk = o.lk && dl0 ? 1 : 0;
        if (!Object.keys(up).length) return { ok: true };
        return DB.collection("asg").doc(aid).update(up).then(function () { return { ok: true, up: up }; });
      });
    },
    deleteSiteAssign: function (pw, aid) {
      aid = String(aid || ""); if (!/^s\d{6,}$/.test(aid)) return Promise.resolve({ ok: false, msg: "없는 과제예요." });
      /* v199: 다른 선생님이 낸 과제는 관리자만 지운다(규칙도 같음) */
      return fbInit().then(function () { return DB.collection("asg").doc(aid).get(); }).then(function (d0) {
        if (d0.exists && !ISADM && (d0.data() || {}).by !== uid()) return { ok: false, msg: "다른 선생님이 낸 과제는 관리자만 지울 수 있어요." };
      /* v106: 지우기 전에 선택지별 응답 수와 '낸 적 있는 문항'을 보관함(asgKey/_stat, 선생님만 읽음)에 더해 둔다 */
      var keep = Promise.all([DB.collection("asg").doc(aid).get(), DB.collection("asgKey").doc(aid).get(), DB.collection("subs").doc(aid).get(), statDoc().get()]).then(function (x) {
        var a = x[0].data() || {}, key = (x[1].data() || {}).key || {}, old = (x[3].data() || {}).it || {}, resp = respOf(a.items, x[2].data() || {}), it = {};
        (a.items || []).forEach(function (q) {
          if (a.kind === "seo" || a.kind === "form") return;   /* v180: 서·논술형 문항은 응답 보관함에 넣지 않는다 */
          var o = old[q.k] || {}, c = (o.c || [0, 0, 0, 0, 0, 0]).slice(0, 6), r = resp[q.k];
          if (r) for (var i = 0; i < 6; i++) c[i] = (+c[i] || 0) + r[i];
          it[q.k] = { t: String(q.title || "").slice(0, 80), a: String(q.a || "").slice(0, 30), nc: q.nc || 0, ans: key[q.k] || o.ans || 0, c: c, u: (o.u || 0) + 1, at: a.created || Date.now() };
        });
        return Object.keys(it).length ? statDoc().set({ it: it }, { merge: true }) : null;
      }).catch(function () { return null; });
      keep = keep.then(function () { return DB.collection("walls").doc(aid).delete().catch(function () {}); });   /* v208: 담벼락 */
      return keep.then(function () { return DB.collection("asg").get().then(function (q) { var mine = [], used = {}; q.forEach(function (d) { (d.data().files || []).forEach(function (f) { if (d.id === aid) mine.push(f); else used[f.id] = 1; }); }); return Promise.all(mine.filter(function (f) { return !used[f.id]; }).map(fileDel)); }).catch(function () {}); }).then(function () {   /* v197: 첨부파일 조각도 */
        var wb = DB.batch(); ["asg", "asgKey", "subs"].forEach(function (c) { wb.delete(DB.collection(c).doc(aid)); });
        wb.delete(seoG(aid));   /* v180: 서·논술형 채점 자료도 함께 */
        return wb.commit();
      }).then(function () { return FBA.teacherSite(); }).then(function (r) { return { ok: true, list: r.asg, stat: r.stat }; });
      });
    },
    /* v199: 다시 풀게 하기 — 한 학생의 제출을 지운다(subs 칸, 학생 문서의 sub·ex, 모의고사 시작 exst). 과제를 낸 선생님과 관리자만 */
    resetSub: function (pw, aid, su) {
      aid = String(aid || ""); su = String(su || "");
      if (!/^s\d{6,}$/.test(aid) || !/^[A-Za-z0-9]{10,40}$/.test(su)) return Promise.resolve({ ok: false, msg: "없는 과제예요." });
      return fbInit().then(function () { return DB.collection("asg").doc(aid).get(); }).then(function (d) {
        if (!d.exists) return { ok: false, msg: "없어진 과제예요." };
        if (!ISADM && (d.data() || {}).by !== uid()) return { ok: false, msg: "과제를 낸 선생님이나 관리자만 할 수 있어요." };
        var A = d.data() || {}, gone = "", FV = firebase.firestore.FieldValue, o = {}, p = {}; o[su] = FV.delete(); p["sub." + aid] = FV.delete(); p["ex." + aid] = FV.delete(); p["rt." + aid] = FV.delete();
        if (A.kind === "form") { var g0 = {}; g0[su] = FV.delete(); seoG(aid).set({ r: g0 }, { merge: true }).catch(function () {}); }   /* v208: 돌려준 기록도 */
        return (A.wall ? DB.collection("subs").doc(aid).get().then(function (s) { var n = ((s.data() || {})[su] || {}).ans || {}; gone = JSON.stringify((A.items || []).map(function (i) { return String(n[i.k] == null ? "" : n[i.k]).trim(); })); }) : Promise.resolve()).then(function () {
        var wb = DB.batch(); wb.update(DB.collection("subs").doc(aid), o); wb.update(uref(su), p); wb.delete(DB.collection("exst").doc(aid + "_" + su));
        return wb.commit().catch(function () { var w2 = DB.batch(); w2.update(DB.collection("subs").doc(aid), o); w2.update(uref(su), p); return w2.commit(); })   /* 규칙을 아직 안 바꿨으면 exst 없이 */
          .then(function () { return A.wall ? wallCut(aid, gone) : null; }).then(function () { return { ok: true }; });
        });
      });
    },
    /* v180: 서·논술형(곶 됴코 여름 하ᄂᆞ니) — 기준표로 채점. js 는 /seonsul-korean/js/seo.js (KMA.seo 로 부른다)
       asg/{과제}: 보통 과제와 같은 틀(문항은 서술형 nc:0, 학생은 '과제'에서 써서 냄) + kind:"seo", pts{문항 번호:배점}. 공개한 뒤에만 rel(시각)·rb(채점 요소)·ex(예시 답)
       asgKey/_g_{과제}: 선생님만 읽음 — rb{문항:[{t,p}]}·ex·memo·g{학생:{문항:{e,c,fb}}}·p{종이 답안지:{no,uid,t{문항:옮긴 글}}}
         (채점 요소는 답을 알려 주므로 공개 전에는 학생이 읽는 asg 에 두지 않는다)
       공개하면 users/{uid}.seo.{과제} 에 그 학생의 결과를 적는다(학생은 자기 것만 읽음) */
    seoSave: function (pw, a) {
      if (off("asg")) return Promise.resolve(NOPERM);
      a = a || {}; var old = seoId(a.id), id = old || "s" + Date.now(), items = [], rb = {}, ex = {}, memo = {}, pts = {};
      (a.qs || []).slice(0, 20).forEach(function (q) {
        var ask = String(q.ask || "").trim().slice(0, 600);
        var els = (q.rb || []).slice(0, 8).map(function (e) { return { t: String(e.t || "").trim().slice(0, 120), p: Math.max(0, Math.min(100, Math.round(+e.p || 0))) }; }).filter(function (e) { return e.t; });
        if (!ask || !els.length) return;
        var n = items.length + 1;
        items.push({ k: "seo:" + id + ":" + n, a: "서·논술형", title: "서·논술형 [" + els.reduce(function (x, e) { return x + e.p; }, 0) + "점]", topic: "", src: "", nc: 0, q: [], p: null, gm: null, txt: { pk: "", pas: "", ask: ask, body: String(q.body || "").trim().slice(0, 4000), ch: [] } });
        rb[n] = els; ex[n] = String(q.ex || "").trim().slice(0, 1500); memo[n] = String(q.memo || "").trim().slice(0, 1000);
        pts[n] = els.reduce(function (x, e) { return x + e.p; }, 0);
      });
      if (!items.length) return Promise.resolve({ ok: false, msg: "문항과 채점 요소를 한 개 이상 넣어 주세요." });
      var doc = { title: String(a.title || "").trim().slice(0, 60) || "서·논술형 평가", msg: String(a.msg || "").trim().slice(0, 400),
        due: /^\d{4}-\d{2}-\d{2}$/.test(String(a.due || "")) ? a.due : "", cls: String(a.cls || "").trim().slice(0, 20), items: items, kind: "seo", pts: pts, paper: a.paper ? 1 : 0 };
      return fbInit().then(function () {
        if (!old) {
          doc.created = Date.now(); doc.by = uid(); doc.byId = myId();
          var wb = DB.batch(); wb.set(DB.collection("asg").doc(id), doc); wb.set(DB.collection("asgKey").doc(id), { key: {} }); wb.set(seoG(id), { rb: rb, ex: ex, memo: memo });
          return wb.commit();
        }
        return DB.collection("asg").doc(id).get().then(function (d) {
          if (!d.exists) throw { code: "gone" };
          if (((d.data() || {}).items || []).length !== items.length) throw { code: "count" };
          if ((d.data() || {}).rel) { doc.rb = rb; doc.ex = ex; }   /* 이미 공개한 평가는 학생이 보는 기준표·예시 답도 함께 고친다 */
          return DB.collection("asg").doc(id).update(doc);
        }).then(function () { return seoG(id).set({ rb: rb, ex: ex, memo: memo }, { merge: true }); });
      }).then(function () { return { ok: true, id: id }; }).catch(function (e) {
        if (e && e.code === "gone") return { ok: false, msg: "없어진 평가예요." };
        if (e && e.code === "count") return { ok: false, msg: "이미 낸 평가는 문항 수를 바꿀 수 없어요." };
        throw e;
      });
    },
    seoList: function () {
      return fbInit().then(function () { return DB.collection("asg").orderBy("created").get(); }).then(function (q) {
        var list = []; q.forEach(function (d) { var a = d.data() || {}; if (a.kind === "seo") list.push({ id: d.id, title: a.title || "", cls: a.cls || "", due: a.due || "", created: a.created || 0, rel: a.rel || 0, n: (a.items || []).length, paper: a.paper || 0 }); });
        return { ok: true, list: list };
      });
    },
    seoLoad: function (pw, aid) {
      aid = seoId(aid); if (!aid) return Promise.resolve({ ok: false, msg: "없는 평가예요." });
      return fbInit().then(function () { return Promise.all([DB.collection("asg").doc(aid).get(), seoG(aid).get(), DB.collection("subs").doc(aid).get(), teacherRows()]); }).then(function (x) {
        if (!x[0].exists) return { ok: false, msg: "없어진 평가예요." };
        var a = x[0].data() || {}; a.id = aid;
        var rows = x[3].filter(function (r) { return !r.tch && (!a.cls || inCls(r.sum.cls, a.cls)); }).map(function (r) { return { uid: r.uid, id: r.id, name: r.name }; });
        return { ok: true, a: a, g: x[1].data() || {}, subs: x[2].data() || {}, rows: rows };
      });
    },
    /* patch = { g:{학생:{문항:{e,c,fb}}}, p:{종이 답안지:{…}} } 를 합쳐 적는다. del = [["p", 답안지], ["g", 학생]] 은 지운다 */
    seoPut: function (pw, aid, patch, del) {
      aid = seoId(aid); if (!aid) return Promise.resolve({ ok: false, msg: "없는 평가예요." });
      patch = patch || {}; var o = {}; if (patch.g) o.g = patch.g; if (patch.p) o.p = patch.p;
      var ds = (del || []).filter(function (d) { return d && (d[0] === "p" || d[0] === "g") && /^[A-Za-z0-9_]{1,40}$/.test(String(d[1])); });
      return fbInit().then(function () { return Object.keys(o).length ? seoG(aid).set(o, { merge: true }) : null; }).then(function () {
        if (!ds.length) return null;
        var args = []; ds.forEach(function (d) { args.push(new firebase.firestore.FieldPath(d[0], String(d[1])), firebase.firestore.FieldValue.delete()); });
        var ref = seoG(aid); return ref.update.apply(ref, args);
      }).then(function () { return { ok: true }; });
    },
    /* 공개: res = { 학생 uid: { sc, max, q:{문항:{e,sc,fb}}, t:{문항: 종이 답안을 옮긴 글} } } */
    seoRelease: function (pw, aid, res) {
      aid = seoId(aid); if (!aid) return Promise.resolve({ ok: false, msg: "없는 평가예요." });
      res = res || {}; var now = Date.now(), us = Object.keys(res).filter(function (u) { return /^[A-Za-z0-9]{10,40}$/.test(u); }), G0 = null, nOk = 0;
      return fbInit().then(function () { return seoG(aid).get(); }).then(function (d) {
        G0 = d.data() || {};
        /* 학생마다 따로 적는다 — 없어진 아이디 하나 때문에 모두 실패하지 않게 */
        return Promise.all(us.map(function (u) { var o = {}, r = res[u] || {}; o["seo." + aid] = { at: now, sc: +r.sc || 0, max: +r.max || 0, q: r.q || {}, t: r.t || {} };
          return uref(u).update(o).then(function () { return 1; }, function () { return 0; }); }));
      }).then(function (okv) { nOk = okv.filter(Boolean).length; if (us.length && !nOk) throw { code: "none" };
        return DB.collection("asg").doc(aid).update({ rel: now, rb: G0.rb || {}, ex: G0.ex || {} }); })
        .then(function () { return seoG(aid).set({ rel: now }, { merge: true }); }).then(function () { return { ok: true, at: now, n: nOk, miss: us.length - nOk }; })
        .catch(function (e) { if (e && e.code === "none") return { ok: false, msg: "학생 기록에 적지 못했어요. 선생님 아이디로 다시 로그인해 주세요." }; throw e; });
    },
    seoDelete: function (pw, aid) {
      aid = seoId(aid); if (!aid) return Promise.resolve({ ok: false, msg: "없는 평가예요." });
      if (off("asg")) return Promise.resolve(NOPERM);
      return fbInit().then(function () { var wb = DB.batch(); ["asg", "asgKey", "subs"].forEach(function (c) { wb.delete(DB.collection(c).doc(aid)); }); wb.delete(seoG(aid)); return wb.commit(); }).then(function () { return { ok: true }; });
    },
    /* 학생: 내 서·논술형 평가 목록, 한 평가의 내 결과 */
    seoMyList: function () {
      return need().then(function () { return Promise.all([DB.collection("asg").orderBy("created").get(), uref().get()]); }).then(function (x) {
        var u = x[1].data() || {}, list = [];
        x[0].forEach(function (d) { var a = d.data() || {}; if (a.kind !== "seo" || (a.cls && !inCls(u.cls, a.cls))) return;
          list.push({ id: d.id, title: a.title || "", due: a.due || "", n: (a.items || []).length, done: !!(u.sub || {})[d.id], res: !!(u.seo || {})[d.id], rel: a.rel || 0 }); });
        return { ok: true, list: list };
      });
    },
    seoMine: function (aid) {
      aid = seoId(aid); if (!aid) return Promise.resolve({ ok: false, msg: "없는 평가예요." });
      return need().then(function () { return Promise.all([DB.collection("asg").doc(aid).get(), uref().get()]); }).then(function (x) {
        if (!x[0].exists) return { ok: false, msg: "없어진 평가예요." };
        var a = x[0].data() || {}, u = x[1].data() || {}; a.id = aid;
        return { ok: true, a: a, mine: (u.seo || {})[aid] || null, ans: ((u.sub || {})[aid] || {}).ans || {} };
      });
    },
    /* v104: 이름 — 학생이 스스로(siteSetName), 선생님이 학생 것을(setName) */
    siteSetName: function (name) {
      name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 20); if (!name) return Promise.resolve({ ok: false, msg: "이름을 적어 주세요." });
      return need().then(function () { return uref(uid()).update({ name: name }); }).then(function () { ME.name = name; return { ok: true, sum: sumOf(ME) }; });
    },
    setName: function (pw, id, name) {
      var r = (TROWS || []).filter(function (x) { return x.id === id; })[0]; if (!r) return Promise.resolve({ ok: false, msg: "없는 학생이에요." });
      name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 20);
      return uref(r.uid).update({ name: name }).then(function () { r.name = name; return { ok: true }; });
    },
    setClass: function (pw, id, cls) {
      var r = (TROWS || []).filter(function (x) { return x.id === id; })[0]; if (!r) return Promise.resolve({ ok: false, msg: "없는 학생이에요." });
      /* 학급 이름 하나 또는 여러 개(배열·줄바꿈). 같은 이름은 한 번만, 여덟 개까지 */
      var seen = {}, list = (Array.isArray(cls) ? cls : clsOf(cls)).map(function (x) { return String(x || "").replace(/\s+/g, " ").trim().slice(0, 20); }).filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 8), v = list.join("\n");
      return uref(r.uid).update({ cls: v }).then(function () { r.sum.cls = v; return { ok: true, cls: v }; });
    },
    /* v107: 학급 만들기·지우기, 내 학급 목록 */
    classSave: function (pw, name) {
      if (off("cls")) return Promise.resolve(NOPERM);
      name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 20); if (!name) return Promise.resolve({ ok: false, msg: "학급 이름을 적어 주세요." });
      return need().then(clsGet).then(function (c) {
        if (Object.keys(c).some(function (k) { return c[k].name === name; })) return { ok: false, msg: "이미 있는 학급 이름이에요." };
        c["c" + Date.now()] = { name: name, own: uid(), ownId: myId(), ownName: (ME && ME.name) || "", at: Date.now() };
        return clsDoc().set({ c: c }).then(function () { return { ok: true, cls: c }; });
      });
    },
    /* v117: 관리자가 학급의 담임을 바꾼다 — 담임은 관리자 자신이거나 선생님으로 등록된 아이디 */
    classOwner: function (pw, cid, tuid) {
      if (!ISADM) return Promise.resolve({ ok: false, msg: "관리자만 담임을 바꿀 수 있어요." });
      tuid = String(tuid || "");
      var who = tuid === uid() ? Promise.resolve({ id: myId(), name: (ME && ME.name) || "" })
        : DB.collection("teachers").doc(tuid).get().then(function (t) {
          if (!t.exists) return null;
          return uref(tuid).get().then(function (u) { var x = u.data() || {}; return { id: x.id || (t.data() || {}).id || "?", name: x.name || "" }; });
        });
      return who.then(function (w) {
        if (!w) return { ok: false, msg: "선생님으로 등록된 아이디가 아니에요." };
        return clsDoc().get().then(function (d) {
          var c = (d.data() || {}).c || {};
          if (!c[cid]) return { ok: false, msg: "없는 학급이에요." };
          c[cid].own = tuid; c[cid].ownId = w.id; c[cid].ownName = w.name;
          return clsDoc().set({ c: c }).then(function () { return { ok: true, cls: c }; });
        });
      });
    },
    classDelete: function (pw, cid) {
      return clsGet().then(function (c) {
        var x = c[cid]; if (!x) return { ok: false, msg: "없는 학급이에요." };
        if (x.own !== uid() && !ISADM) return { ok: false, msg: "담임 선생님이나 관리자만 지울 수 있어요." };
        delete c[cid];
        var wb = DB.batch(); (TROWS || []).filter(function (r) { return inCls(r.sum.cls, x.name); }).slice(0, 400).forEach(function (r) { var v = clsOf(r.sum.cls).filter(function (n) { return n !== x.name; }).join("\n"); r.sum.cls = v; wb.update(uref(r.uid), { cls: v }); });
        wb.set(clsDoc(), { c: c });
        return wb.commit().then(function () { return { ok: true, cls: c }; });
      });
    },
    teacherClasses: function () {
      return fbInit().then(function () { return DB.collection("admins").doc(uid()).get().catch(function () { return null; }); }).then(function (a) {
        var adm = !!(a && a.exists);
        return clsGet().then(function (c) { return { ok: true, admin: adm, list: Object.keys(c).map(function (k) { return c[k]; }).filter(function (x) { return adm || x.own === uid(); }).map(function (x) { return x.name; }).sort() }; });
      });
    },
    saveNotice: function (pw, n) {
      if (off("nt")) return Promise.resolve(NOPERM);
      n = n || {}; var t = String(n.title || "").trim().slice(0, 60); if (!t) return Promise.resolve({ ok: false, msg: "제목을 적어 주세요." });
      return DB.collection("notices").doc("n" + Date.now()).set({ title: t, body: String(n.body || "").trim().slice(0, 1000), created: Date.now(), cls: String(n.cls || "").trim().slice(0, 20), by: uid(), byId: myId() })
        .then(function () { return FBA.siteNoticesT(); });
    },
    deleteNotice: function (pw, nid) { return DB.collection("notices").doc(nid).delete().then(function () { return FBA.siteNoticesT(); }); },
    siteNoticesT: function () { return DB.collection("notices").orderBy("created").get().then(function (q) { var l = []; q.forEach(function (d) { var x = d.data(); x.id = d.id; l.push(x); }); return { ok: true, list: l }; }); },
    /* 관리자: 선생님 목록·등록·해제 */
    setPerm: function (pw, tuid, perm) {
      if (!ISADM) return Promise.resolve({ ok: false, msg: "관리자만 바꿀 수 있어요." });
      var v = {}; ["asg", "nt", "cls", "rs", "live", "mv"].forEach(function (f) { v[f] = perm && perm[f] === 0 ? 0 : 1; });
      var part = {}; part[String(tuid)] = v;
      return permDoc().set({ p: part }, { merge: true }).then(function () { return { ok: true, perm: v }; });
    },
    /* v113: 선생님이 볼 과제(관리자: 모두, 선생님: 내가 냈거나 내 학급 것) + 정답 */
    teacherAssignments: function () {
      return FBA.teacherPing().then(function (pg) { if (!pg.ok) throw { code: "noteacher" }; return need(); }).then(function () { return Promise.all([DB.collection("asg").orderBy("created").get(), clsGet()]); }).then(function (r) {
        var mine = {}, me = uid(), list = []; Object.keys(r[1]).forEach(function (k) { if (r[1][k].own === me) mine[r[1][k].name] = 1; });
        r[0].forEach(function (d) { var a = d.data(); a.id = d.id; if (ISADM || a.by === me || (a.cls && mine[a.cls]) || (!a.by && !a.cls)) list.push(a); });
        return Promise.all(list.map(function (a) { a.t = 1; a.done = null; return DB.collection("asgKey").doc(a.id).get().then(function (k) { a.key = (k.data() || {}).key || {}; return a; }).catch(function () { a.key = {}; return a; }); }));
      }).then(function (list) { return { ok: true, list: list }; }).catch(function (e) { if (e && e.code === "noteacher") return { ok: true, list: [] }; throw e; });
    },
    teacherList: function () {
      /* v139: 선생님 본명도 함께(users/{uid}.name) — 관리 화면에 '본명 (아이디)'로 보인다 */
      return DB.collection("teachers").get().then(function (q) { var l = []; q.forEach(function (d) { var x = d.data() || {}; l.push({ uid: d.id, id: x.id || "?", at: x.at || 0, name: "" }); });
        return Promise.all(l.map(function (t) { return uref(t.uid).get().then(function (u) { t.name = ((u.data() || {}).name || "").trim(); }).catch(function () { return null; }); })).then(function () { return { ok: true, list: l }; }); });
    },
    teacherAdd: function (pw, id) {
      id = String(id || "").trim();
      return DB.collection("users").where("id", "==", id).get().then(function (q) {
        var d = q.docs.filter(function (x) { return !(x.data() || {}).moved; })[0];
        if (!d) return { ok: false, msg: "'" + id + "' 아이디가 없어요. 그 선생님이 사이트에서 아이디를 먼저 만들어야 해요." };
        return DB.collection("teachers").doc(d.id).set({ id: id, at: Date.now() }).then(function () { return uref(d.id).update({ tch: 1 }).catch(function () { return null; }); }).then(function () { return FBA.teacherList(); });
      });
    },
    teacherRemove: function (pw, tuid) {
      if (tuid === uid()) return Promise.resolve({ ok: false, msg: "자기 자신은 뺄 수 없어요." });
      return DB.collection("teachers").doc(tuid).delete().then(function () { return uref(tuid).update({ tch: 0 }).catch(function () { return null; }); }).then(function () { return FBA.teacherList(); });
    },
    /* 비밀번호를 잊은 학생: 새 아이디를 만들게 한 뒤, 옛 아이디의 기록을 새 아이디로 옮긴다 */
    moveStudent: function (pw, fromId, toId) {
      if (off("mv")) return Promise.resolve(NOPERM);
      var a = (TROWS || []).filter(function (x) { return x.id === fromId; })[0], b = (TROWS || []).filter(function (x) { return x.id === toId; })[0];
      if (!a || !b || a === b) return Promise.resolve({ ok: false, msg: "두 아이디를 확인해 주세요(새 아이디로 먼저 들어와 있어야 해요)." });
      var ua, ub, ea = {}, eb = {};
      return Promise.all([uref(a.uid).get(), uref(b.uid).get(), uref(a.uid).collection("ev").get(), uref(b.uid).collection("ev").get()]).then(function (x) {
        ua = x[0].data() || {}; ub = x[1].data() || {};
        x[2].forEach(function (d) { ea[d.id] = (d.data() || {}).m || {}; }); x[3].forEach(function (d) { eb[d.id] = (d.data() || {}).m || {}; });
        Object.keys(ea).forEach(function (g) { var m = eb[g] || (eb[g] = {}); Object.keys(ea[g]).forEach(function (k) { if (!m[k] || m[k][3] < ea[g][k][3]) m[k] = ea[g][k]; }); });
        var days = Object.assign({}, ub.days || {}); Object.keys(ua.days || {}).forEach(function (d) { days[d] = (days[d] || 0) + ua.days[d]; });
        var sub = Object.assign({}, ua.sub || {}, ub.sub || {});
        var wb = DB.batch();
        Object.keys(eb).forEach(function (g) { wb.set(uref(b.uid).collection("ev").doc(g), { m: eb[g] }); });
        wb.update(uref(b.uid), { agg: aggOf(eb), days: days, sub: sub, last: Math.max(ua.last || 0, ub.last || 0), cls: ua.cls || ub.cls || "" });
        wb.update(uref(a.uid), { moved: toId });
        return wb.commit();
      }).then(function () {
        return DB.collection("asg").get().then(function (q) {
          var ids = []; q.forEach(function (d) { ids.push(d.id); });
          return Promise.all(ids.map(function (aid) {
            return DB.collection("subs").doc(aid).get().then(function (s) { var x = s.data() || {}; if (x[a.uid] && !x[b.uid]) { var o = {}; o[b.uid] = x[a.uid]; return DB.collection("subs").doc(aid).set(o, { merge: true }); } });
          }));
        });
      }).then(function () { return { ok: true }; });
    }
  };
  function fbCall(fn, args) {
    var f = FBA[fn]; if (!f) return Promise.resolve({ ok: false, msg: "없는 기능이에요." });
    var p; try { p = f.apply(null, args || []); } catch (e) { p = Promise.reject(e); }
    return Promise.resolve(p).catch(function (e) { if (e && e.code === "relogin") return { ok: false, relogin: true }; return { ok: false, msg: errMsg(e) }; });
  }
  var S = ls(SKEY), SUM = null, ASG = null, NT = null;
  /* v102: 선생님·관리자 구분 — 들어올 때 한 번 확인해 두고(kma.role), 화면마다 같은 모양으로 보인다 */
  var RL = ls("kma.role"), ROLE = RL && S && RL.id === S.id ? RL.r : null, PERM = (RL && RL.p) || {};
  function can(f) { return ROLE === "admin" || (!!ROLE && !(PERM && PERM[f] === 0)); }
  function setRole(r, perm) {
    ROLE = r || ""; PERM = (ROLE === "teacher" && perm) || {}; ls("kma.role", S ? { id: S.id, r: ROLE, p: PERM } : null);
    if (ROLE) ss("kma.tpw", "fb"); else { try { sessionStorage.removeItem("kma.tpw"); } catch (e) {} }
    try { document.dispatchEvent(new CustomEvent("kma:role", { detail: ROLE })); } catch (e) {}
    if (typeof paintPill === "function" && pill) { paintPill(); paintTnav(); paintTab(); }
  }
  function checkRole() {
    if (!FBCFG || !S) return Promise.resolve(ROLE);
    return call("teacherPing", []).then(function (r) { setRole(r && r.ok ? (r.admin ? "admin" : "teacher") : "", r && r.perm); return ROLE; }).catch(function () { return ROLE; });
  }
  if (ROLE) ss("kma.tpw", "fb");
  /* v104: 문지기 — gate.js 가 html.kma-locked 를 붙여 두면 로그인 창만 보인다 */
  var HUB = "/suneung-korean/", LOCKED = document.documentElement.classList.contains("kma-locked");
  function nextUrl() { try { var n = new URLSearchParams(location.search).get("next") || ""; return /^\/(suneung|middle|nonsul|advanced|seonsul)-korean\//.test(n) ? n : ""; } catch (e) { return ""; } }
  function enter() { var n = nextUrl(); if (n) location.replace(n); else location.reload(); }      /* 로그인한 뒤: 화면 다시 열기 */
  function lockOut() { S = null; ls(SKEY, null); ls("kma.role", null); try { sessionStorage.removeItem("kma.tpw"); } catch (e) {} if (location.pathname.replace(/index\.html$/, "") === HUB) location.reload(); else location.href = HUB; }
  /* v130: 즐겨찾기 합치기 — 같은 열쇠는 더 나중 것(절댓값이 큰 시각)을 따른다. 뺀 표시(음수)는 90일 뒤에 지운다 */
  function favMerge(a, b) {
    var o = {}, k; for (k in (a || {})) o[k] = a[k];
    Object.keys(b || {}).forEach(function (k) { var v = Number(b[k]) || 0; if (v && (!(k in o) || Math.abs(v) > Math.abs(o[k]))) o[k] = v; });
    var cut = Date.now() - 90 * 864e5; Object.keys(o).forEach(function (k) { if (o[k] < 0 && -o[k] < cut) delete o[k]; });
    return o;
  }
  function favSame(a, b) { var ka = Object.keys(a), kb = Object.keys(b); return ka.length === kb.length && ka.every(function (k) { return a[k] === b[k]; }); }
  function favFresh(ns) { return need().then(function () { return uref().get(); }).then(function (d) { var f = (d.exists && d.data().fav) || {}; if (ME) { ME.fav = ME.fav || {}; ME.fav[ns] = f[ns] || {}; } return f[ns] || {}; }); }
  function favApi(ns) {
    return {
      get: function () { return favFresh(ns).catch(function () { return null; }); },
      /* 합쳐서 적고 true. merged()는 합친 결과 */
      set: function (m) { return this.merge(m).then(function (r) { return !!r; }); },
      merge: function (m) {
        return favFresh(ns).then(function (srv) {
          var out = favMerge(srv, m || {});
          if (favSame(out, srv)) return out;
          var up = {}; up["fav." + ns] = out;
          return uref().update(up).then(function () { if (ME) { ME.fav = ME.fav || {}; ME.fav[ns] = out; } return out; });
        }).catch(function () { return null; });
      }
    };
  }
  window.KMA = {
    on: !!(FBCFG || KMA_URL), fb: !!FBCFG, url: KMA_URL, call: call, user: function () { return S && S.id; },
    teacher: function () { return ss("kma.tpw") || ""; },
    role: function () { return ROLE || ""; },
    can: can,
    fileUp: fileUp, fileGet: fileGet, fileDel: fileDel, fileSave: fileSave, fileSz: fileSz,   /* v197: 과제방 첨부파일 */
    fbApp: FBCFG ? function () { return fbInit().then(function () { return firebase.apps.filter(function (a) { return a.name === "kma"; })[0] || null; }); } : null,
    liveAsg: function (aid, ratio) { liveAsg(aid, ratio); },
    name: function () { return (SUM && SUM.name) || ""; },
    /* v180: 서·논술형 — seo 로 시작하는 기능만 부른다(선생님 기능은 규칙이 선생님만 허락). classes = 내 학급 이름 */
    seo: function (fn, args) { return /^seo[A-Z][A-Za-z]*$/.test(String(fn)) ? call(fn, args) : Promise.resolve({ ok: false, msg: "없는 기능이에요." }); },
    classes: function () { return call("teacherClasses", [ss("kma.tpw") || ""]); },
    record: record, assign: assign, open: function () { openPanel(); }, G: G, gate: false, logout: function () { logout(); },
    /* v129: 지문 즐겨찾기 — users/{uid}.fav.sn = { 지문 키: 넣은 시각(뺀 것은 음수) }. 수능 화면이 쓴다. 못 읽거나 못 쓰면 null/false(그때는 그 기기에만 남는다)
       v130: 모든 단계로 — 갈래(ns: sn·hak·non·adv·gm)마다 users/{uid}.fav.<ns>. js/fav.js(KFAV)가 쓴다.
             읽을 때마다 아이디에 적힌 것을 새로 읽고, 적을 때는 그것과 합쳐서 적는다(다른 기기·다른 화면에서 넣은 것을 덮어쓰지 않게). */
    fav: FBCFG ? favApi("sn") : null,
    favOf: FBCFG ? function (ns) { ns = String(ns || "").replace(/[^a-z0-9]/g, ""); return ns ? favApi(ns) : null; } : null,
    gmExam: gmExam,
    themes: function () { return (THL || THEMES).slice(); }, themeList: themeList, thSel: thSel, thBind: thBind, themeDefault: function () { return THEMES.slice(); }, themeAuto: themeAuto, themeShow: themeShow, themeKey: themeKey, types: TYPES, typeOf: typeOf, cut: cut, blkH: blkH, snBank: snBank, wdWrap: wdWrap, wdMark: wdMark, wdPick: wdPick, wdHit: wdHit, wdNo: wdNo,   /* v193 */
    em: mkh, pasH: pasH, brkPrep: brkPrep, speakers: speakers, brkCss: BRKCSS, snm: snm, snApply: snApply, snPas: snPas   /* v125: 수능 글의 밑줄·글자 상자 */
  };
  /* v121: 그림을 받지 못했을 때 — 어느 화면이든 두 번 더 받아 보고(1초·3초 뒤), 과제의 공무원 문항 그림은 그래도 안 되면 회차 통째 파일에서 꺼내 온다 */
  document.addEventListener("error", function (ev) {
    var im = ev.target; if (!im || im.tagName !== "IMG") return;
    var u = im.getAttribute("src") || ""; if (!u || u.slice(0, 5) === "data:" || u.slice(0, 5) === "blob:") return;
    var k = +(im.getAttribute("data-rt") || 0);
    if (k < 2) { im.setAttribute("data-rt", k + 1); setTimeout(function () { if (!im.isConnected) return; var base = u.replace(/[?&]rt=\d+/, ""); im.src = base + (base.indexOf("?") < 0 ? "?" : "&") + "rt=" + (k + 1); }, k ? 3000 : 1000); return; }
    var f = im.getAttribute("data-gmf"); if (!f || im.getAttribute("data-rt") === "x") return;
    im.setAttribute("data-rt", "x");
    var p = f.split("|");
    gmExam(p[0]).then(function (d) {
      if (!im.isConnected) return;
      var x = d && (p[1] === "q" ? (d.q || []).filter(function (q) { return q.n === +p[2]; })[0] : (d.p || [])[+p[2]]);
      if (x && x.img) { im.src = x.img; return; }
      var box = im.closest("[data-gm]"); if (box) box.innerHTML = '<span style="font-size:14px;color:var(--k-sub)">문항 그림을 불러오지 못했어요. </span><button type="button" class="btn" data-gmre style="padding:6px 12px;font-size:13.5px">다시 불러오기</button>';
    });
  }, true);

  if (NOUI) window.KMA.logout = function () { var go = function () { lockOut(); }; call("siteLogout", []).then(go, go); };
  if (!(FBCFG || KMA_URL) || NOUI) return;

  /* ---------- 모양 ---------- */
  var css = document.createElement("style");
  css.textContent = [
    ".kma{--k-ink:#232323;--k-sub:#6b6b6b;--k-faint:#6e6e69;--k-line:#e6e3dd;--k-bg:#fdfcfa;--k-soft:#f4f2ee;--k-brand:#2c4a6b;--k-ok:#1f7a4d;--k-no:#b33a2b;font-family:inherit;color:var(--k-ink)}",
    "@media (prefers-color-scheme:dark){.kma{--k-ink:#ece9e4;--k-sub:#b5b0a8;--k-faint:#8a857e;--k-line:#3a3733;--k-bg:#1d1c1a;--k-soft:#2a2825;--k-brand:#9cc0e4;--k-ok:#5fd09a;--k-no:#f08a7a}}",
    ".kma-pill{position:fixed;right:18px;bottom:18px;z-index:80;display:inline-flex;align-items:center;gap:8px;border:1px solid var(--k-line);background:var(--k-bg);color:var(--k-ink);border-radius:999px;padding:9px 16px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.08)}",
    ".kma-pill i{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--k-brand);color:#fff;font-size:12px;display:inline-flex;align-items:center;justify-content:center}",
    ".kma-pill.kma-off{color:var(--k-sub);font-weight:500}",
    "body:has(.bk-bar.show) .kma-pill{bottom:86px}",
    ".kma-dim{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;padding:16px}",
    ".kma-dim[hidden]{display:none}",
    ".kma-box{width:min(560px,100%);max-height:88vh;overflow:auto;background:var(--k-bg);border-radius:20px;padding:26px 26px 22px;box-shadow:0 20px 60px rgba(0,0,0,.18)}",
    ".kma h2{font-size:21px;font-weight:700;margin:0 0 4px;letter-spacing:-.02em}.kma h3{font-size:15px;font-weight:700;margin:22px 0 8px}",
    ".kma p.s{color:var(--k-sub);font-size:13.5px;margin:0 0 16px;line-height:1.6}",
    ".kma label.f{display:block;font-size:13px;font-weight:600;color:var(--k-sub);margin:12px 0 6px}",
    ".kma .kma-body{margin:14px 0 0;padding:14px 16px;border:1px solid var(--k-line,#e5e2da);border-radius:10px;white-space:pre-wrap;line-height:1.7;font-size:15.5px}.kma .kma-body a{color:var(--k-pri,#2a4a6b);text-decoration:underline;word-break:break-all}.kma .kma-files{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 0}.kma .kma-files b{font-size:13px;color:var(--k-sub);margin-right:4px}.kma .kma-files small{color:var(--k-sub);font-weight:400}",
    ".kma .kma-th{display:flex;align-items:center;gap:8px;margin:0 0 10px;padding:8px 10px;border-radius:10px;background:var(--k-soft,#f3f1ec)}.kma .kma-th span{font-size:12px;font-weight:700;color:var(--k-sub);white-space:nowrap}.kma .kma-th input,.kma .kma-th select{flex:1;min-width:0;font-weight:700;padding:6px 8px}",
    ".kma input[type=text],.kma input[type=password],.kma input[type=date],.kma textarea{width:100%;box-sizing:border-box;border:1px solid var(--k-line);border-radius:10px;background:transparent;padding:11px 13px;font:inherit;font-size:15px;color:inherit}",
    ".kma textarea{min-height:120px;line-height:1.7;resize:vertical}",
    ".kma .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:16px}",
    ".kma .btn{border:1px solid var(--k-line);background:transparent;color:inherit;border-radius:999px;padding:10px 18px;font:inherit;font-size:14px;font-weight:600;cursor:pointer}",
    ".kma .btn.pri{background:var(--k-brand);border-color:var(--k-brand);color:#fff}.kma .btn:disabled{opacity:.4;cursor:default}",
    ".kma .lnk{border:0;background:none;padding:0;color:var(--k-brand);font:inherit;font-size:13.5px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}",
    ".kma .msg{min-height:20px;font-size:13.5px;color:var(--k-no);margin-top:10px}",
    ".kma .tabs{display:flex;gap:4px;border-bottom:1px solid var(--k-line);margin:6px 0 4px}.kma .tabs button{border:0;background:none;font:inherit;font-size:14.5px;padding:10px 12px;color:var(--k-sub);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}.kma .tabs button.on{color:var(--k-ink);font-weight:700;border-color:var(--k-ink)}",
    ".kma .stat{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 4px}.kma .stat div{background:var(--k-soft);border-radius:12px;padding:12px}.kma .stat b{display:block;font-size:20px}.kma .stat small{color:var(--k-sub);font-size:12px}",
    ".kma .bars{display:grid;gap:7px;margin-top:6px}.kma .bars div{display:grid;grid-template-columns:130px 1fr 70px;gap:10px;align-items:center;font-size:13px}.kma .bars em{display:block;height:6px;border-radius:3px;background:var(--k-soft);overflow:hidden}.kma .bars em i{display:block;height:100%;background:var(--k-brand);opacity:.75}.kma .bars small{color:var(--k-sub);text-align:right}",
    ".kma ul.al{list-style:none;margin:0;padding:0;border-top:1px solid var(--k-line)}.kma ul.al li{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px 2px;border-bottom:1px solid var(--k-line);font-size:14.5px}",
    ".kma ul.al small{display:block;color:var(--k-faint);font-size:12.5px;margin-top:2px}.kma .tag{font-size:12.5px;border-radius:999px;padding:3px 10px;background:var(--k-soft);color:var(--k-sub);white-space:nowrap}.kma .tag.done{color:var(--k-ok)}.kma-op{display:flex;flex-direction:column;gap:4px;margin:10px 0 0;font-size:13.5px}.kma-op label{display:flex;gap:6px;align-items:center}.tag.late{color:var(--k-no);background:transparent;border:1px solid var(--k-no)}.tag.soon{color:var(--k-no)}.kma .grp{margin:16px 0 4px;font-size:13px;font-weight:700;color:var(--k-sub)}",
    ".kma .nt{background:var(--k-soft);border-radius:12px;padding:12px 14px;margin-bottom:8px;font-size:14px;line-height:1.65}.kma .nt b{display:block;margin-bottom:2px}",
    /* 과제 풀기 */
    ".kma-run{position:fixed;inset:0;z-index:95;background:var(--k-bg);overflow:auto}.kma-run[hidden]{display:none}",
    "body.kma-running .live-panel{z-index:99;bottom:78px}body.kma-running .live-menu{z-index:100}body.kma-running .kt-toast{z-index:101;bottom:96px}",
    ".kma-run .in{max-width:860px;margin:0 auto;padding:14px 14px 120px}",
    ".kma-run .top{position:sticky;top:0;background:var(--k-bg);display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--k-line);z-index:2}",
    ".kma-run .q{border-bottom:1px solid var(--k-line);padding:22px 0}.kma-run .qh{font-size:13px;color:var(--k-sub);margin-bottom:10px}.kma-run .qh b{color:var(--k-ink);font-size:15px;margin-right:6px}",
    ".kma-run img{display:block;max-width:100%;height:auto;margin:8px 0;border-radius:6px}",
    ".kma-run .pas{border:1px solid var(--k-line);border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.85;white-space:pre-wrap;word-break:keep-all;margin-bottom:10px}",
    BRKCSS,
    ".kma-run .ask{font-size:16px;font-weight:600;line-height:1.6;margin:8px 0;word-break:keep-all}",
    /* v127: 지문과 문제를 나란히 — 넓은 화면(가로 960px·세로 520px 이상: 컴퓨터, 가로로 든 태블릿)에서만. 좁으면 지문 아래에 문제 */
    ".kma-run .set{border-bottom:1px solid var(--k-line)}.kma-run .set-p{padding-top:22px}.kma-run .set-p .pas{margin-bottom:0}.kma-run .set-q .q:last-child{border-bottom:0}",
    "@media (min-width:960px) and (min-height:520px){.kma-run .set,.kma-run.sets .top{margin-left:calc((832px - min(1560px,100vw - 48px))/2);margin-right:calc((832px - min(1560px,100vw - 48px))/2)}" +
    ".kma-run .set{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(0,1fr);column-gap:28px;align-items:start}" +
    ".kma-run .set-p{position:sticky;top:var(--kr-top,76px);max-height:calc(100vh - var(--kr-top,76px) - var(--kr-bot,72px));max-height:calc(100dvh - var(--kr-top,76px) - var(--kr-bot,72px));overflow:auto;-webkit-overflow-scrolling:touch;padding:16px 6px 16px 0;box-sizing:border-box}" +
    ".kma-run .set-p img:first-child{margin-top:0}.kma-run .set-q{min-width:0}.kma-run .set-q .q:first-child{padding-top:16px}}",
    ".kma,.kma-run{text-justify:inter-word}",   /* v147: 양쪽 맞춤에서 한자 앞뒤가 벌어지지 않게(구( 句 )) — 띄어쓰기에서만 벌린다 */
    ".kma img.inl,.kma-run img.inl{display:inline!important;width:auto!important;max-width:none!important;height:.92em!important;vertical-align:-.1em;margin:0 .06em;border:0!important;box-shadow:none!important;background:none!important}.kma .gt,.kma-run .gt{font-family:\"OldHangulSans\",\"Pretendard Variable\",\"Pretendard\",\"Noto Sans KR\",\"Noto Sans TC\",\"Noto Sans CJK KR\",\"Malgun Gothic\",\"Apple SD Gothic Neo\",sans-serif;font-weight:500}.kma b.bd,.kma-run b.bd{font-weight:700}.kma u.ul,.kma-run u.ul{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.24em;text-decoration-skip-ink:none}.kma .bx,.kma-run .bx{border:1px solid currentColor;padding:0 .18em;margin:0 .06em;-webkit-box-decoration-break:clone;box-decoration-break:clone}",
    ".kma-run .chs{display:grid;gap:6px;margin-top:10px}.kma-run .ch{display:flex;gap:10px;text-align:left;border:1px solid var(--k-line);background:none;color:inherit;border-radius:10px;padding:10px 14px;font:inherit;font-size:15px;line-height:1.6;cursor:pointer;word-break:keep-all}",
    ".kma-run .nums{display:flex;gap:8px;margin-top:10px}.kma-run .nums .ch{width:46px;height:46px;justify-content:center;align-items:center;padding:0;font-size:18px;border-radius:50%}",
    ".kma-run .ch.sel{border-color:var(--k-brand);box-shadow:inset 0 0 0 1px var(--k-brand)}.kma-run .ch.ok{border-color:var(--k-ok);background:rgba(31,122,77,.08)}.kma-run .ch.no{border-color:var(--k-no);background:rgba(179,58,43,.07)}",
    ".kma-run .res{font-size:14px;margin-top:8px}.kma-run .res.ok{color:var(--k-ok)}.kma-run .res.no{color:var(--k-no)}",
    ".kma-run .tm{font-variant-numeric:tabular-nums;font-weight:700;font-size:16px;border:1px solid var(--k-line);border-radius:999px;padding:7px 14px;white-space:nowrap}.kma-run .tm.low{color:var(--k-no);border-color:var(--k-no)}",
    ".kma-run .xs{max-width:520px;margin:9vh auto 0;text-align:center}.kma-run .xs h2{font-size:26px;margin:0 0 6px}.kma-run .xs .big{font-size:17px;margin:0 0 18px}.kma-run .xs ul{text-align:left;margin:0 auto 22px;padding:16px 18px 16px 34px;background:var(--k-soft);border-radius:14px;font-size:14.5px;line-height:1.8;color:var(--k-sub)}",
    ".kma select{width:100%;box-sizing:border-box;border:1px solid var(--k-line);border-radius:10px;padding:11px 12px;font:inherit;font-size:15px;background:var(--k-bg);color:inherit}.kma input:disabled{opacity:.45}",
    ".kma-tab{display:inline-flex;align-items:center;gap:6px;font-weight:700;cursor:pointer;white-space:nowrap}.kma-tab i{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#2c4a6b;color:#fff;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}",
    ".kma-tab.kma-float{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:79;border:1px solid var(--k-line);background:var(--k-bg);color:var(--k-ink);border-radius:999px;padding:8px 16px;font:inherit;font-size:14.5px;box-shadow:0 4px 14px rgba(0,0,0,.1)}",
    ".kma .ntp{max-height:52vh;overflow:auto;margin:10px 0 0}.kma .ntp .nt small{display:block;color:var(--k-faint);font-size:12.5px;margin-top:4px}",
    "@media print{.kma-tab.kma-float{display:none!important}}",
    ".kma-run .fin{width:100%;box-sizing:border-box;border:1px solid var(--k-line);border-radius:10px;background:transparent;padding:11px 13px;font:inherit;font-size:15px;color:inherit}.kma-run label.ch input{margin:0;accent-color:var(--k-brand)}",
    ".kma-bk{padding-top:18px}.kma-bk .bkh3{font-size:20px;margin:26px 0 8px}.kma-bk .bkh3:first-child{margin-top:0}.kma-bk .bkp{margin:0 0 12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:16.5px;line-height:1.75}.kma-bk .bkp a{color:var(--k-brand);text-decoration:underline}.kma-bk .pas{margin:0 0 6px}.kma-bk .bksrc{margin:0 0 14px;font-size:13px;color:var(--k-sub);text-align:right}.kma-bk .bkfile{margin:0 0 12px}.kma-run .kev{margin:0 0 10px;padding:8px 14px;border-left:3px solid #E0B400;font-size:16px;line-height:1.7}#kmaEvT{font-size:14px;color:var(--k-sub);min-width:0}#kmaEvX,#kmaEvO{white-space:nowrap;flex:none;padding-left:14px;padding-right:14px}.kma-bk .bkfile small{color:var(--k-sub);font-weight:400}",
    ".kma-fb{margin:14px 0 0;padding:14px 16px;border-left:3px solid var(--k-brand);background:var(--k-soft,#f3f1ec)}.kma-fb p{margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;font-size:16px}.kma-fb summary{margin-top:10px;font-size:14px;color:var(--k-sub);cursor:pointer}.kma-fb small{font-size:13px;color:var(--k-sub)}",
    "#kmaWall h3{font-size:18px;margin:30px 0 12px}#kmaWall h3 small,#kmaWall article small{font-size:13px;font-weight:500;color:var(--k-sub)}.kma-wl{columns:3 240px;column-gap:12px}.kma-wl article{break-inside:avoid;margin:0 0 12px;padding:14px 16px;border:1px solid var(--k-line);border-radius:12px}.kma-wl p{margin:0 0 6px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;font-size:15.5px}.kma-wl p.cut{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:10;overflow:hidden}.kma-wl .cutb{border:0;background:none;padding:4px 0;font:inherit;font-size:14px;color:var(--k-brand);cursor:pointer}.kma-wl b{font-size:13.5px}.kma-wl a{color:var(--k-brand)}",
    ".kma-run .foot{position:fixed;left:0;right:0;bottom:0;background:var(--k-bg);border-top:1px solid var(--k-line);padding:12px 18px;display:flex;justify-content:center;gap:10px;align-items:center}",
    "@media (max-width:560px){.kma .bars div{grid-template-columns:96px 1fr 58px}.kma-box{padding:22px 18px}}",
    ".kma-pill em{font-style:normal;font-size:12px;font-weight:700;color:var(--k-sub);border-right:1px solid var(--k-line);padding-right:8px}",
    ".kma-pill.kma-t{border-color:var(--k-brand);color:var(--k-brand)}.kma-pill.kma-t em{color:#fff;background:var(--k-brand);border:0;border-radius:999px;padding:2px 8px;margin-left:-6px}",
    ".kma .who{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid var(--k-line);border-radius:12px;overflow:hidden;margin:0 0 16px}",
    ".kma .who button{border:0;background:none;font:inherit;font-size:15px;padding:12px 8px;color:var(--k-sub);cursor:pointer;line-height:1.3}.kma .who button small{display:block;font-size:12px;color:var(--k-faint);font-weight:500;margin-top:2px}",
    ".kma .who button.on{background:var(--k-ink);color:var(--k-bg);font-weight:700}.kma .who button.on small{color:inherit;opacity:.75}",
    ".kma .who button+button{border-left:1px solid var(--k-line)}",
    ".kma .tbox{border:1px solid var(--k-line);border-radius:14px;padding:16px;margin:4px 0 12px}.kma .tbox ul{margin:8px 0 0;padding-left:18px;font-size:13.5px;color:var(--k-sub);line-height:1.8}",
    ".kma-dim.kma-gate{background:var(--k-bg);align-items:flex-start;overflow:auto;padding:6vh 16px 40px}.kma-gate .kma-box{box-shadow:none;border:1px solid var(--k-line);max-height:none;width:min(440px,100%)}",
    ".kma .brand{text-align:center;margin:0 0 22px}.kma .brand b{display:block;font-family:\"YongbiTitle\",\"Noto Serif KR\",serif;font-weight:400;font-size:34px;letter-spacing:-.02em;color:var(--k-ink)}.kma .brand small{display:block;color:var(--k-faint);font-size:13.5px;margin-top:4px}",
    ".kma .tl{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:0 0 4px}.kma .tl a{display:block;text-align:center;text-decoration:none;border:1px solid var(--k-line);border-radius:12px;padding:14px 8px;font-size:15px;font-weight:700;color:var(--k-ink)}.kma .tl a:hover{border-color:var(--k-brand);color:var(--k-brand)}",
    ".kma .nm{display:flex;gap:8px;align-items:center;background:var(--k-soft);border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:13.5px}.kma .nm input{flex:1;min-width:0;padding:8px 10px!important;font-size:14px!important;background:var(--k-bg)!important}",
    "[data-kma-tnav]{display:contents}[data-kma-tnav] a{font-weight:700}",
    "@media print{.kma-pill,.kma-dim{display:none!important}}",
    /* v145: 문제 글은 인쇄와 같은 글꼴(KMA Serif = 본명조) — 화면과 인쇄가 같게 */
    ".kma-run .pas,.kma-run .ask,.kma-run .chs .ch{font-family:\"KMA Serif\",\"Noto Serif KR\",\"Noto Serif CJK KR\",serif;letter-spacing:-.02em}.kma-run .ask{font-weight:400;font-size:16.5px}",
    ".kma-run .gt{font-family:\"KMA Sans\",\"Noto Sans KR\",\"Noto Sans CJK KR\",sans-serif!important}",
    ".kma-run .kgq{font-size:16.5px;margin:8px 0}.kma-run .kgq img{margin:8px auto}.kma-run .kgp{white-space:normal;font-size:15.5px}.kma-run .kgp .gmx-poem{white-space:pre-wrap}.kma-run .gmx-qbl{--gmx-bg:var(--k-bg)}"
  ].join("\n");
  document.head.appendChild(css);
  if (!document.getElementById("kma-font")) { var kf = document.createElement("link"); kf.id = "kma-font"; kf.rel = "stylesheet"; kf.href = "/suneung-korean/fonts/kma/kma.css?v=186"; document.head.appendChild(kf); }

  var pill = document.createElement("button"); pill.type = "button"; pill.className = "kma kma-pill";
  var dim = document.createElement("div"); dim.className = "kma kma-dim"; dim.hidden = true;
  dim.innerHTML = '<div class="kma-box" role="dialog" aria-modal="true" aria-labelledby="kmaH"></div>';
  var run = document.createElement("div"); run.className = "kma kma-run"; run.hidden = true;
  var rsT = null;
  run.addEventListener("scroll", function () { if (!(ROLE && window.Live && Live.asgScroll)) return; clearTimeout(rsT); rsT = setTimeout(function () { var h = run.scrollHeight - run.clientHeight; Live.asgScroll(h > 0 ? Math.round(run.scrollTop / h * 1000) / 1000 : 0); }, 250); }, { passive: true });
  function mount() {
    document.body.appendChild(pill); document.body.appendChild(dim); document.body.appendChild(run); paintPill(); paintTnav(); paintTab();
    window.KMA.gate = true;
    if (LOCKED) { dim.classList.add("kma-gate"); dim.hidden = false; setTimeout(function () { loginView("in"); }, 0); }
    else if (S && nextUrl()) location.replace(nextUrl());
  }
  /* 선생님: 첫 화면 위 메뉴에 학생 현황·과제·공지 */
  function paintTnav() {
    var el = document.querySelector("[data-kma-tnav]"); if (!el) return;
    var T = "/suneung-korean/teacher.html";
    el.innerHTML = S && ROLE ? '<a href="' + T + '#asg">과제</a><a href="' + T + '#st">학생 현황</a><a href="' + T + '#nt">공지</a>' +   /* v193: 과제 내기는 '과제' 하나로(과제물 모으기도 그 안에서) */ (ROLE === "admin" ? '<a href="' + T + '#adm">선생님 관리</a>' : "") : "";
  }
  /* v107: 학생 화면 위쪽 '과제' 탭 — 화면 머리의 메뉴에 넣고, 메뉴가 없거나 안 보이면 위쪽 가운데에 띄운다 */
  var topTab = null, tabT = null, tabFloat = false, tabFront = false;
  function navOf() { return document.querySelector("[data-kma-tnav]") || document.querySelector("header.gnb .gnb-nav, header.top nav, header.topbar .nav, header.topbar .gnb-nav"); }
  function paintTab(retry) {
    if (!(S && !ROLE && !LOCKED)) { if (topTab) { topTab.remove(); topTab = null; } return; }
    var nav = navOf(), n = todo(), inNav = false;
    if (!topTab) {
      topTab = document.createElement("a"); topTab.href = "#"; topTab.setAttribute("role", "button");
      topTab.onclick = function (e) { e.preventDefault(); tab = "asg"; openPanel(); };
    }
    if (retry) tabFloat = tabFront = false;
    if (nav && !tabFloat) {
      var sib = nav.querySelector("a:not(.kma-tab), button:not(.kma-tab)") || (nav.closest("nav") || nav).querySelector("a:not(.kma-tab), button:not(.kma-tab)");
      var host = tabFront ? (nav.closest("nav") || nav) : nav;
      if (topTab.parentNode !== host) { if (tabFront) host.insertBefore(topTab, host.firstChild); else host.appendChild(topTab); }
      topTab.className = "kma-tab" + (sib && sib.className ? " " + String(sib.className).replace(/\b(active|on|home)\b/g, "").trim() : "");
      inNav = topTab.getClientRects().length > 0;
      if (!inNav) tabFloat = true;
      else if (!tabFront) { var rc = topTab.getBoundingClientRect();      /* 좁은 화면: 메뉴 끝이라 화면 밖이면 맨 앞으로 */
        if (rc.right > window.innerWidth - 2 || rc.left < 0) { tabFront = true; host = nav.closest("nav") || nav; host.insertBefore(topTab, host.firstChild); } }
    }
    if (!inNav) { if (topTab.parentNode !== document.body) document.body.appendChild(topTab); topTab.className = "kma kma-tab kma-float"; }
    var html = "과제" + (n ? " <i>" + n + "</i>" : "");
    if (topTab.innerHTML !== html) topTab.innerHTML = html;
    topTab.setAttribute("aria-label", "과제" + (n ? " " + n + "개" : ""));
  }
  function watchTab() {
    if (!window.MutationObserver) return;
    new MutationObserver(function () { clearTimeout(tabT); tabT = setTimeout(function () {
      if (!topTab || !document.body.contains(topTab) || (!tabFloat && topTab.parentNode === document.body && navOf())) paintTab();
    }, 250); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", function () { clearTimeout(tabT); tabT = setTimeout(function () { paintTab(true); }, 300); });
  }
  if (document.body) { mount(); watchTab(); } else document.addEventListener("DOMContentLoaded", function () { mount(); watchTab(); });
  var box = function () { return dim.firstChild; };
  pill.onclick = function () { openPanel(); };
  dim.addEventListener("click", function (e) { if (e.target === dim) closePanel(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (document.querySelector(".kp-root")) { window.KMAPrint && window.KMAPrint.close(); return; } if (!run.hidden) return; if (!dim.hidden) closePanel(); } });
  function closePanel() { if (LOCKED) return; dim.hidden = true; ntOpen = false; }
  function todo() { var n = Date.now(); return (ASG || []).filter(function (a) { return !a.done && !(dlA(a) && n > dlA(a)); }).length; }   /* v201: 마감 지난 것은 셈하지 않는다 */
  function paintPill() {
    pill.classList.toggle("kma-t", !!(S && ROLE));
    if (S && ROLE) { pill.classList.remove("kma-off"); pill.innerHTML = '<em>' + (ROLE === "admin" ? "관리자" : "선생님") + "</em>" + esc((SUM && SUM.name) || S.id); pill.setAttribute("aria-label", "선생님 " + S.id + " — 선생님 메뉴 열기"); }
    else if (S) { var n = todo(); pill.classList.remove("kma-off"); pill.innerHTML = '<em>학생</em>' + esc((SUM && SUM.name) || S.id) + (n ? ' · 과제 <i>' + n + "</i>" : ""); pill.setAttribute("aria-label", "학생 " + S.id + " — 내 기록과 과제 열기"); }
    else { pill.classList.add("kma-off"); pill.textContent = "로그인"; pill.setAttribute("aria-label", "로그인 — 학생·선생님"); }
  }

  /* ---------- 들어가기 ---------- */
  var WHO = "s";   /* 로그인 창: s 학생, t 선생님 */
  function loginView(mode, who) {
    if (who) WHO = who;
    if (WHO === "t" && mode === "up") mode = "in";      /* v105: 선생님 아이디는 로그인 창에서 만들 수 없다(관리자가 등록) */
    var up = mode === "up", T = WHO === "t";
    var brand = LOCKED ? '<div class="brand"><b>국어의 모든 것</b><small>로그인하면 들어갈 수 있어요</small></div>' : "";
    var head = '<div class="who" role="tablist" aria-label="누구로 들어갈까요"><button type="button" role="tab" data-who="s" class="' + (T ? "" : "on") + '" aria-selected="' + !T + '">학생<small>문제 풀고 과제 제출</small></button><button type="button" role="tab" data-who="t" class="' + (T ? "on" : "") + '" aria-selected="' + T + '">선생님<small>과제 내고 학생 보기</small></button></div>';
    var txt = T ? "관리자가 선생님으로 등록한 아이디로 로그인하면 첫 화면 위쪽에 학생 현황·과제·공지가 나타나요."
      : (up ? "이름과 아이디, 비밀번호를 정해 주세요. 이름은 선생님만 볼 수 있어요." : "아이디로 들어가면 푼 기록이 모이고, 선생님이 낸 과제를 풀 수 있어요.");
    box().innerHTML = brand + head + '<h2 id="kmaH">' + (T ? "선생님 로그인" : (up ? "아이디 만들기" : "학생 로그인")) + '</h2><p class="s">' + txt + "</p>" +
      '<form id="kmaF">' + (up ? '<label class="f" for="kmaN">이름</label><input type="text" id="kmaN" autocomplete="name" maxlength="20" placeholder="예: 홍길동">' : "") +
      '<label class="f" for="kmaI">' + (T ? "선생님 아이디" : "아이디") + '</label><input type="text" id="kmaI" autocomplete="username" maxlength="12" placeholder="2~12자 한글·영문·숫자">' +
      '<label class="f" for="kmaP">비밀번호</label><input type="password" id="kmaP" autocomplete="' + (up ? "new-password" : "current-password") + '" placeholder="' + (FBCFG ? "6" : "4") + '자 이상">' +
      (up ? '<label class="f" for="kmaP2">비밀번호 한 번 더</label><input type="password" id="kmaP2" autocomplete="new-password">' : "") +
      '<div class="msg" id="kmaM" role="alert"></div><div class="row"><button class="btn pri" type="submit">' + (up ? "만들고 로그인" : "로그인") + '</button>' +
      (T ? "" : '<button class="lnk" type="button" id="kmaSw">' + (up ? "이미 아이디가 있어요" : "처음 왔어요 · 아이디 만들기") + "</button>") + "</div>" +
      (T ? '<p class="s" style="margin:14px 0 0">선생님 아이디는 여기서 만들 수 없어요. 관리자에게 선생님 등록을 부탁해 주세요.</p>' : '<p class="s" style="margin:14px 0 0">비밀번호를 잊으면 선생님께 말씀드리세요.</p>') + "</form>";
    box().querySelectorAll("[data-who]").forEach(function (b) { b.onclick = function () { loginView(mode, b.dataset.who); }; });
    var sw = document.getElementById("kmaSw"); if (sw) sw.onclick = function () { loginView(up ? "in" : "up"); };
    document.getElementById("kmaF").onsubmit = function (e) {
      e.preventDefault();
      var id = document.getElementById("kmaI").value.trim(), pw = document.getElementById("kmaP").value, m = document.getElementById("kmaM");
      var nm = up ? document.getElementById("kmaN").value.replace(/\s+/g, " ").trim() : "";
      if (up && !nm) { m.textContent = "이름을 적어 주세요."; document.getElementById("kmaN").focus(); return; }
      if (up && pw !== document.getElementById("kmaP2").value) { m.textContent = "비밀번호가 서로 달라요."; return; }
      var b = e.target.querySelector(".pri"); b.disabled = true; m.textContent = "";
      call(up ? "siteSignup" : "siteLogin", up ? [id, pw, nm] : [id, pw]).then(function (r) {
        if (!r.ok) { b.disabled = false; m.textContent = r.msg || "로그인하지 못했어요."; return; }
        S = { id: id, token: r.token }; ls(SKEY, S); SUM = r.sum || null; ROLE = null;
        checkRole().then(function (role) {
          if (T && !role) { b.disabled = false; teacherWait(id, up); return; }
          m.style.color = "var(--k-sub)"; m.textContent = "로그인했어요. 화면을 여는 중…";
          enter();
        });
      });
    };
    setTimeout(function () { var i = document.getElementById(up ? "kmaN" : "kmaI"); i && i.focus(); }, 30);
  }
  /* 선생님 쪽으로 들어왔는데 아직 등록 전 */
  function teacherWait(id, made) {
    box().innerHTML = (LOCKED ? '<div class="brand"><b>국어의 모든 것</b></div>' : "") + '<h2 id="kmaH">' + "아직 선생님으로 등록되지 않았어요" + '</h2><p class="s">이 아이디는 선생님으로 등록되어 있지 않아요. 선생님이라면 관리자에게 아이디 <b>' + esc(id) + "</b>를 '선생님 관리'에서 등록해 달라고 하세요. 등록되면 첫 화면 위쪽에 학생 현황·과제·공지가 나타나요. 등록 전에도 사이트는 둘러볼 수 있어요.</p>" +
      '<div class="row"><button class="btn pri" type="button" id="kmaRe">등록됐는지 다시 확인</button><button class="btn" type="button" id="kmaGoIn">사이트 둘러보기</button><button class="lnk" type="button" id="kmaOut2">로그아웃</button></div><div class="msg" id="kmaM"></div>';
    document.getElementById("kmaRe").onclick = function () { checkRole().then(function (r) { if (r) enter(); else document.getElementById("kmaM").textContent = "아직 등록 전이에요."; }); };
    document.getElementById("kmaGoIn").onclick = enter;
    document.getElementById("kmaOut2").onclick = logout;
  }
  /* 로그아웃: 로그인 창(첫 화면)으로 돌아간다 */
  function logout() { var go = function () { lockOut(); }; SUM = ASG = NT = null; if (S) call("siteLogout", [S.id, S.token]).then(go, go); else go(); }

  /* ---------- 내 기록 · 과제 · 공지 ---------- */
  var tab = "asg";
  function teacherView() {
    var adm = ROLE === "admin", T = "/suneung-korean/teacher.html";
    box().innerHTML = '<h2 id="kmaH">' + esc((SUM && SUM.name) || S.id) + ' <span class="tag done">' + (adm ? "관리자" : "선생님") + "</span></h2>" +
      '<p class="s">첫 화면 위쪽 메뉴에서도 열 수 있어요. 문제 화면에서는 담은 문제 옆 \'과제로 내기\' 단추로 바로 낼 수 있어요.</p>' +
      '<div class="tl"><a href="' + T + '#st">학생 현황</a><a href="' + T + '#asg">과제</a><a href="' + T + '#rs">응답률</a><a href="' + T + '#nt">공지</a><a href="/suneung-korean/collect.html">과제방</a>' + (adm ? '<a href="' + T + '#adm">선생님 관리</a>' : "") + "</div>" +
      '<h3 style="margin:16px 0 0;font-size:15px">과제 함께 풀기</h3><p class="s" style="margin:2px 0 0">학생이 보는 과제 화면을 그대로 열어요. 수업을 열어 두면 학생 화면에도 같이 떠요.</p>' +
      (!ASG ? '<p class="s" style="margin-top:8px">불러오는 중…</p>' : ASG.length ? '<ul class="al" style="margin-top:8px;max-height:38vh;overflow:auto">' + ASG.slice().reverse().map(function (a) {
        return '<li><span><b>' + esc(a.title) + "</b><small>" + a.items.length + "문항 · " + esc(a.cls || "모든 학생") + (isExam(a) ? " · 모의고사 " + a.min + "분" : "") + '</small></span><button class="btn" type="button" data-a="' + esc(a.id) + '">함께 풀기</button></li>'; }).join("") + "</ul>" : '<p class="s" style="margin-top:8px">아직 낸 과제가 없어요.</p>') +
      '<div class="row" style="justify-content:space-between"><button class="lnk" type="button" id="kmaOut">로그아웃</button><button class="btn" type="button" id="kmaX">닫기</button></div>';
    document.getElementById("kmaX").onclick = closePanel;
    document.getElementById("kmaOut").onclick = logout;
    box().querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () { openRun(b.dataset.a); }; });
  }
  function meView() {
    if (ROLE) return teacherView();
    var s = SUM || { n: 0, f: 0, wk: 0, byG: {}, cls: "" };
    var h = '<h2 id="kmaH">' + esc(s.name || S.id) + (s.name ? ' <small style="font-size:14px;font-weight:500;color:var(--k-sub)">' + esc(S.id) + "</small>" : "") + clsOf(s.cls).map(function (c) { return ' <span class="tag">' + esc(c) + "</span>"; }).join("") + "</h2>" +
      (SUM && !s.name ? '<form class="nm" id="kmaNF"><span>이름을 적어 주세요</span><input type="text" id="kmaNM" maxlength="20" placeholder="예: 홍길동" aria-label="이름"><button class="btn pri" type="submit" style="padding:8px 14px">저장</button></form>' : "") +
      '<div class="stat"><div><b>' + s.n + '</b><small>푼 문제</small></div><div><b>' + pct(s.f, s.n) + '</b><small>첫 시도 정답률</small></div><div><b>' + s.wk + "</b><small>최근 7일</small></div></div>" +
      '<div class="tabs" role="tablist"><button type="button" data-t="asg" class="' + (tab === "asg" ? "on" : "") + '">과제' + (todo() ? " " + todo() : "") + '</button><button type="button" data-t="rec" class="' + (tab === "rec" ? "on" : "") + '">내 기록</button><button type="button" data-t="nt" class="' + (tab === "nt" ? "on" : "") + '">공지' + ((NT || []).length ? " " + NT.length : "") + "</button></div><div id=\"kmaB\"></div>" +
      '<div class="row" style="justify-content:space-between"><button class="lnk" type="button" id="kmaOut">로그아웃</button><button class="btn" type="button" id="kmaX">닫기</button></div>';
    box().innerHTML = h;
    var nf = document.getElementById("kmaNF"); if (nf) nf.onsubmit = function (e) { e.preventDefault(); var v = document.getElementById("kmaNM").value.trim(); if (!v) return; call("siteSetName", [v]).then(function (r) { if (r.ok) { SUM = r.sum; meView(); } }); };
    box().querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { tab = b.dataset.t; meView(); }; });
    document.getElementById("kmaX").onclick = closePanel;
    document.getElementById("kmaOut").onclick = logout;
    var B = document.getElementById("kmaB");
    if (tab === "rec") {
      var rows = GO.filter(function (g) { return s.byG[g]; }).map(function (g) { var v = s.byG[g]; return "<div><span>" + G[g] + '</span><em><i style="width:' + Math.round(v.c / v.t * 100) + '%"></i></em><small>' + pct(v.c, v.t) + " · " + v.t + "</small></div>"; }).join("");
      B.innerHTML = rows ? '<h3>갈래별 첫 시도 정답률</h3><div class="bars">' + rows + "</div>" : '<p class="s" style="margin-top:14px">아직 푼 기록이 없어요. 문제를 풀고 채점하면 여기에 쌓여요.</p>';
      if (s.app) B.innerHTML += '<p class="s" style="margin-top:14px">공무원 기출 연습장에서 푼 문제 ' + s.app.t + "개(정답률 " + pct(s.app.c, s.app.t) + ")도 선생님에게 함께 보여요.</p>";
    } else if (tab === "nt") {
      B.innerHTML = (NT || []).length ? '<div style="margin-top:14px">' + NT.slice().reverse().map(function (n) { return '<div class="nt"><b>' + esc(n.title) + "</b>" + esc(n.body || "") + "</div>"; }).join("") + "</div>" : '<p class="s" style="margin-top:14px">공지가 없어요.</p>';
    } else {
      if (!ASG) { B.innerHTML = '<p class="s" style="margin-top:14px">불러오는 중…</p>'; return; }
      /* v199: 해야 할 것(마감 가까운 순)과 낸 것으로 나누고, 마감이 지난 과제를 표시한 */
      var now = Date.now(), DL = function (a) { return dlA(a) || 9e15; };
      var mmdd = function (a) { return a.due ? (+a.due.slice(5, 7)) + "." + (+a.due.slice(8)) : ""; };
      var li = function (a) {
        var d = a.done, x = isExam(a), dl = dlA(a), past = dl && now > dl, shut = past && !d, dd = dl ? Math.round((dl - dlOf(day())) / 86400000) : 0;
        var st = d ? '<span class="tag done">제출' + scT(d, d.sc == null ? " · " : " ") + "</span>" : past ? '<span class="tag late">' + (shut ? "마감 " + mmdd(a) + " 지남" : "마감 지남 " + mmdd(a)) + "</span>" : (a.due ? '<span class="tag' + (dd <= 1 ? " soon" : "") + '">마감 ' + mmdd(a) + (dd <= 7 ? " · " + (dd <= 0 ? "오늘" : "D-" + dd) : "") + "</span>" : "");
        return '<li><span><b>' + esc(a.title) + "</b><small>" + cntOf(a) + (x ? " · 모의고사 " + a.min + "분" : "") + (a.ka && !d ? " · 정답은 마감 뒤" : "") + (a.rt && a.rt.fb ? " · 선생님 의견 있음" : "") + (d && a.wall ? " · 담벼락 열림" : "") + (a.msg ? " · " + esc(a.msg.slice(0, 40)) : "") + "</small></span>" + st + (shut ? '<button class="btn" type="button" disabled title="마감이 지나 더 풀 수 없어요">마감됨</button>' : '<button class="btn' + (d ? "" : " pri") + '" type="button" data-a="' + esc(a.id) + '">' + (d ? "다시 보기" : x ? (examSt(a) ? "이어 풀기" : "시작") : a.kind === "form" ? (a.rt && a.rt.ans ? "고쳐 쓰기" : "쓰기") : "풀기") + "</button>") + (a.kind === "seo" && a.rel ? '<a class="btn" href="/seonsul-korean/#/r/' + esc(a.id) + '" style="text-decoration:none">결과</a>' : "") + "</li>";
      };
      var shutA = function (a) { return dlA(a) && now > dlA(a) ? 1 : 0; };   /* v201: 마감이 지나면 모두 닫힌다 */
      var TD = ASG.filter(function (a) { return !a.done && !shutA(a); }).sort(function (p, q) { return DL(p) - DL(q) || (q.created || 0) - (p.created || 0); });
      var CL = ASG.filter(function (a) { return !a.done && shutA(a); }).sort(function (p, q) { return DL(q) - DL(p); });
      var DN = ASG.filter(function (a) { return a.done; }).sort(function (p, q) { return (q.done.at || 0) - (p.done.at || 0); });
      B.innerHTML = ASG.length ? (TD.length ? '<p class="grp">해야 할 것 ' + TD.length + '</p><ul class="al">' + TD.map(li).join("") + "</ul>" : '<p class="grp">지금 해야 할 과제가 없어요</p>') +
        (DN.length ? '<p class="grp">낸 것 ' + DN.length + '</p><ul class="al">' + DN.map(li).join("") + "</ul>" : "") + (CL.length ? '<p class="grp">마감 지나 못 낸 것 ' + CL.length + '</p><ul class="al">' + CL.map(li).join("") + "</ul>" : "") : '<p class="s" style="margin-top:14px">선생님이 낸 과제가 없어요.</p>';
      B.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () { openRun(b.dataset.a); }; });
    }
  }
  function openPanel() {
    dim.hidden = false;
    if (!S) return loginView("in");
    meView(); refresh(false);
  }
  function refresh(show) {
    if (!S) return;
    Promise.all([call("siteMe", [S.id, S.token]), ROLE && FBCFG ? call("teacherAssignments", []) : call("siteAssignments", [S.id, S.token]), call("siteNotices", [S.id, S.token])]).then(function (r) {
      if (r[0].relogin || r[1].relogin) { lockOut(); return; }
      if (r[0].ok) SUM = r[0].sum; if (r[1].ok) ASG = r[1].list; if (r[2].ok) NT = r[2].list;
      if (CUR && ASG) { var cur = ASG.filter(function (a) { return a.id === CUR.id; })[0]; if (cur) { if (CUR.st && !cur.st) cur.st = CUR.st; if (CUR.done && !cur.done) { cur.done = CUR.done; cur.key = CUR.key; } cur._auto = CUR._auto; cur._busy = CUR._busy; CUR = cur; } }
      (ASG || []).forEach(function (a) { if (!a.t && isExam(a) && !a.done && examSt(a) && examLeft(a) <= 0 && a !== CUR) lateSubmit(a); });
      paintPill(); paintTab();
      /* v113: 주소 끝의 #asg=<과제> — 선생님 화면의 '함께 풀기'에서 넘어온 것. 수업을 따라온 학생에게는 선생님이 연 과제를 띄운다 */
      var hm = /^#asg=([\w.-]+)$/.exec(location.hash || "");
      if (hm && ASG && run.hidden) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} dim.hidden = true; openRun(hm[1]); }
      if (LIVEWANT) { var lw = LIVEWANT; LIVEWANT = null; liveAsg(lw[0], lw[1], true); }
      if (show) dim.hidden = false;
      if (!dim.hidden && S && !ntOpen) meView();
      noticePop();
    });
  }

  /* v107: 새 공지 — 로그인한 뒤(화면을 열 때) 아직 못 본 공지가 있으면 창으로 한 번 띄운다 */
  var ntShown = false, ntOpen = false;
  function noticePop() {
    if (ntShown || !S || ROLE || LOCKED || !NT || !NT.length || !dim.hidden || !run.hidden) return;
    var key = "kma.ns." + S.id, seen = +ls(key) || 0, list = NT.filter(function (n) { return (n.created || 0) > seen; });
    if (!list.length) return;
    ntShown = true; ntOpen = true; dim.hidden = false;
    var newest = Math.max.apply(null, NT.map(function (n) { return n.created || 0; }));
    box().innerHTML = '<h2 id="kmaH">새 공지 ' + list.length + '개</h2><p class="s" style="margin:0">선생님이 올린 공지예요.</p><div class="ntp">' + list.slice().reverse().slice(0, 5).map(function (n) {
      return '<div class="nt"><b>' + esc(n.title) + "</b>" + esc(n.body || "").replace(/\n/g, "<br>") + "<small>" + (n.cls ? esc(n.cls) + " · " : "") + new Date(n.created || 0).toLocaleDateString("ko-KR", { month: "long", day: "numeric" }) + "</small></div>"; }).join("") + "</div>" +
      '<div class="row"><button class="btn pri" type="button" id="kmaNtOk">확인했어요</button>' + (todo() ? '<button class="btn" type="button" id="kmaNtAsg">과제 보기</button>' : "") + "</div>";
    document.getElementById("kmaNtOk").onclick = function () { ls(key, newest); closePanel(); };
    var ga = document.getElementById("kmaNtAsg"); if (ga) ga.onclick = function () { ls(key, newest); ntOpen = false; tab = "asg"; meView(); };
  }

  /* ---------- 과제 풀기 ---------- */
  var CUR = null, ANS = {}, TICK = null;
  /* v106: 모의고사 — 시작한 때부터 제한 시간이 흐르고, 끝나면 그때까지 고른 답을 제출한다 */
  /* v190: 과제물(kind:"form", collect.html 에서 냄) — 문항마다 ft: s 짧은 글, l 긴 글, u 링크, c 고르기(ch). 답은 모두 글자(nc:0)라 채점·응답률에는 들어가지 않는다 */
  function cntOf(a) { return (a.kind === "form" ? "과제방" : a.items.length + "문항") + ((a.files || []).length ? " · 첨부 " + a.files.length + "개" : ""); }
  function formIn(it, v, ro) {
    var k = esc(it.k), d = ro ? " disabled" : "";
    if (it.ft === "c") return '<div class="chs" role="radiogroup" aria-label="' + esc(it.title) + '">' + (it.ch || []).map(function (c) { return '<label class="ch' + (v === c ? " sel" : "") + '"><input type="radio" name="' + k + '" data-w="' + k + '" value="' + esc(c) + '"' + (v === c ? " checked" : "") + d + ">" + esc(c) + "</label>"; }).join("") + "</div>";
    if (it.ft === "e") return (v ? '<blockquote class="kev">' + esc(v) + "</blockquote>" : "") + (ro ? "" : '<button class="btn" type="button" data-ev="' + k + '">' + (v ? "다시 고르기" : "지문에서 고르기") + "</button>");   /* v208: 근거 구절 */
    if (it.ft === "l") return '<textarea data-w="' + k + '" maxlength="4000" aria-label="' + esc(it.title) + '"' + (ro ? " readonly" : "") + ">" + esc(v || "") + "</textarea>";
    return '<input type="' + (it.ft === "u" ? "url" : "text") + '" class="fin" data-w="' + k + '" maxlength="500" aria-label="' + esc(it.title) + '" placeholder="' + (it.ft === "u" ? "https://" : "") + '" value="' + esc(v || "") + '"' + (ro ? " readonly" : "") + ">";
  }
  /* v208: 근거 구절 고르기 — 고르는 동안에는 아래 줄이 '이 구절로 정하기'로 바뀐다. 자리는 ANS[k + "@"], 글은 ANS[k] */
  function evOn(a, ro) {
    var E = a.items.filter(function (i) { return i.ft === "e"; }); if (!E.length) return;
    wdWrap(run); E.forEach(function (i) { wdMark(run, ANS[i.k + "@"], "ev"); }); if (ro) return;
    [].forEach.call(run.querySelectorAll("[data-ev]"), function (b) { b.onclick = function () {
      var k = b.getAttribute("data-ev"), y = run.scrollTop, box = run.querySelector(".kma-bk"), foot = run.querySelector(".foot"), P = "", T = "", it = E.filter(function (i) { return i.k === k; })[0], first = wdOf(run, ANS[k + "@"])[0] || run.querySelector(".bkt");
      [].forEach.call(run.querySelectorAll(".wd.ev"), function (e) { e.classList.remove("ev"); }); box.classList.add("wds");
      foot.innerHTML = '<span id="kmaEvT" role="status"></span><button class="btn" type="button" id="kmaEvX">그만두기</button><button class="btn pri" type="button" id="kmaEvO">이 구절로 정하기</button>';
      var end = function () { off(); paintRun(); keepY(y); };
      var off = wdPick(box, ANS[k + "@"], function (v, t) { P = v; T = t; show(); });
      function show() { var long = T.length > 300; document.getElementById("kmaEvT").textContent = long ? "300자 안으로 골라 주세요." : T ? "“" + (T.length > 40 ? T.slice(0, 24) + " … " + T.slice(-12) : T) + "”" : (it.title ? it.title + " — " : "") + "첫 낱말과 끝 낱말을 차례로 눌러 주세요."; document.getElementById("kmaEvO").disabled = !T || long; }
      show(); document.getElementById("kmaEvX").onclick = end;
      document.getElementById("kmaEvO").onclick = function () { ANS[k] = T; ANS[k + "@"] = P; ls("kma.d." + a.id, ANS); end(); };
      if (first) first.scrollIntoView({ block: first.classList.contains("wd") ? "center" : "start" }); if (first && !first.classList.contains("wd")) run.scrollTop -= 90;
    }; });
  }
  function isExam(a) { return !!(a && a.mode === "exam" && a.min > 0); }
  function examSt(a) { return a.st || +ls("kma.x." + a.id) || 0; }
  function examLeft(a) { return examSt(a) + a.min * 60000 - Date.now(); }
  function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s = s % 60; return m + ":" + (s < 10 ? "0" : "") + s; }
  function stopTick() { if (TICK) { clearInterval(TICK); TICK = null; } }
  function startTick() {
    stopTick();
    TICK = setInterval(function () {
      var a = CUR; if (!a || a.done || !isExam(a) || run.hidden) { stopTick(); return; }
      var left = examLeft(a), el = document.getElementById("kmaTm");
      if (el) { el.textContent = "남은 시간 " + mmss(left); el.classList.toggle("low", left <= 60000); }
      if (left <= 0) { stopTick(); paintRun(); doSubmit(true); }
    }, 500);
  }
  function lateSubmit(a) {
    if (a._busy) return; a._busy = true;
    call("siteSubmit", [S.id, S.token, a.id, ls("kma.d." + a.id) || {}]).then(function (r) {
      a._busy = false; if (!r.ok) return;
      a.done = r.done; a.key = r.key; a._auto = true; ls("kma.d." + a.id, null); ls("kma.x." + a.id, null); paintPill(); paintTab(); if (!dim.hidden && S && !LOCKED) meView();
    });
  }
  var TSHOW = false, LIVEOPEN = "", LIVEWANT = null, LIVER = -1;
  function liveTell() { try { if (window.Live && Live.asg) Live.asg(run.hidden ? "" : ((CUR && CUR.id) || "")); } catch (e) {} }
  function openRun(aid, byLive) {
    CUR = (ASG || []).filter(function (a) { return a.id === aid; })[0]; if (!CUR) return false;
    if (!CUR.t && !ROLE && !CUR.done && dlA(CUR) && Date.now() > dlA(CUR)) { CUR = null; try { alert("마감이 지나 이 과제는 더 풀 수 없어요."); } catch (e) {} return false; }   /* v201: 마감이 지나면 들어가지 못한다 */
    ANS = CUR.t ? {} : (CUR.done && CUR.done.ans) ? JSON.parse(JSON.stringify(CUR.done.ans)) : (ls("kma.d." + aid) || (CUR.rt && CUR.rt.ans ? JSON.parse(JSON.stringify(CUR.rt.ans)) : {}));
    TSHOW = false; LIVEOPEN = byLive ? aid : "";
    dim.hidden = true; run.hidden = false; document.documentElement.style.overflow = "hidden"; document.body.classList.add("kma-running");
    run.setAttribute("data-ink-host", "asg:" + aid); run.setAttribute("data-ink-bottom", "78"); run.setAttribute("data-ink-ref", ".in");   /* 과제 화면 위에도 필기(js/ink.js) — 좌표는 가운데 문제 칸 기준 */
    if (!CUR.t && isExam(CUR) && !CUR.done && !examSt(CUR)) { paintStart(); liveTell(); return true; }
    paintRun(); keepY(0);
    if (!CUR.t && isExam(CUR) && !CUR.done) { if (examLeft(CUR) <= 0) doSubmit(true); else startTick(); }
    liveTell(); return true;
  }
  /* v113: 수업(화면 같이 보기) — 선생님이 과제 화면을 열면 따라온 학생 화면에도 그 과제가 뜨고, 선생님이 내린 만큼 함께 내려간다 */
  function liveAsg(aid, ratio, again) {
    if (ROLE || !S || LOCKED) return;
    if (!aid) { if (LIVEOPEN && !run.hidden) closeRun(true); LIVEOPEN = ""; LIVER = -1; return; }
    if (run.hidden || !CUR || CUR.id !== aid) {
      if (!run.hidden && CUR && CUR.id !== aid && !LIVEOPEN) return;          /* 학생이 스스로 다른 과제를 푸는 중이면 건드리지 않는다 */
      if (!ASG || !ASG.some(function (a) { return a.id === aid; })) { if (!again) { LIVEWANT = [aid, ratio]; refresh(false); } return; }
      if (!openRun(aid, true)) return; LIVER = -1;
    }
    if (ratio != null && ratio !== LIVER) { LIVER = ratio; setTimeout(function () { KEEPT = 0; var h = run.scrollHeight - run.clientHeight; if (h > 0) run.scrollTo({ top: Math.round(ratio * h), behavior: "smooth" }); }, 250); }
  }
  /* v107: 인쇄(미리 보기) — /suneung-korean/js/asgprint.js 를 그때 불러온다 */
  var printP = null;
  function printRun() {
    var a = CUR; if (!a) return;
    printP = printP || (window.KMAPrint ? Promise.resolve() : loadJs("/suneung-korean/js/asgprint.js?v=191"));
    printP.then(function () { window.KMAPrint.open(a, {}); }).catch(function () { printP = null; var m = document.getElementById("kmaRM"); if (m) m.textContent = "인쇄 화면을 불러오지 못했어요."; });
  }
  /* v208: 담벼락의 긴 글은 열 줄까지만 보이고 누르면 다 보인다 */
  function cut(box, sel) {
    [].forEach.call(box.querySelectorAll(sel), function (p) {
      p.classList.add("cut"); if (p.scrollHeight <= p.clientHeight + 2) { p.classList.remove("cut"); return; }
      var b = document.createElement("button"); b.type = "button"; b.className = "cutb"; b.textContent = "더 보기"; b.setAttribute("aria-expanded", "false");
      b.onclick = function () { var o = !p.classList.toggle("cut"); b.textContent = o ? "접기" : "더 보기"; b.setAttribute("aria-expanded", o); }; p.parentNode.insertBefore(b, p.nextSibling);
    });
  }
  /* v208: 학급 담벼락 — 과제를 낸 학생만 읽는다(규칙). 선생님이 공개하거나 끄면 바로 바뀐다 */
  var WUN = null;
  function wallOff() { if (WUN) { WUN(); WUN = null; } }
  function wallOn(a) {
    wallOff(); if (!FBCFG || !DB || !document.getElementById("kmaWall")) return;
    WUN = DB.collection("walls").doc(a.id).onSnapshot(function (d) {
      var e = document.getElementById("kmaWall"), w = (d.exists && d.data()) || {}, P = w.posts || [], T = w.t || []; if (!e) return;
      e.innerHTML = P.length ? "<h3>우리 학급 담벼락 <small>" + P.length + '개</small></h3><div class="kma-wl">' + P.map(function (p) {
        return "<article>" + (p.a || []).map(function (v, i) { return v ? (T.length > 1 ? "<small>" + esc(T[i]) + "</small>" : "") + "<p>" + linkify(esc(v)) + "</p>" : ""; }).join("") + (p.w ? "<b>" + esc(p.w) + "</b>" : "") + "</article>"; }).join("") + "</div>" : ""; cut(e, ".kma-wl p");
    }, function () {});
  }
  function closeRun(quiet) { stopTick(); wallOff(); run.hidden = true; document.documentElement.style.overflow = ""; document.body.classList.remove("kma-running"); CUR = null; LIVEOPEN = ""; liveTell(); if (quiet !== true) openPanel(); }
  function paintStart() {
    var a = CUR;
    run.innerHTML = '<div class="in"><div class="top"><div><b style="font-size:18px">' + esc(a.title) + '</b></div><button class="btn" type="button" id="kmaRX">닫기</button></div>' +
      '<div class="xs"><h2>모의고사</h2><p class="big">' + a.items.length + "문항 · 제한 시간 <b>" + a.min + "분</b></p>" +
      (a.msg ? '<p class="s" style="white-space:pre-wrap">' + esc(a.msg) + "</p>" : "") +
      "<ul><li>‘시작하기’를 누르면 그때부터 시간이 흘러요.</li><li>중간에 닫거나 다른 화면으로 가도 시간은 멈추지 않아요.</li><li>시간이 끝나면 그때까지 고른 답이 자동으로 제출돼요.</li><li>다 풀었으면 시간이 남아도 ‘제출하기’를 눌러 끝낼 수 있어요.</li></ul>" +
      '<button class="btn pri" type="button" id="kmaXS" style="font-size:16px;padding:13px 30px">시작하기</button><div class="msg" id="kmaRM" role="alert"></div></div></div>';
    document.getElementById("kmaRX").onclick = closeRun;
    document.getElementById("kmaXS").onclick = function () {
      var b = this; b.disabled = true;
      call("siteExamStart", [S.id, S.token, a.id]).then(function (r) {
        if (!r.ok || !r.st) { b.disabled = false; document.getElementById("kmaRM").textContent = r.msg || "시작하지 못했어요. 인터넷 연결을 확인해 주세요."; return; }
        a.st = r.st; ls("kma.x." + a.id, r.st);
        if (!CUR || CUR.id !== a.id) return;
        CUR.st = r.st; paintRun(); keepY(0);
        if (examLeft(CUR) <= 0) doSubmit(true); else startTick();
      });
    };
  }
  function doSubmit(auto) {
    var a = CUR; if (!a || a.t || a.done || a._busy) return; a._busy = true;
    var sb = document.getElementById("kmaSub"); if (sb) sb.disabled = true;
    call("siteSubmit", [S.id, S.token, a.id, ANS]).then(function (r) {
      a._busy = false; var same = CUR && CUR.id === a.id; if (same) CUR._busy = false;
      var sb2 = document.getElementById("kmaSub"); if (sb2) sb2.disabled = false;
      if (!r.ok) { var m = document.getElementById("kmaRM"); if (m && same) m.textContent = (auto ? "시간이 끝났어요. " : "") + (r.msg || "제출하지 못했어요.") + (auto ? " ‘제출하기’를 다시 눌러 주세요." : ""); return; }
      a.done = r.done; a.key = r.key; a._auto = !!auto; ls("kma.d." + a.id, null); ls("kma.x." + a.id, null); stopTick();
      if (same) { CUR.done = r.done; CUR.key = r.key; CUR._auto = !!auto; paintRun(); keepY(0); }
      refresh(false);
    });
  }
  function pic(p) {
    if (p.c) {   /* v175: 쪽 그림의 한 부분만 */
      var w = p.c[2] - p.c[0], hh = p.c[3] - p.c[1];
      return '<span class="kcrop" style="display:block;position:relative;overflow:hidden;width:100%;max-width:' + Math.round(w / p.w * 1400) + 'px;margin:6px 0"><span style="display:block;padding-top:' + (hh / w * 100).toFixed(3) + '%"></span>' +
        '<img src="' + esc(p.s) + '" alt="" loading="lazy" style="position:absolute;max-width:none;height:auto;margin:0;width:' + (p.w / w * 100).toFixed(3) + "%;left:" + (-p.c[0] / w * 100).toFixed(3) + "%;top:" + (-p.c[1] / hh * 100).toFixed(3) + '%"></span>';
    }
    return '<img src="' + esc(p.s) + '" width="' + p.w + '" height="' + p.h + '" loading="lazy" alt="">'; }
  function paintRun() {
    /* v125: 수능 글의 밑줄·글자 상자 — 표시가 없는 글(전에 낸 과제)이면 자리 파일을 받아 끼운 뒤 다시 그린다 */
    if (CUR && !CUR._snm && CUR.items.some(function (it) { return /^sn:/.test(it.k) && it.txt; })) {
      CUR._snm = 1; var c0 = CUR;
      if (window.ASG_SN_MARK) c0.items.forEach(snApply);
      else snm().then(function () { if (!window.ASG_SN_MARK || CUR !== c0) return; c0.items.forEach(snApply); var y = run.scrollTop; paintRun(); run.scrollTop = y; });
    }
    if (CUR && !CUR._gmw && !GMAP && CUR.items.some(function (it) { return it.gm; })) {
      CUR._gmw = 1; var c1 = CUR;
      gmMap().then(function (M) { if (!M || CUR !== c1 || run.hidden) return; var y = run.scrollTop; paintRun(); keepY(y); });
    }
    /* v145: 공무원 문항은 글자 자료(gm/t)로 — 인쇄와 같은 글·글꼴. 받기 전에는 '불러오는 중' */
    if (CUR && !CUR._gmt && CUR.items.some(function (it) { return it.gm || txOf(it); })) {   /* v147: PSAT 도 글자 자료(tx/psat) */
      var c2 = CUR; c2._gmt = 1;
      gmText().then(function (G) {
        var es = [], ts = []; c2.items.forEach(function (it) { var t = txOf(it); if (it.gm && es.indexOf(it.gm.e) < 0) es.push(it.gm.e); if (t && ts.indexOf(t.kind + ":" + t.e) < 0) ts.push(t.kind + ":" + t.e); });
        return G ? Promise.all(es.map(function (e) { return G.load(e); }).concat(ts.map(function (k) { var q = k.split(":"); return G.load(q[1], q[0]); }))) : null;
      }).then(function () { c2._gmt = 2; if (CUR !== c2 || run.hidden) return; var y = run.scrollTop; paintRun(); keepY(y); });
    }
    if (CUR && CUR._gmt === 1) { run.innerHTML = '<div class="in"><p style="padding:60px 0;text-align:center;color:var(--k-sub)">문제를 불러오는 중…</p></div>'; return; }
    var a = CUR, tv = !!a.t, done = !!a.done, key = a.key || {}, exam = isExam(a), over = !tv && exam && !done && examLeft(a) <= 0, show = done || (tv && TSHOW);
    var lc = tv && window.Live && Live.code ? Live.code() : "";
    var h = '<div class="in"><div class="top"><div><b style="font-size:18px">' + esc(a.title) + '</b><div style="font-size:13px;color:var(--k-sub)">' + cntOf(a) + (exam ? " · 모의고사 " + a.min + "분" : "") + (a.due ? " · 마감 " + esc(a.due) : "") +
      (tv ? " · " + esc(a.cls || "모든 학생") + " · 선생님 보기(제출되지 않아요)" : done ? " · 제출함" + scT(a.done, " ") + (a._auto ? " · 시간이 끝나 자동으로 제출했어요" : "") : (exam ? " · 닫아도 시간은 계속 흘러요" : "")) + '</div></div>' +
      '<div style="display:flex;gap:8px;align-items:center">' + (tv ? '<button class="btn" type="button" id="kmaTK">' + (TSHOW ? "정답 숨기기" : "정답 보기") + "</button>" : "") + (!tv && exam && !done ? '<span class="tm' + (examLeft(a) <= 60000 ? " low" : "") + '" id="kmaTm" role="timer">남은 시간 ' + mmss(examLeft(a)) + "</span>" : "") + '' + (a.kind === "form" ? "" : '<button class="btn" type="button" id="kmaPr" title="종이에 풀 수 있게 인쇄(미리 보기)">인쇄</button>') + '<button class="btn" type="button" id="kmaRX">닫기</button></div></div>' +
      (a.msg ? '<p class="s" style="margin:14px 0 0;white-space:pre-wrap">' + esc(a.msg) + "</p>" : "") +
      (a.body ? '<div class="kma-body">' + linkify(esc(a.body)) + "</div>" : "") +   /* v197: 과제방 — 과제 내용과 첨부파일 */
      ((a.files || []).length && !a.blk ? '<div class="kma-files"><b>첨부파일</b>' + a.files.map(function (f, i) { return '<button class="btn" type="button" data-kf="' + i + '">' + esc(f.name) + " <small>" + fileSz(f.size || 0) + "</small></button>"; }).join("") + "</div>" : "") +
      (!tv && a.rt && a.rt.fb ? '<div class="kma-fb"><b>선생님 의견</b><p>' + esc(a.rt.fb) + "</p>" + (a.rt.ans ? "<details><summary>처음 낸 글 보기</summary>" + a.items.map(function (it) { var v = a.rt.ans[it.k]; return v ? (a.items.length > 1 ? "<small>" + esc(it.title) + "</small>" : "") + "<p>" + esc(v) + "</p>" : ""; }).join("") + "</details>" : "") + "</div>" : "") +   /* v208 */
      (a.kind === "form" && !(a.items || []).length ? '<p class="s" style="margin:12px 0 0">다 읽고 과제를 마쳤으면 아래 ‘확인했어요’를 눌러 주세요.</p>' : "");
    /* v127: 같은 지문의 문항을 한 묶음(.set)으로 — 지문은 .set-p(넓은 화면에서는 왼쪽 붙박이 칸), 문항은 .set-q. 지문이 없는 문항은 전처럼 가운데 한 줄 */
    var qHtml = function (it, n) {
      var v = ANS[it.k], ans = key[it.k];
      var h = '<div class="q"><div class="qh"><b>' + (n + 1) + ".</b>" + esc(it.title || "") + "</div>";
      if (a.kind === "form" && it.ft) return '<div class="q"><div class="qh" style="font-size:16.5px;color:var(--k-ink)"><b>' + (n + 1) + ".</b>" + esc(it.title) + "</div>" + formIn(it, v, done || over || tv) + "</div>";
      if (it.txt) {
        h += '<div class="ask">' + mkh(it.txt.ask) + "</div>" + (it.txt.body ? '<div class="pas">' + pasH(it.txt.body, "보기:" + String(it.k || "").slice(3)) + "</div>" : "");
      }
      var gq = gmQ(it), gch = gq && gq.ch && gq.ch.length === it.nc && gq.ch.every(Boolean) ? gq.ch : null;   /* v145 */
      var gi = !gq && txOf(it) && window.GMText ? (function () { var t = txOf(it), T = GMText.get(t.e, t.kind), q = T && GMText.q(T, t.n); return q && q.img ? q.img : ""; })() : "";   /* v147: 글자로 못 옮긴 PSAT 문항 — 원래 번호를 지운 그림(시험지 글자 크기에 맞춤) */
      if (gi) h += '<div class="gmx-q kgq">' + gi + "</div>";
      else if (!gq) h += (it.q || []).map(pic).join("");
      if (gq) h += '<div class="gmx-q kgq"><div class="gmx-ask">' + gq.ask + "</div>" + gq.fig + gq.body + "</div>";
      else if (it.gm) h += '<div data-gm="' + esc(it.gm.e) + '|' + it.gm.n + '"><span style="font-size:13px;color:var(--k-faint)">문항 그림을 불러오는 중…</span></div>';
      if (it.nc) {
        var txtCh = (it.txt && it.txt.ch && it.txt.ch.length === it.nc && it.txt.ch.every(Boolean)) || !!gch;
        h += '<div class="' + (txtCh ? "chs" : "nums") + '" role="group" aria-label="' + (n + 1) + '번 답">';
        if (gch && gq.chh) h += gq.chh;
        for (var c = 1; c <= it.nc; c++) {
          var cls = show && ans ? (c === ans ? " ok" : c === v ? " no" : "") : (c === v ? " sel" : "");
          h += '<button type="button" class="ch' + cls + '" data-k="' + esc(it.k) + '" data-n="' + c + '"' + (done || over ? " disabled" : "") + ">" + CIR[c - 1] + (txtCh ? (gch ? "<span style=\"flex:1;min-width:0\">" + gch[c - 1] + "</span>" : " " + mkh(it.txt.ch[c - 1])) : "") + "</button>";
        }
        h += "</div>";
        if (show && ans) h += v === ans ? '<div class="res ok">맞았어요</div>' : '<div class="res no">' + (v ? "아쉬워요 · " : "") + "정답 " + CIR[ans - 1] + "</div>";
        else if (show) h += '<div class="res" style="color:var(--k-faint)">정답이 공개되지 않은 문항이라 채점하지 않았어요</div>';   /* v122 */
      } else {
        h += '<textarea data-w="' + esc(it.k) + '" placeholder="답을 적어 주세요"' + (done || over ? " readonly" : "") + ">" + esc(v || "") + "</textarea>";
      }
      if (it.src) h += '<div style="font-size:12px;color:var(--k-faint);margin-top:8px">' + esc(it.src) + "</div>";
      h += "</div>";
      return h;
    };
    var gmP = function (it) { var m = it.gm && GMAP && GMAP.e && GMAP.e[it.gm.e], i; if (!m || (GMAP.pg || []).indexOf(it.gm.e) >= 0) return -1; for (i = 0; i < (m.p || []).length; i++) if (m.p[i][0] <= it.gm.n && it.gm.n <= m.p[i][1]) return i; return -1; };
    var setKey = function (it, n) {
      if (it.p && it.p.imgs && it.p.imgs.length) return "P" + JSON.stringify(it.p.imgs[0]);
      if (it.txt && (it.txt.pk || it._pk)) return "T" + (it.txt.pk || it._pk);
      if (it.txt && it.txt.pas) return "S" + n;
      var g = gmP(it); return g >= 0 ? "G" + it.gm.e + "|" + g : "";
    };
    var sets = [], cur = null;
    a.items.forEach(function (it, n) { var k = setKey(it, n); if (k && cur && cur.k === k) cur.n.push(n); else { cur = { k: k, n: [n] }; sets.push(cur); } });
    if (a.blk) h += '<div class="kma-bk">' + blkH(a, qHtml) + "</div>"; else sets.forEach(function (s, si) {
      var it0 = a.items[s.n[0]], ph = "", c = s.k.charAt(0), wp;
      if (c === "P") { var t0 = txOf(it0), T0 = t0 && t0.set && window.GMText && GMText.get(t0.e, t0.kind), px = T0 ? GMText.pas(T0, t0.set) : "";   /* v147: PSAT 지문 글자 */
        ph = px ? '<div class="pas kgp">' + px + "</div>" : it0.p.imgs.map(pic).join(""); }
      else if (c === "T" || c === "S") { wp = s.n.map(function (n) { return a.items[n]; }).filter(function (x) { return x.txt && x.txt.pas; })[0];
        if (!wp && c === "T") wp = a.items.filter(function (x) { return x.txt && x.txt.pas && "T" + (x.txt.pk || x._pk) === s.k; })[0];   /* 같은 지문의 문항이 떨어져 담겼으면 그 지문을 다시 보여 준다 */
        if (wp) ph = '<div class="pas">' + pasH(wp.txt.pas, wp.txt.pk || wp._pk, wp.txt.brs) + "</div>"; }
      else if (c === "G") { var gp = s.k.slice(1).split("|"), GT = window.GMText && GMText.get(gp[0]), gx = GT ? GMText.pas(GT, +gp[1]) : "";   /* v145: 글자로 옮긴 지문 */
        ph = gx ? '<div class="pas kgp">' + gx + "</div>" : '<div data-gmp="' + esc(s.k.slice(1)) + '"><span style="font-size:13px;color:var(--k-faint)">지문 그림을 불러오는 중…</span></div>'; }
      var qs = s.n.map(function (n) { return qHtml(a.items[n], n); }).join("");
      h += ph ? '<div class="set"><div class="set-p" data-ls="' + si + '">' + ph + '</div><div class="set-q">' + qs + "</div></div>" : qs;
    });
    if (a.kind === "form" && done && !tv && a.items.length) h += '<section id="kmaWall"></section>';
    h += "</div>";
    /* v180: 서술형은 쓰는 동안 화면을 다시 그리지 않으므로 '안 푼 문제' 수를 그때그때 다시 센다 */
    var leftOf = function () { return a.items.filter(function (it) { return it.nc ? !ANS[it.k] : !String(ANS[it.k] || "").trim(); }).length; }, left = leftOf();
    var leftT = function (l) { return a.kind === "form" ? (l ? "안 쓴 칸 " + l + "개" : "다 썼어요") : l ? "안 푼 문제 " + l + "개" : "다 풀었어요"; };
    h += '<div class="foot">' + (tv ? '<span style="font-size:14px;color:var(--k-sub)">' + (lc ? "수업 <b style=\"letter-spacing:2px;color:var(--k-ink)\">" + esc(lc) + "</b> · 학생 화면에도 이 과제가 떠 있어요" : "학생과 함께 보려면") + "</span>" + (lc ? "" : (can("live") && window.Live && Live.open ? '<button class="btn pri" type="button" id="kmaLv">학생 화면에 띄우기(수업 열기)</button>' : "")) + '<button class="btn" type="button" id="kmaRX2">닫기</button>' : done ? '<span style="font-size:14px">제출했어요' + scT(a.done, " · ") + '</span><button class="btn" type="button" id="kmaRX2">닫기</button>'
      : '<span id="kmaLeft" style="font-size:14px;color:var(--k-sub)">' + (a.kind === "form" && !a.items.length ? "" : leftT(left)) + '</span><button class="btn pri" type="button" id="kmaSub">' + (a.kind === "form" && !a.items.length ? "확인했어요" : "제출하기") + "</button>") + '<span class="msg" id="kmaRM" role="alert" style="margin:0"></span></div>';
    var keepIn = {};   /* v127: 지문 칸 안에서 보던 자리(답을 고르면 화면을 다시 그리므로) */
    if (run._cur === a.id) [].forEach.call(run.querySelectorAll(".set-p[data-ls]"), function (e) { if (e.scrollTop) keepIn[e.getAttribute("data-ls")] = e.scrollTop; });
    run._cur = a.id; run._keepIn = keepIn;
    run.innerHTML = h;
    setTops(); keepBoxes(); evOn(a, done || over || tv);
    fillGm(); wallOn(a);
    document.getElementById("kmaRX").onclick = closeRun;
    [].forEach.call(run.querySelectorAll("[data-kf]"), function (b) { b.onclick = function () { var f = a.files[+b.dataset.kf], t = b.innerHTML; b.disabled = true; b.textContent = "받는 중…"; fileSave(f).catch(function () { alert("파일을 받지 못했어요. 잠시 뒤 다시 눌러 주세요."); }).then(function () { b.disabled = false; b.innerHTML = t; }); }; });
    var pb = document.getElementById("kmaPr"); if (pb) pb.onclick = printRun;
    var x2 = document.getElementById("kmaRX2"); if (x2) x2.onclick = closeRun;
    var tk = document.getElementById("kmaTK"); if (tk) tk.onclick = function () { TSHOW = !TSHOW; var y = run.scrollTop; paintRun(); keepY(y); };
    var lv = document.getElementById("kmaLv"); if (lv) lv.onclick = function () { lv.disabled = true; Live.open(); var n = 0, iv = setInterval(function () { if ((Live.code && Live.code()) || ++n > 20) { clearInterval(iv); if (!run.hidden && CUR && CUR.t) { var y = run.scrollTop; paintRun(); keepY(y); liveTell(); } } }, 400); };
    run.querySelectorAll(".ch[data-k]").forEach(function (b) { b.onclick = function () { ANS[b.dataset.k] = +b.dataset.n; if (!tv) ls("kma.d." + a.id, ANS); var y = run.scrollTop; paintRun(); keepY(y); }; });
    run.querySelectorAll("[data-w]").forEach(function (t) { t.oninput = function () { ANS[t.dataset.w] = t.value; if (t.type === "radio") run.querySelectorAll(".ch").forEach(function (c) { var r = c.querySelector("input"); if (r) c.classList.toggle("sel", r.checked); }); if (!tv) ls("kma.d." + a.id, ANS);
      var l = leftOf(), le = document.getElementById("kmaLeft"), b = document.getElementById("kmaSub"), m = document.getElementById("kmaRM");
      if (le) le.textContent = leftT(l);
      if (b && b.dataset.sure) { delete b.dataset.sure; b.textContent = "제출하기"; if (m) m.textContent = ""; } }; });
    var sb = document.getElementById("kmaSub");
    if (sb) sb.onclick = function () {
      var l = leftOf(); if (l && !over && !confirmLeft(sb, l)) return;
      if (a.kind === "form") {   /* 한 학급의 과제물이 문서 하나(1MiB)에 모이므로 한 사람 4,000자까지 */
        var fm = document.getElementById("kmaRM"), tot = a.items.reduce(function (s, it) { return s + String(ANS[it.k] || "").length; }, 0), bad = a.items.filter(function (it) { var v = String(ANS[it.k] || "").trim(); return it.ft === "u" && v && !/^https?:\/\/\S+\.\S+/i.test(v); })[0];
        if (tot > 4000) { fm.textContent = "모두 4,000자까지 낼 수 있어요. 지금 " + tot.toLocaleString() + "자예요."; return; }
        if (bad) { fm.textContent = "링크는 https:// 로 시작하는 주소를 넣어 주세요."; return; }
      }
      doSubmit(false);
    };
  }
  /* v145: 공무원 문항 글자 자료 — gmtext.js(화면·인쇄 같은 글) */
  var GMTP = null;
  function gmText() { if (window.GMText) return Promise.resolve(window.GMText); return GMTP || (GMTP = loadJs("/suneung-korean/js/gmtext.js?v=191").then(function () { return window.GMText || null; }, function () { GMTP = null; return null; })); }
  function gmQ(it) { if (!window.GMText) return null; var t = txOf(it), T = t ? GMText.get(t.e, t.kind) : it.gm ? GMText.get(it.gm.e) : null, q = T && GMText.q(T, t ? t.n : it.gm.n); return q && q.ask !== undefined ? q : null; }
  /* v147: PSAT 문항 열쇠 adv:psat:PS2025A-07 → {회차, 번호, 묶음} */
  /* 화면(과제 풀기)에서 글자로 보이는 것은 PSAT만 — LEET·임용 화면은 원본 그림(선생님 방침 2026-11-25). 인쇄(asgprint)는 LEET 2024~2026도 글자 */
  function txOf(it) { var m = /^adv:(psat):((?:PS|LEET)\d{4}[A-Z])-(\d+)$/.exec(it && it.k || ""); if (!m) return null; var p = it.p && it.p.imgs && it.p.imgs[0], s = p && /-p(\d+-\d+)\.webp/.exec(p.s || ""); return { kind: m[1], e: m[2], n: +m[3], set: s ? s[1] : "" }; }
  /* 공무원 문항: /advanced-korean/gm/q/<회차>.json 에서 그림을 가져와 채운다(같은 지문은 처음 한 번만) */
  var KEEPY = 0, KEEPT = 0;
  /* 다시 그린 뒤 보던 자리 지키기: 그림이 늦게 들어와 높이가 바뀌어도 1.5초 동안은 그 자리로 되돌린다(손으로 움직이면 그만둔다) */
  function keepY(y) { KEEPY = y; KEEPT = Date.now(); run.scrollTop = y; }
  function keepBoxes() { var k = run._keepIn || {}; [].forEach.call(run.querySelectorAll(".set-p[data-ls]"), function (e) { var y = k[e.getAttribute("data-ls")]; if (y && Math.abs(e.scrollTop - y) > 1) e.scrollTop = y; }); }
  /* 붙박이 지문 칸이 과제 머리 아래·아래 띠 위에 오도록 */
  function setTops() { var t = run.querySelector(".top"), f = run.querySelector(".foot"); run.style.setProperty("--kr-top", ((t ? t.offsetHeight : 74) + 2) + "px"); run.style.setProperty("--kr-bot", ((f ? f.offsetHeight : 64) + 8) + "px"); run.classList.toggle("sets", !!run.querySelector(".set")); }
  window.addEventListener("resize", function () { if (!run.hidden && CUR) setTops(); });
  function reKeep() { if (Date.now() - KEEPT < 1500 && Math.abs(run.scrollTop - KEEPY) > 1) run.scrollTop = KEEPY; }
  run.addEventListener("load", function (e) { if (e.target && e.target.tagName === "IMG") reKeep(); }, true);
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) { run.addEventListener(t, function () { KEEPT = 0; }, { passive: true }); });
  /* v121: 받아 오기 — 실패하면 조금 쉬었다 다시(모두 tries번), 한 번에 셋까지만, 실패는 기억하지 않는다 */
  function getJson(url, tries) {
    return new Promise(function (res) {
      var k = 0;
      (function go() {
        var ac = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ac) ac.abort(); }, 45000);
        fetch(url + (k ? (url.indexOf("?") < 0 ? "?" : "&") + "r=" + k : ""), ac ? { signal: ac.signal } : {}).then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (d) { clearTimeout(t); res(d); }, function () { clearTimeout(t); if (++k < tries) setTimeout(go, k * 1500); else res(null); });
      })();
    });
  }
  function slot(fn) {
    return new Promise(function (res) {
      var go = function () { GMN++; fn().then(function (v) { GMN--; res(v); var n = GMW.shift(); if (n) n(); }); };
      if (GMN < 3) go(); else GMW.push(go);
    });
  }
  /* 회차 통째 파일(1~2MB) — 그림을 따로 받지 못했을 때, 선생님 화면, 인쇄에서 쓴다 */
  function gmExam(e) {
    if (GMD[e]) return Promise.resolve(GMD[e]);
    if (!GMC[e]) GMC[e] = slot(function () { return getJson("/advanced-korean/gm/q/" + e + ".json?v=143", 3); }).then(function (d) { delete GMC[e]; if (d) GMD[e] = d; return d; });
    return GMC[e];
  }
  /* 문항 그림 목록(크기·지문 범위·필기 열쇠) */
  function gmMap() {
    if (GMAP) return Promise.resolve(GMAP);
    if (!GMAPP) GMAPP = getJson("/advanced-korean/gm/imap.json?v=143", 3).then(function (d) { GMAPP = null; if (d && d.e) GMAP = d; return GMAP; });
    return GMAPP;
  }
  function gmTag(e, kind, id, m, alt) {   /* m = [너비, 높이, 필기 열쇠, (확장자)] */
    return '<img src="/advanced-korean/gm/i/' + esc(e) + "-" + kind + id + "." + (m[3] || "webp") + '" width="' + m[0] + '" height="' + m[1] + '" data-ik="' + esc(m[2]) + '" data-gmf="' + esc(e) + "|" + kind + "|" + id + '" alt="' + alt + '" decoding="async">';
  }
  function fillGm() {
    var shown = {}, els = [].slice.call(run.querySelectorAll("[data-gm]"));
    if (!els.length) return;
    var link = function (e, n) { return '<a href="/advanced-korean/gongmuwon.html#exam/' + esc(e) + '" target="_blank" rel="noopener">시험지에서 ' + n + '번 보기 ↗</a>'; };
    var fail = function (el) { el.innerHTML = '<span style="font-size:14px;color:var(--k-sub)">문항 그림을 불러오지 못했어요. </span><button type="button" class="btn" data-gmre style="padding:6px 12px;font-size:13.5px">다시 불러오기</button>'; };
    /* 회차 통째 파일로 채우기(예전 방식) */
    var byExam = function (el, e, n) {
      gmExam(e).then(function (d) {
        if (!el.isConnected) return;
        if (!d) { fail(el); return; }
        var q = (d.q || []).filter(function (x) { return x.n === n; })[0], h = "";
        (d.p || []).forEach(function (x, i) { if (x.rng[0] <= n && n <= x.rng[1] && !shown[e + i]) { shown[e + i] = 1; h += '<img src="' + x.img + '" alt="지문">'; } });
        el.innerHTML = h + (q ? '<img src="' + q.img + '" alt="' + n + '번 문항">' : link(e, n));
        reKeep();
      });
    };
    gmMap().then(function (M) {
      [].forEach.call(run.querySelectorAll("[data-gmp]"), function (el) {   /* v127: 지문 칸 */
        var p = el.getAttribute("data-gmp").split("|"), e = p[0], i = +p[1], m = M && M.e[e], x = m && m.p && m.p[i];
        if (x) { el.innerHTML = gmTag(e, "p", i, x.slice(2), "지문"); shown[e + i] = 1; } else el.innerHTML = "";
      });
      keepBoxes();
      els.forEach(function (el) {
        if (!el.isConnected) return;
        var p = el.dataset.gm.split("|"), e = p[0], n = +p[1], m = M && M.e[e];
        if (M && (M.pg || []).indexOf(e) >= 0) { el.innerHTML = link(e, n); return; }   /* 쪽 그림만 있는 회차: 시험지로 가는 줄 */
        if (!m) { byExam(el, e, n); return; }
        var h = "";
        (m.p || []).forEach(function (x, i) { if (x[0] <= n && n <= x[1] && !shown[e + i]) { shown[e + i] = 1; h += gmTag(e, "p", i, x.slice(2), "지문"); } });
        el.innerHTML = h + (m.q && m.q[n] ? gmTag(e, "q", n, m.q[n], n + "번 문항") : link(e, n));
      });
      reKeep();
    });
  }
  /* 다시 불러오기 단추 */
  run.addEventListener("click", function (ev) { var b = ev.target.closest && ev.target.closest("[data-gmre]"); if (!b) return; ev.preventDefault(); b.disabled = true; b.textContent = "불러오는 중…"; fillGm(); });
  /* 안 푼 문제가 있으면 한 번 더 누르게 한다(창 띄우지 않음) */
  function confirmLeft(b, left) {
    if (b.dataset.sure) return true;
    b.dataset.sure = "1"; b.textContent = "그래도 제출하기"; document.getElementById("kmaRM").textContent = (CUR && CUR.kind === "form" ? "안 쓴 칸이 " : "안 푼 문제가 ") + left + "개 있어요.";
    return false;
  }

  /* ---------- 푼 기록 보내기 ---------- */
  var timer = null;
  function record(k, ok, a, c) {
    if (!S || !k) return;
    var q = ls(QKEY) || []; q.push({ k: String(k), ok: !!ok, a: a || "", t: Date.now(), c: +c || 0 }); ls(QKEY, q.slice(-1000));
    clearTimeout(timer); timer = setTimeout(flush, 3000);
  }
  function flush() {
    var q = ls(QKEY) || []; if (!S || !q.length) return;
    var b = q.slice(0, 300);
    call("siteSave", [S.id, S.token, b]).then(function (r) {
      if (r.ok) { var now = ls(QKEY) || []; ls(QKEY, now.slice(b.length)); if (now.length > b.length) flush(); }
      else if (r.relogin) { lockOut(); }
    });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "hidden" || !S) return;
    if (FBCFG) { flush(); return; }
    var q = ls(QKEY) || []; if (!q.length || !navigator.sendBeacon) return;
    try { if (navigator.sendBeacon(KMA_URL, new Blob([JSON.stringify({ fn: "siteSave", args: [S.id, S.token, q.slice(0, 300)] })], { type: "text/plain;charset=utf-8" }))) ls(QKEY, q.slice(300)); } catch (e) {}
  });

  /* ---------- 선생님: 과제로 내기 ---------- */
  function assign(items, pre) {   /* v175: pre = { title, msg } — 과제 창에 미리 채운다 */
    if (ROLE && !can("asg")) { dim.hidden = false; box().innerHTML = '<h2 id="kmaH">과제로 내기</h2><p class="s">관리자가 이 기능을 꺼 두었어요.</p><div class="row"><button class="btn" type="button" id="kmaX">닫기</button></div>'; document.getElementById("kmaX").onclick = closePanel; return; }
    if (FBCFG && !ss("kma.tpw")) {
      dim.hidden = false; box().innerHTML = '<h2 id="kmaH">과제로 내기</h2><p class="s">선생님인지 확인하는 중…</p>';
      call("teacherPing", []).then(function (r) { if (r.ok) ss("kma.tpw", "fb"); assign2(items, pre); });
      return;
    }
    assign2(items, pre);
  }
  function assign2(items, pre) {
    pre = pre || {};
    var pw = ss("kma.tpw");
    dim.hidden = false;
    if (!pw) {
      box().innerHTML = '<h2 id="kmaH">과제로 내기</h2><p class="s">' + (FBCFG ? "선생님 아이디로 로그인해야 과제를 낼 수 있어요. 로그아웃한 뒤 로그인 창에서 '선생님'을 골라 들어와 주세요." : "선생님 화면에서 선생님 비밀번호로 먼저 들어와 주세요. 같은 창(탭)에서 이 화면으로 돌아오면 과제를 낼 수 있어요.") + '</p><div class="row"><button class="btn" type="button" id="kmaX">닫기</button></div>';
      document.getElementById("kmaX").onclick = closePanel; return;
    }
    var noKey = items.filter(function (x) { return x.nc && !x.ans; }).length;
    var th = themeClean(pre.theme) || themeAuto(items, "", "");   /* v193: 테마 — 맨 위에 보이고 고칠 수 있다 */
    box().innerHTML = '<p class="kma-th"><span>테마</span>' + thSel("kmaTh", th) + '</p><h2 id="kmaH">과제로 내기</h2><p class="s">담은 ' + items.length + "문항을 학생들에게 과제로 냅니다. 객관식은 학생이 제출하면 바로 채점되고, 정답은 제출한 뒤에만 보여요." + (noKey ? " (정답이 없는 " + noKey + "문항은 채점하지 않아요.)" : "") + "</p>" +
      '<label class="f" for="kmaT">제목 <small style="font-weight:400;color:var(--k-sub)">고쳐 쓸 수 있어요</small></label><input type="text" id="kmaT" maxlength="60" value="' + esc(pre.title ? String(pre.title).slice(0, 60) : new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric" }) + " 과제") + '">' +
      '<label class="f" for="kmaG">안내 말(선택)</label><textarea id="kmaG" maxlength="400" style="min-height:70px">' + esc(pre.msg ? String(pre.msg).slice(0, 400) : "") + '</textarea>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="kmaD">마감일(선택)</label><input type="date" id="kmaD"></div><div><label class="f" for="kmaC">학급</label><select id="kmaC"><option value="">불러오는 중…</option></select></div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="kmaK">종류</label><select id="kmaK"><option value="">과제 · 시간 제한 없음</option><option value="exam">모의고사 · 시간 제한</option></select></div><div><label class="f" for="kmaMin">제한 시간(분)</label><input type="text" inputmode="numeric" id="kmaMin" maxlength="3" value="' + Math.max(5, Math.round(items.length * 1.5)) + '" disabled></div></div>' +
      '<div class="kma-op"><label><input type="checkbox" id="kmaKa"> 정답은 마감일이 지난 뒤에 보여 주기</label><input type="checkbox" id="kmaLk" hidden><small class="s">마감일이 지나면 학생은 더 풀 수 없어요.</small></div>' +   /* v199 */
      '<div class="msg" id="kmaM" role="alert"></div><div class="row"><button class="btn pri" type="button" id="kmaGo">과제 내기</button><button class="btn" type="button" id="kmaX">닫기</button></div>';
    document.getElementById("kmaX").onclick = closePanel;
    thBind("kmaTh");
    call("teacherClasses", []).then(function (r) {
      var sel = document.getElementById("kmaC"); if (!sel) return;
      var list = (r && r.ok && r.list) || [], adm = !!(r && r.admin);
      sel.innerHTML = (adm || !list.length ? '<option value="">' + (adm ? "모든 학생" : "학급이 없어요 — 먼저 학급을 만들어 주세요") + "</option>" : "") + list.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("");
      if (!adm && !list.length) { document.getElementById("kmaGo").disabled = true; document.getElementById("kmaM").innerHTML = '첫 화면 위쪽 ‘학생 현황’에서 학급을 만든 뒤 과제를 낼 수 있어요.'; }
    });
    document.getElementById("kmaK").onchange = function () {
      var x = this.value === "exam", t = document.getElementById("kmaT"); document.getElementById("kmaMin").disabled = !x; document.getElementById("kmaGo").textContent = x ? "모의고사 내기" : "과제 내기";
      t.value = x ? t.value.replace(/과제$/, "모의고사") : t.value.replace(/모의고사$/, "과제");
    };
    document.getElementById("kmaGo").onclick = function () {
      var b = this, key = {}, ka = document.getElementById("kmaKa").checked ? 1 : 0, lk = document.getElementById("kmaLk").checked ? 1 : 0;
      if ((ka || lk) && !document.getElementById("kmaD").value) { document.getElementById("kmaM").textContent = "정답 공개·받지 않기를 쓰려면 마감일을 정해 주세요."; return; }
      b.disabled = true;
      items.forEach(function (x) { if (x.ans) key[x.k] = x.ans; });
      call("saveSiteAssign", [pw, { theme: document.getElementById("kmaTh").value, title: document.getElementById("kmaT").value, msg: document.getElementById("kmaG").value, due: document.getElementById("kmaD").value, cls: document.getElementById("kmaC").value, items: items, key: key, mode: document.getElementById("kmaK").value, min: document.getElementById("kmaMin").value, ka: ka, lk: lk }]).then(function (r) {
        b.disabled = false;
        if (!r.ok) { document.getElementById("kmaM").textContent = r.msg || "내지 못했어요."; return; }
        box().innerHTML = '<h2 id="kmaH">냈어요</h2><p class="s">학생들이 로그인하면 오른쪽 아래 단추에 과제가 보여요. 제출 현황은 첫 화면 위쪽 ‘과제’에서 볼 수 있어요.</p><div class="row"><a class="btn pri" href="/suneung-korean/teacher.html#asg">제출 현황 보기</a><button class="btn" type="button" id="kmaX">닫기</button></div>';
        document.getElementById("kmaX").onclick = closePanel;
      }).catch(function (e) { b.disabled = false; document.getElementById("kmaM").textContent = (e && e.message) || "내지 못했어요. 다시 눌러 주세요."; });   /* v196 */
    };
  }

  /* 처음 열 때: 로그인되어 있으면 요약·과제 수 받아 오기 + 남은 기록 보내기 */
  /* 서버가 '로그인 안 됨'이라고 답하면(msg 없음) 잠그고, 연결이 안 된 것뿐이면(msg 있음) 그대로 둔다 */
  if (S) { call("siteResume", [S.id, S.token]).then(function (r) { if (!r.ok) { if (!r.msg) lockOut(); return; } SUM = r.sum; flush(); checkRole().then(function () { refresh(false); }); }); }
  window.addEventListener("hashchange", function () { if (S && !NOUI && /^#asg=/.test(location.hash || "")) refresh(false); });
})();

/* v126: 새미 기픈 므른 회차별 보기 — 화면이 넓으면(가로 960px 이상·세로 520px 이상: 컴퓨터, 가로로 든 태블릿) 지문은 왼쪽에 붙박아 두고 문제는 오른쪽에 펼친다.
   좁으면(세로로 든 태블릿·휴대전화) 전처럼 지문 아래에 문제. 이때 왼쪽 조건 칸은 숨겨 화면을 가득 쓴다(나가려면 ‘← 목록으로’).
   suneung.html 을 고치지 않고, 그 화면의 renderExamView 가 그린 것을 감싼다. */
(function () {
  var sec = document.getElementById("examView");
  if (!sec || typeof window.renderExamView !== "function" || !document.querySelector("main.layout")) return;
  var MQ = "(min-width:960px) and (min-height:520px)", mq = window.matchMedia(MQ);
  var st = document.createElement("style"); st.id = "ev-two";
  st.textContent = "@media " + MQ + "{" +
    "body.ev-on main.layout{grid-template-columns:minmax(0,1fr)!important}body.ev-on main.layout>#filterPanel,body.ev-on main.layout>aside.side{display:none!important}" +
    ".pg.two{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(0,1fr);align-items:start;overflow:visible}" +
    ".pg.two>.pg-head{grid-column:1/-1;border-radius:var(--radius) var(--radius) 0 0}" +
    ".pg.two>.pg-body{position:sticky;top:var(--ev-top,74px);max-height:calc(100vh - var(--ev-top,74px) - 8px);max-height:calc(100dvh - var(--ev-top,74px) - 8px);overflow:auto;-webkit-overflow-scrolling:touch;border-right:1px solid var(--line);padding:14px}" +
    ".pg.two>.pg-body .passage{max-height:none;overflow:visible;border:0;padding:6px 8px;background:transparent}" +
    ".pg.two>.pg-side{min-width:0}" +
    ".pg.two>.pg-side>.pg-qs{padding:12px 16px;position:sticky;top:var(--ev-top,74px);z-index:2;background:var(--bg);border-bottom:1px solid var(--line)}" +
    ".pg.two>.pg-side>.detail{border-top:0;border-bottom:1px solid var(--line);border-radius:0;background:var(--bg)}.pg.two>.pg-side>.detail:last-child{border-bottom:0}" +
    "}";
  document.head.appendChild(st);
  function top() { var g = document.querySelector("header.gnb"), h = g && getComputedStyle(g).position === "sticky" ? Math.round(g.getBoundingClientRect().height) + 1 : 8; document.documentElement.style.setProperty("--ev-top", h + "px"); }
  function openAll(side) {
    [].forEach.call(side.querySelectorAll(".detail"), function (d) { d.hidden = false; });
    [].forEach.call(side.querySelectorAll(".qbtn"), function (q) { q.classList.add("on"); q.setAttribute("aria-expanded", "true"); });
  }
  function wrap() {
    document.body.classList.toggle("ev-on", !sec.hidden);
    if (sec.hidden) return;
    top();
    [].forEach.call(sec.querySelectorAll("article.pg"), function (pg) {
      var body = null, kids = [], i, e;
      for (i = 0; i < pg.children.length; i++) { e = pg.children[i]; if (e.classList.contains("pg-body")) body = e; else if (e.classList.contains("pg-qs") || e.classList.contains("detail")) kids.push(e); }
      if (pg.classList.contains("two") || !body) return;
      var side = document.createElement("div"); side.className = "pg-side";
      kids.forEach(function (k) { side.appendChild(k); });
      pg.appendChild(side); pg.classList.add("two");
      var qs = side.querySelector(".pg-qs"); if (qs) qs.classList.add("ev-bar");   /* 필기 층이 이 붙박이 줄 아래로 가게(ink.js liftBars) */
      if (mq.matches) openAll(side);   /* 나란히 볼 때는 문항을 처음부터 펼쳐 둔다 */
    });
  }
  var old = window.renderExamView;
  window.renderExamView = function (f) { old(f); try { wrap(); } catch (e) { } };
  try { new MutationObserver(function () { document.body.classList.toggle("ev-on", !sec.hidden); }).observe(sec, { attributes: true, attributeFilter: ["hidden"] }); } catch (e) { }
  /* 태블릿을 돌려 넓어지면 문항을 펼친다 */
  var onMq = function () { top(); if (mq.matches && !sec.hidden) [].forEach.call(sec.querySelectorAll(".pg.two>.pg-side"), openAll); };
  if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
  window.addEventListener("resize", top);
  /* 나란히 볼 때 문항 번호를 누르면 접지 않고 그 문항으로 간다 */
  sec.addEventListener("click", function (e) {
    var q = e.target.closest && e.target.closest(".pg.two .qbtn"); if (!q || !mq.matches) return;
    e.stopImmediatePropagation();
    var d = null, l = q.closest(".pg").querySelectorAll(".detail"), i; for (i = 0; i < l.length; i++) if (l[i].getAttribute("data-key") === q.getAttribute("data-key")) d = l[i];
    if (!d) return; d.hidden = false; q.classList.add("on"); q.setAttribute("aria-expanded", "true");
    var bar = q.closest(".pg-qs"), off = (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--ev-top"), 10) || 74) + (bar ? bar.getBoundingClientRect().height : 0) + 6;
    window.scrollTo({ top: d.getBoundingClientRect().top + window.pageYOffset - off, behavior: "smooth" });
  }, true);
  if (!sec.hidden) wrap();
})();

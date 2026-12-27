const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const arNum = (n) => String(n);

let DATA = null;
let msStage = "all";
let msQuart = "all";
let pubKind = "all";
const accepted = new Set();

function quartileClass(q, isSCIE) {
  if (!isSCIE || q === "غير SCIE") return "gap";
  if (String(q).startsWith("Q1")) return "q1";
  if (String(q).startsWith("Q2")) return "q2";
  if (String(q).startsWith("Q3")) return "q3";
  if (String(q).startsWith("Q4")) return "q4";
  return "";
}

function stageCounts(papers) {
  const c = {};
  papers.forEach((p) => { c[p.stage] = (c[p.stage] || 0) + 1; });
  return c;
}

function renderHero(d) {
  const m = d.meta;
  $("heroOwner").textContent = m.owner + " · " + m.university;
  $("weeklyBadge").textContent = m.weeklyBadge;
  $("heroTitle").textContent = m.title;
  $("heroAff").textContent = m.affiliation;
  $("lastUpdated").textContent = m.lastUpdatedArabic;
  document.title = m.title + " | " + m.owner;
  const papers = d.submittedPapers;
  const scie = papers.filter((p) => p.isSCIE).length;
  const non = papers.length - scie;
  const pipe = papers.reduce((s, p) => s + Number(p.projectedPromotionUnits || 0), 0);
  const st = stageCounts(papers);
  const b = d.promotionBaseline;
  $("heroNote").innerHTML = "دراسة الليزر البرازيلية هي الوحيدة في جدول المنشورات التي ثبت نشرها في مجلة <strong>SCIE</strong>. يُظهر الناشر جامعة جازان في المرتبة الثانية ضمن الانتساب، ولذلك لم تُحتسب لها بدل وفق الضوابط الحالية.";
  $("heroStats").innerHTML = [
    ["<b>" + papers.length + "</b>", "مخطوطات نشطة: " + scie + " في SCIE و" + non + " خارج SCIE", ""],
    ["<b>" + fmt(b.recordedUnits) + "</b>", "وحدات منشورة مسجّلة من أصل " + fmt(d.promotionRules.requiredUnits) + " · الخط", "النشط يزيد " + fmt(pipe) + " وحدة متوقعة"],
    ["<b><bdi dir=\"ltr\">" + arNum(st.decision || 0) + " / " + arNum(st.review || 0) + " / " + arNum(st.editor || 0) + " / " + arNum(st.submitted || 0) + "</bdi></b>", "قرار / تحكيم / محرر / مرفوعة", "توزيع المراحل التحريرية للمخطوطات النشطة"],
    ["<b>" + b.publishedSCIECount + " من " + b.publishedCount + "</b>", "منشورات SCIE مثبتة في الجدول السابق · جازان", "ثانية في الانتساب"]
  ].map((x) => "<div>" + x[0] + x[1] + (x[2] ? "<small>" + x[2] + "</small>" : "") + "</div>").join("");
}

function renderDashboard(d) {
  const papers = d.submittedPapers;
  const scie = papers.filter((p) => p.isSCIE).length;
  const pipe = papers.reduce((s, p) => s + Number(p.projectedPromotionUnits || 0), 0);
  const st = stageCounts(papers);
  const b = d.promotionBaseline;
  $("kpis").innerHTML = [
    ["المخطوطات المرفوعة حالياً", String(papers.length), scie + " في SCIE و" + (papers.length - scie) + " خارج SCIE", ""],
    ["وحدات الترقية المنشورة", fmt(b.recordedUnits), "من جدول الأبحاث الثمانية نحو عتبة " + fmt(d.promotionRules.requiredUnits) + " لأستاذ مشارك", ""],
    ["الوحدات المتوقعة في الخط النشط", "+" + fmt(pipe), "تقدير غير معتمد حتى القبول والنشر النهائي", "accent"],
    ["مراحل التحرير", "<bdi dir=\"ltr\">" + [st.decision || 0, st.review || 0, st.editor || 0, st.submitted || 0].join(" / ") + "</bdi>", "قرار قريب · تحت التحكيم · لدى المحرر · مرفوعة / فحص فني", ""],
    ["منشورات SCIE السابقة", b.publishedSCIECount + " من " + b.publishedCount, "وحدات SCIE المنشورة حالياً " + fmt(b.scieOnlyUnits) + ". الانتساب عائق في البحث الوحيد المؤكد", ""]
  ].map((k) => '<div class="kpi ' + k[3] + '"><span>' + k[0] + "</span><b>" + k[1] + "</b><small>" + k[2] + "</small></div>").join("");

  const maxStage = Math.max(1, ...d.stages.map((s) => st[s.key] || 0));
  $("stageBars").innerHTML = d.stages.map((s) => {
    const n = st[s.key] || 0;
    return '<div class="bar"><span>' + esc(s.label) + '</span><div class="track"><div class="fill" style="width:' + (n / maxStage * 100) + '%"></div></div><span class="n">' + n + "</span></div>";
  }).join("");

  const qCounts = d.quartileGroups.map((g) => ({
    label: g.label,
    n: papers.filter((p) => g.values.includes(p.quartile)).length,
    key: g.key
  }));
  const maxQ = Math.max(1, ...qCounts.map((q) => q.n));
  const colors = { q1: "", q2: "teal2", q3: "navy", q4: "gold", nonsci: "slate" };
  $("quartileBars").innerHTML = qCounts.map((q) =>
    '<div class="bar"><span>' + esc(q.label) + '</span><div class="track"><div class="fill ' + (colors[q.key] || "") + '" style="width:' + (q.n / maxQ * 100) + '%"></div></div><span class="n">' + q.n + "</span></div>"
  ).join("");
}

function pill(label, pressed, attrs) {
  return '<button type="button" aria-pressed="' + (pressed ? "true" : "false") + '" ' + attrs + ">" + esc(label) + "</button>";
}

function renderManuscriptFilters(d) {
  $("stagePills").innerHTML = pill("الكل", true, 'data-stage="all"') + d.stages.map((s) => pill(s.label, false, 'data-stage="' + esc(s.key) + '"')).join("");
  $("quartPills").innerHTML = pill("الكل", true, 'data-quart="all"') + pill("SCIE", false, 'data-quart="scie"') + d.quartileGroups.map((g) => pill(g.label, false, 'data-quart="' + esc(g.key) + '"')).join("");
  $("stagePills").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    msStage = b.dataset.stage;
    [...$("stagePills").querySelectorAll("button")].forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    renderManuscripts();
  };
  $("quartPills").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    msQuart = b.dataset.quart;
    [...$("quartPills").querySelectorAll("button")].forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    renderManuscripts();
  };
  $("msQ").oninput = renderManuscripts;
}

function matchesQuart(p, mode) {
  if (mode === "all") return true;
  if (mode === "scie") return !!p.isSCIE;
  const g = DATA.quartileGroups.find((x) => x.key === mode);
  return g ? g.values.includes(p.quartile) : true;
}

function manuscriptCard(p, i) {
  const badge = !p.isSCIE ? "غير SCIE" : (p.quartile && p.quartile !== "SCIE" ? "SCIE · " + p.quartile : "SCIE");
  return '<article class="card" data-id="' + esc(p.id) + '">' +
    '<div class="ms">' +
      "<div><h3>" + esc(p.title) + '</h3><bdi class="journal" dir="ltr">' + esc(p.journal) + '</bdi><span class="publisher">' + esc(p.publisher) + "</span></div>" +
      '<div><span class="mid" dir="ltr">' + esc(p.id) + "</span></div>" +
      '<div><span class="tag ' + quartileClass(p.quartile, p.isSCIE) + '">' + esc(badge) + '</span><small style="display:block;margin-top:4px">' + esc(p.route) + "</small></div>" +
      "<div><b>" + esc(p.authorship) + '</b><small style="display:block">وحدات ترقية متوقعة <span class="units">' + fmt(p.projectedPromotionUnits) + "</span></small></div>" +
      '<div><span class="stage ' + esc(p.stage) + '">' + esc(p.stageLabel) + '</span><span class="statusEn">' + esc(p.statusLabel) + "</span><small>" + esc(p.submittedDate) + "</small></div>" +
    "</div>" +
    (p.notes ? '<div class="notes">' + esc(p.notes) + "</div>" : "") +
  "</article>";
}

function renderManuscripts() {
  const q = $("msQ").value.trim().toLowerCase();
  const papers = DATA.submittedPapers.filter((p) => {
    if (msStage !== "all" && p.stage !== msStage) return false;
    if (!matchesQuart(p, msQuart)) return false;
    if (!q) return true;
    const hay = [p.id, p.title, p.journal, p.publisher, p.indexing, p.quartile, p.route, p.statusLabel, p.notes, p.authorship, p.stageLabel].join(" ").toLowerCase();
    return hay.includes(q);
  });
  $("msCount").textContent = String(DATA.submittedPapers.length);
  $("msShown").textContent = "المعروض: " + papers.length + " من " + DATA.submittedPapers.length;
  $("msList").innerHTML = papers.map(manuscriptCard).join("");
  $("msEmpty").hidden = papers.length > 0;
}

function renderPromotion(d) {
  const r = d.promotionRules;
  $("promoIntro").textContent = "وحدات الترقية التقديرية وفق لائحة الترقية الأكاديمية. المطلوب أربع وحدات للترقية إلى أستاذ مشارك.";
  const w = r.unitWeights;
  $("promoWeights").innerHTML = [
    ["منفرد", fmt(w.soleAuthor)],
    ["مؤلف أول من متعدد", fmt(w.firstAuthorOfMultiple)],
    ["مؤلف مشارك", fmt(w.coAuthor)],
    ["المطلوب لأستاذ مشارك", fmt(r.requiredUnits)]
  ].map((k) => '<div class="kpi"><span>' + k[0] + "</span><b>" + k[1] + "</b></div>").join("");
  $("promoDisclaimer").textContent = r.note || "المجلس العلمي في جامعة جازان هو صاحب القرار النهائي في احتساب وحدات الترقية. الأرقام هنا تقدير تشغيلي للمتابعة.";
  $("simAll").onclick = () => { d.submittedPapers.forEach((p) => accepted.add(p.id)); renderSim(); };
  $("simNone").onclick = () => { accepted.clear(); renderSim(); };
  renderSim();
}

function renderSim() {
  const d = DATA;
  const base = Number(d.promotionBaseline.recordedUnits);
  const scieBase = Number(d.promotionBaseline.scieOnlyUnits);
  const req = Number(d.promotionRules.requiredUnits);
  let add = 0, addScie = 0, n = 0;
  d.submittedPapers.forEach((p) => {
    if (!accepted.has(p.id)) return;
    n++;
    add += Number(p.projectedPromotionUnits || 0);
    if (p.isSCIE) addScie += Number(p.projectedPromotionUnits || 0);
  });
  const total = base + add;
  const scieTotal = scieBase + addScie;
  const scale = Math.max(req, total, scieTotal, base, 0.01);
  const rows = [
    ["الوحدات المنشورة المسجلة", base, "navy"],
    ["منشورات SCIE فقط", scieBase, "teal2"],
    ["السيناريو التفاعلي: المنشور + المقبول افتراضياً", total, ""],
    ["وحدات SCIE في السيناريو", scieTotal, "gold"]
  ];
  $("promoBars").innerHTML = rows.map((r) => {
    const pct = Math.min(100, r[1] / scale * 100);
    const mark = req / scale * 100;
    return '<div class="bar"><span>' + r[0] + '</span><div class="track"><div class="fill ' + r[2] + '" style="width:' + pct + '%"></div><i class="mark" style="inset-inline-start:' + mark + '%" title="عتبة 4.00"></i></div><span class="n">' + fmt(r[1]) + " / " + fmt(req) + "</span></div>";
  }).join("");
  const remain = Math.max(0, req - total);
  $("promoScenario").innerHTML = [
    ["وحدات السيناريو من الخط النشط", "+" + fmt(add), n ? "بعد اختيار " + n + " مخطوطة كمقبولة" : "لم تُحدَّد مخطوطات كمقبولة بعد"],
    ["الإجمالي المتوقع", fmt(total), remain > 0 ? "يتبقى " + fmt(remain) + " للوصول إلى " + fmt(req) : "بلغ السيناريو عتبة " + fmt(req) + " أو تجاوزها"],
    ["وحدات SCIE المتوقعة", fmt(scieTotal), "تشمل وحدات SCIE المنشورة " + fmt(scieBase) + " وما اختير من مخطوطات SCIE"]
  ].map((k) => '<div class="kpi accent"><span>' + k[0] + "</span><b>" + k[1] + "</b><small>" + k[2] + "</small></div>").join("");
  $("simCount").textContent = "المحدد كمقبول: " + n + " من " + d.submittedPapers.length;
  $("simList").innerHTML = d.submittedPapers.map((p) => {
    const on = accepted.has(p.id);
    return '<article class="card' + (on ? " on" : "") + '"><label class="simrow">' +
      '<input type="checkbox" data-id="' + esc(p.id) + '"' + (on ? " checked" : "") + ' aria-label="اعتبار مقبولاً: ' + esc(p.title) + '">' +
      "<span><b>" + esc(p.title) + '</b><small style="display:block"><bdi dir="ltr">' + esc(p.journal) + "</bdi> · " + esc(p.isSCIE ? "SCIE" : "غير SCIE") + " · " + esc(p.quartile) + " · " + esc(p.authorship) + "</small></span>" +
      '<span class="units">' + fmt(p.projectedPromotionUnits) + "</span>" +
    "</label></article>";
  }).join("");
  $("simList").onchange = (e) => {
    const inp = e.target;
    if (!inp.matches("input[type=checkbox]")) return;
    if (inp.checked) accepted.add(inp.dataset.id); else accepted.delete(inp.dataset.id);
    renderSim();
  };
}

function renderPublished(d) {
  $("pubIntro").textContent = d.publishedIntro;
  $("confNote").innerHTML = d.conferenceNoteHtml || "";
  const kinds = [["all", "الكل"], ["SCIE", "SCIE"], ["ESCI", "ESCI"], ["other", "غير مثبت"]];
  $("pubPills").innerHTML = kinds.map((k, i) => pill(k[1], i === 0, 'data-kind="' + k[0] + '"')).join("");
  $("pubPills").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    pubKind = b.dataset.kind;
    [...$("pubPills").querySelectorAll("button")].forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    filterPublished();
  };
  $("pubQ").oninput = filterPublished;
  $("pubList").innerHTML = d.publishedPapers.map((p) => {
    const cls = p.indexClass === "good" ? "good" : p.indexClass === "gap" ? "gap" : "";
    return '<article class="card pubcard' + (p.extra ? " extra" : "") + '" data-kind="' + esc(p.kind) + '">' +
      '<div class="pub">' +
        '<div><h3><span class="pid">' + esc(p.number) + "</span>" + esc(p.title) + '</h3><bdi class="journal" dir="ltr">' + esc(p.journal) + "</bdi></div>" +
        '<div class="meta2"><b>' + esc(p.authorship) + "</b><small style=\"display:block\">" + esc(p.typeYear) + "</small></div>" +
        '<div><span class="tag ' + cls + '">' + esc(p.indexLabel) + '</span><small style="display:block">' + esc(p.affiliation) + "</small></div>" +
        '<div class="pubStatus">' + esc(p.status) + "</div>" +
        '<div><small>النقاط</small><div class="nums">' + esc(p.points) + "</div></div>" +
      "</div>" +
      "<details><summary>الدليل وبيانات النشر</summary><div class=\"detail\">" +
        '<p class="english" lang="en">' + esc(p.englishTitle) + "</p>" +
        "<p>" + (p.noteHtml || "") + "</p>" +
        '<div class="src">' + (p.doiUrl ? '<a href="' + esc(p.doiUrl) + '" target="_blank" rel="noopener noreferrer"><bdi dir="ltr">' + esc(p.doi) + "</bdi></a>" : "") +
        (p.issn ? "<bdi>" + esc(p.issn) + "</bdi>" : "") + "</div>" +
      "</div></details></article>";
  }).join("");
  filterPublished();
}

function filterPublished() {
  const q = $("pubQ").value.trim().toLowerCase();
  const cards = [...document.querySelectorAll("#pubList article")];
  cards.forEach((c) => {
    const kindOk = pubKind === "all" || c.dataset.kind === pubKind;
    const textOk = !q || c.textContent.toLowerCase().includes(q);
    c.hidden = !(kindOk && textOk);
  });
  $("pubEmpty").hidden = cards.some((c) => !c.hidden);
}

function renderAllowance(d) {
  const a = d.allowanceRules;
  $("rules").textContent = a.title;
  $("rulesPanel").innerHTML = a.paragraphs.map((p) => "<p>" + esc(p) + "</p>").join("") +
    "<ol>" + a.categories.map((c) => "<li>" + esc(c) + "</li>").join("") + "</ol>" +
    '<p class="note">' + esc(a.note) + "</p>";
  const calc = () => {
    const authors = Number($("authors").value);
    const rank = Number($("rank").value);
    const db = $("db").value;
    const met = $("met").value;
    let pct = "—";
    let msg = "بيانات الأهلية أو الفئة غير مكتملة.";
    if (db === "ESCI" || met === "no") {
      pct = "0%";
      msg = "لا يحقق هذا المثال شروط البدل.";
    } else if (!Number.isSafeInteger(authors) || authors < 1) {
      msg = "أدخل عددًا صحيحًا موجبًا للمساهمين.";
    } else if (rank > 0 && met === "yes" && ["SCIE", "SSCI"].includes(db)) {
      pct = (rank / authors).toLocaleString("en-US", { maximumFractionDigits: 3 }) + "%";
      msg = "الحصة التقديرية من راتب الدرجة الأولى لرتبتك قبل السقف المجمع.";
    }
    $("pct").textContent = pct;
    $("msg").textContent = msg;
  };
  ["authors", "rank", "met", "db"].forEach((id) => { $(id).oninput = calc; $(id).onchange = calc; });
  calc();
}

function renderArchive(d) {
  $("histList").innerHTML = d.historicalRecords.map((u) =>
    '<div class="unit"><bdi dir="ltr">' + esc(u.id) + '</bdi><p class="english" dir="auto">' + esc(u.title) + "</p><p>" + esc(u.note) + "</p>" +
    (u.journal ? "<small><bdi>" + esc(u.journal) + "</bdi></small>" : "") + "</div>"
  ).join("");
  $("histSource").innerHTML = d.historicalSourceHtml || "";
  $("draftList").innerHTML = (d.drafts || []).map((u) =>
    '<div class="unit"><h3>' + esc(u.title) + "</h3><p>" + esc(u.note) + "</p><small><bdi>" + esc(u.tag) + "</bdi></small></div>"
  ).join("");
  $("refs").innerHTML = d.references.map((r) =>
    '<li id="' + esc(r.id) + '"><a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.label) + "</a></li>"
  ).join("");
  $("footNote").textContent = d.footerNote || "";
}

function setupPrintAndNav() {
  let state;
  window.addEventListener("beforeprint", () => {
    const ds = [...document.querySelectorAll("details")];
    state = ds.map((x) => x.open);
    ds.forEach((x) => { x.open = true; });
    document.querySelectorAll("#pubList article, #msList article").forEach((p) => { p.hidden = false; });
  });
  window.addEventListener("afterprint", () => {
    if (state) document.querySelectorAll("details").forEach((d, i) => { d.open = state[i]; });
    filterPublished();
    renderManuscripts();
  });
  $("print").onclick = () => window.print();

  const links = [...document.querySelectorAll(".topnav a")];
  const ids = links.map((a) => a.getAttribute("href").slice(1));
  const mark = () => {
    let cur = ids[0];
    ids.forEach((id) => {
      const el = $(id);
      if (el && el.getBoundingClientRect().top < 120) cur = id;
    });
    links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
  };
  window.addEventListener("scroll", mark, { passive: true });
  mark();
}

async function boot() {
  try {
    const res = await fetch("data/researchData.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    DATA = await res.json();
    renderHero(DATA);
    renderDashboard(DATA);
    renderManuscriptFilters(DATA);
    renderManuscripts();
    renderPromotion(DATA);
    renderPublished(DATA);
    renderAllowance(DATA);
    renderArchive(DATA);
    setupPrintAndNav();
    document.body.classList.add("ready");
  } catch (err) {
    $("loadError").hidden = false;
    console.error(err);
  }
}
boot();

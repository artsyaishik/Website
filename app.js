const symbols = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
const currencies = ["INR", "USD", "EUR", "GBP"];
let chartInstance = null;

function loadChartLibrary(callback) {
  const script = document.createElement("script");
  script.src = ["https:/", "cdn.jsdelivr.net", "npm", "chart.js@4.4.1", "dist", "chart.umd.min.js"].join("/");
  script.onload = callback;
  document.head.appendChild(script);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createCurrencySelect(id) {
  const sel = document.createElement("select");
  sel.id = id;
  sel.onchange = calculate;
  currencies.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = `${c} (${symbols[c]})`;
    if (c === "INR") opt.selected = true;
    sel.appendChild(opt);
  });
  return sel;
}

function createNumberInput(id, defaultVal, step = "any") {
  const inp = document.createElement("input");
  inp.type = "number";
  inp.id = id;
  inp.value = defaultVal;
  inp.min = "0";
  inp.step = step;
  inp.oninput = calculate;
  return inp;
}

function createUnitBox(text) {
  const inp = document.createElement("input");
  inp.type = "text";
  inp.value = text;
  inp.disabled = true;
  inp.className = "unit-box";
  return inp;
}

function createRatingBox() {
  const storageKey = "siteRatingData";
  const saved = JSON.parse(localStorage.getItem(storageKey)) || { sum: 0, count: 0 };

  const box = el("div", "rating-box");
  box.appendChild(el("h3", "", "Rate this toolkit"));

  const stars = el("div", "star-row");
  const meta = el("p", "rating-meta", "");

  function render(preview = 0) {
    const avg = saved.count ? saved.sum / saved.count : 0;
    const active = preview || Math.round(avg);
    Array.from(stars.children).forEach((btn, idx) => {
      btn.classList.toggle("filled", idx < active);
    });
    meta.textContent = saved.count
      ? `${avg.toFixed(1)} / 5 stars (${saved.count} ${saved.count === 1 ? "rating" : "ratings"})`
      : "No ratings yet — click a star to rate";
  }

  for (let score = 1; score <= 5; score++) {
    const btn = el("button", "star-btn", "★");
    btn.type = "button";
    btn.setAttribute("aria-label", `Rate ${score} out of 5 stars`);
    btn.onmouseenter = () => render(score);
    btn.onmouseleave = () => render(0);
    btn.onclick = () => {
      saved.sum += score;
      saved.count += 1;
      localStorage.setItem(storageKey, JSON.stringify(saved));
      render(0);
    };
    stars.appendChild(btn);
  }

  box.append(stars, meta);
  render(0);
  return box;
}

function createFeedbackBox() {
  const formUrl = "https://docs.google.com/forms/d/e/1FAIpQLSflDJPt_l1AdIhJmeHte-l4U9c4qE79StxSzeQvuXdg92I4Rg/formResponse";
  const entryName = "entry.735710158";

  const box = el("div", "card");
  box.style.marginTop = "1.25rem";
  box.appendChild(el("h3", "card-title", "Send Private Feedback"));

  const note = el(
    "p",
    "sub-label",
    "Responses go straight to my private Google account and are never shown publicly."
  );
  note.style.marginBottom = "0.9rem";
  box.appendChild(note);

  const form = document.createElement("form");
  Object.assign(form.style, {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  });

  const textarea = document.createElement("textarea");
  textarea.name = entryName;
  textarea.rows = 4;
  textarea.required = true;
  textarea.placeholder = "Share thoughts, feature requests, or bug reports...";
  Object.assign(textarea.style, {
    width: "100%",
    padding: "0.75rem 0.85rem",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    background: "var(--surface)",
    color: "var(--text)",
    fontFamily: "inherit",
    fontSize: "0.95rem",
    lineHeight: "1.5",
    resize: "vertical",
    outline: "none",
    boxSizing: "border-box",
  });

  const actions = document.createElement("div");
  Object.assign(actions.style, {
    display: "flex",
    alignItems: "center",
    gap: "0.85rem",
    flexWrap: "wrap",
  });

  const submitBtn = document.createElement("button");
  submitBtn.type = "submit";
  submitBtn.className = "primary-btn";
  submitBtn.textContent = "Send Feedback";

  const status = el("p", "sub-label", "");
  status.setAttribute("role", "status");
  status.style.margin = "0";
  status.style.color = "var(--teal-dark)";
  status.style.fontWeight = "500";

  actions.append(submitBtn, status);
  form.append(textarea, actions);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const message = textarea.value.trim();
    if (!message) {
      textarea.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    status.textContent = "";

    try {
      await fetch(formUrl, {
        method: "POST",
        mode: "no-cors",
        body: new FormData(form),
      });
      form.reset();
      status.style.color = "var(--teal-dark)";
      status.textContent = "Thanks — feedback sent!";
    } catch (_err) {
      status.style.color = "#b42318";
      status.textContent = "Could not send feedback right now. Please try again.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Feedback";
    }
  });

  box.appendChild(form);
  return box;
}


async function fetchLiveRates() {
  const statusEl = document.getElementById("rateStatus");
  const syncBtn = document.getElementById("syncBtn");
  if (statusEl) statusEl.textContent = "Syncing live rates...";
  if (syncBtn) syncBtn.textContent = "Syncing...";

  try {
    const url = ["https:/", "api.frankfurter.app", "latest?from=INR&to=USD,EUR,GBP"].join("/");
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Network error");
    const data = await res.json();

    if (data && data.rates) {
      document.getElementById("rateUSD").value = (1 / data.rates.USD).toFixed(2);
      document.getElementById("rateEUR").value = (1 / data.rates.EUR).toFixed(2);
      document.getElementById("rateGBP").value = (1 / data.rates.GBP).toFixed(2);
      if (statusEl) statusEl.textContent = `Live rates synced (${data.date})`;
      calculate();
    }
  } catch (e) {
    if (statusEl) statusEl.textContent = "Offline fallback rates active";
  } finally {
    if (syncBtn) syncBtn.textContent = "Sync Rates";
  }
}
//Part 2
const pigmentRoles = [
  { key: "ground", label: "40% Ground" },
  { key: "figure", label: "25% Figure" },
  { key: "support", label: "15% Support" },
  { key: "tint", label: "12% Tint" },
  { key: "spark", label: "8% Spark" },
];

const pigmentState = {
  mood: "any",
  format: "hex",
  slots: [
    { h: 172, s: 34, l: 92, locked: false },
    { h: 179, s: 48, l: 26, locked: false },
    { h: 168, s: 36, l: 74, locked: false },
    { h: 24, s: 38, l: 84, locked: false },
    { h: 36, s: 88, l: 55, locked: false },
  ],
};

function hslToRgb(h, s, l) {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n) => ln - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

function formatPigment(slot, fmt) {
  const [r, g, b] = hslToRgb(slot.h, slot.s, slot.l);
  if (fmt === "rgb") return `rgb(${r}, ${g}, ${b})`;
  if (fmt === "hsl") return `hsl(${slot.h}, ${slot.s}%, ${slot.l}%)`;
  const hex = [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  return `#${hex.toUpperCase()}`;
}

function contrastRatio(slotA, slotB) {
  const lum = (slot) => {
    const [r, g, b] = hslToRgb(slot.h, slot.s, slot.l).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(slotA), lum(slotB)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

function rollPigment(roleIdx, mood) {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const h = rand(0, 359);
  if (mood === "pastel") {
    if (roleIdx === 0) return { h, s: rand(28, 48), l: rand(88, 95) };
    if (roleIdx === 1) return { h, s: rand(38, 62), l: rand(26, 38) };
    if (roleIdx === 2) return { h, s: rand(30, 50), l: rand(68, 80) };
    if (roleIdx === 3) return { h, s: rand(26, 46), l: rand(80, 90) };
    return { h, s: rand(44, 68), l: rand(60, 74) };
  }
  if (mood === "earth") {
    const earthHues = "18,28,38,86,152,204".split(",").map(Number);
    const eh = earthHues.at(rand(0, earthHues.length - 1));
    if (roleIdx === 0) return { h: eh, s: rand(20, 34), l: rand(86, 93) };
    if (roleIdx === 1) return { h: eh, s: rand(28, 52), l: rand(18, 30) };
    if (roleIdx === 2) return { h: eh, s: rand(24, 42), l: rand(56, 70) };
    if (roleIdx === 3) return { h: eh, s: rand(22, 38), l: rand(74, 84) };
    return { h: eh, s: rand(36, 58), l: rand(42, 56) };
  }
  if (mood === "ink") {
    if (roleIdx === 0) return { h, s: rand(10, 22), l: rand(90, 96) };
    if (roleIdx === 1) return { h, s: rand(45, 82), l: rand(12, 22) };
    if (roleIdx === 2) return { h, s: rand(28, 52), l: rand(44, 60) };
    if (roleIdx === 3) return { h, s: rand(18, 36), l: rand(76, 86) };
    return { h, s: rand(55, 88), l: rand(46, 58) };
  }
  if (roleIdx === 0) return { h, s: rand(18, 42), l: rand(85, 94) };
  if (roleIdx === 1) return { h, s: rand(40, 82), l: rand(16, 32) };
  if (roleIdx === 2) return { h, s: rand(32, 64), l: rand(58, 74) };
  if (roleIdx === 3) return { h, s: rand(24, 52), l: rand(76, 86) };
  return { h, s: rand(50, 86), l: rand(46, 62) };
}

function rollRecipe() {
  pigmentState.slots.forEach((slot, idx) => {
    if (!slot.locked) {
      const next = rollPigment(idx, pigmentState.mood);
      slot.h = next.h;
      slot.s = next.s;
      slot.l = next.l;
    }
  });
  renderRecipe();
}

function renderRecipe() {
  const grid = document.getElementById("ratioGrid");
  const specimen = document.getElementById("specimenCard");
  if (!grid || !specimen) return;
  grid.innerHTML = "";

  pigmentState.slots.forEach((slot, idx) => {
    const card = el("div", slot.locked ? "pigment-card locked" : "pigment-card");
    const top = el("div", "pigment-top");
    const lockBtn = el("button", "sync-btn", slot.locked ? "Pinned" : "Pin");
    lockBtn.type = "button";
    lockBtn.onclick = () => {
      slot.locked = !slot.locked;
      renderRecipe();
    };
    top.append(el("span", "", pigmentRoles.at(idx).label), lockBtn);

    const disc = el("div", "pigment-disc");
    disc.style.background = formatPigment(slot, "hex");
    disc.title = "Click to pin or unpin";
    disc.onclick = lockBtn.onclick;

    const codeText = formatPigment(slot, pigmentState.format);
    const copyBtn = el("button", "code-btn", codeText);
    copyBtn.type = "button";
    copyBtn.onclick = async () => {
      if (navigator.clipboard) await navigator.clipboard.writeText(codeText);
      copyBtn.textContent = `Copied ${codeText}`;
      setTimeout(() => { copyBtn.textContent = codeText; }, 900);
    };

    card.append(top, disc, copyBtn);
    grid.appendChild(card);
  });

  const groundSlot = pigmentState.slots.at(0);
  const figureSlot = pigmentState.slots.at(1);
  const tintSlot = pigmentState.slots.at(3);
  const sparkSlot = pigmentState.slots.at(4);
  const ratio = contrastRatio(groundSlot, figureSlot).toFixed(1);

  specimen.style.background = formatPigment(groundSlot, "hex");
  specimen.style.color = formatPigment(figureSlot, "hex");
  specimen.style.borderColor = formatPigment(tintSlot, "hex");
  specimen.innerHTML = "";
  const copy = el("div");
  copy.append(
    el("h3", "", "Live Sketch Preview"),
    el("p", "", `Ground / Figure contrast: ${ratio}:1 (${Number(ratio) >= 4.5 ? "AA pass" : "Low contrast"})`)
  );
  const badge = el("span", "specimen-badge", "8% Accent");
  badge.style.background = formatPigment(sparkSlot, "hex");
  badge.style.color = contrastRatio(sparkSlot, { h: 0, s: 0, l: 100 }) >= 3 ? "#FFFFFF" : "#132A2A";
  specimen.append(copy, badge);
}

function buildPaletteView() {
  const view = el("section", "view");
  view.id = "palette";

  const head = el("div", "mixer-head");
  const titleWrap = el("div");
  titleWrap.append(
    el("h1", "", "Pigment Ratio Mixer"),
    el("p", "sub-label", "Deals a 5-part 40 / 25 / 15 / 12 / 8 recipe instead of bare swatch strips. Pin any chip and roll again.")
  );

  const controls = el("div", "mixer-controls");
  const moodSel = el("select", "mixer-select");
  [
    { val: "any", label: "Any mood" },
    { val: "pastel", label: "Pastel" },
    { val: "earth", label: "Earth" },
    { val: "ink", label: "Ink" },
  ].forEach((m) => {
    const opt = el("option", "", m.label);
    opt.value = m.val;
    moodSel.appendChild(opt);
  });
  moodSel.onchange = () => {
    pigmentState.mood = moodSel.value;
    rollRecipe();
  };

  const fmtSel = el("select", "mixer-select");
  ["hex", "rgb", "hsl"].forEach((fmt) => {
    const opt = el("option", "", fmt.toUpperCase());
    opt.value = fmt;
    fmtSel.appendChild(opt);
  });
  fmtSel.onchange = () => {
    pigmentState.format = fmtSel.value;
    renderRecipe();
  };

  const rollBtn = el("button", "primary-btn", "Shuffle Colours");
  rollBtn.type = "button";
  rollBtn.onclick = rollRecipe;

  controls.append(moodSel, fmtSel, rollBtn);
  head.append(titleWrap, controls);

  const grid = el("div", "ratio-grid");
  grid.id = "ratioGrid";
  const specimen = el("div", "specimen-card");
  specimen.id = "specimenCard";

  view.append(head, grid, specimen);
  return view;
}
//Part 3
function buildApp() {
  const root = document.getElementById("app");
  const shell = el("div", "app-shell");

  const nav = el("header", "navbar");
  const navLeft = el("div", "nav-left");

  const brandBtn = el("button", "brand-btn", "StudioKit");
  brandBtn.type = "button";
  brandBtn.onclick = () => switchView("home");

  const navLinks = el("nav", "nav-links");
  [
    { id: "calculator", label: "Calculator" },
    { id: "palette", label: "Color Mixer" },
  ].forEach((item) => {
    const btn = el("button", "nav-btn", item.label);
    btn.type = "button";
    btn.id = "nav-" + item.id;
    btn.onclick = () => switchView(item.id);
    navLinks.appendChild(btn);
  });

  navLeft.append(brandBtn, navLinks);
  nav.appendChild(navLeft);
  shell.appendChild(nav);

  const main = el("main", "main-container");

  const homeView = el("section", "view active");
  homeView.id = "home";

  const hero = el("div", "home-hero");
  hero.append(
    el("span", "pill-tag", "Fair Pay Everyday"),
    el("h1", "", "Everyday Tools for Independent Creators"),
    el("p", "", "Calculate transparent client quotes in seconds. Factor in your materials, hourly time, and profit margin in INR or any major currency.")
  );

  const actions = el("div", "home-actions");
  const startBtn = el("button", "primary-btn", "Open Calculator");
  startBtn.onclick = () => switchView("calculator");
  const paletteBtn = el("button", "secondary-btn", "Color Mixer");
  paletteBtn.onclick = () => switchView("palette");
  actions.append(startBtn, paletteBtn);
  hero.appendChild(actions);

  const features = el("div", "feature-grid");
  [
    {
      tag: "1 • Quote Calculator",
      title: "Quote Calculator",
      desc: "Calculate transparent client quotes in seconds. Factor in your materials, hourly time, and profit margin in INR or any major currency."
    },
    {
      tag: "2 • Color Mixer",
      title: "Generate Custom Colour Recipes",
      desc: "Generate 5-part pigment ratios for your studio work. Pin any chip and roll again to explore new palettes."
    },
    {
      tag: "3 • More Coming Soon...",
      title: "More Tools on the Way...",
      desc: "We're actively developing more tools for independent creators. Stay tuned for updates and new features!"
    }
  ].forEach((f) => {
    const card = el("div", "feature-card");
    card.append(el("span", "step-badge", f.tag), el("h3", "", f.title), el("p", "", f.desc));
    features.appendChild(card);
  });

  homeView.append(hero, features, createFeedbackBox());
  main.appendChild(homeView);

  const calcView = el("section", "view");
  calcView.id = "calculator";

  const grid = el("div", "calc-grid");
  const leftCol = el("div");

  const inputCard = el("div", "card");
  inputCard.appendChild(el("h2", "card-title", "Project Details"));

  const fieldX = el("div", "field");
  const lblX = el("label");
  lblX.append(document.createTextNode("Amount Invested "), el("span", "sub-label", "(Materials, software)"));
  const groupX = el("div", "input-group");
  groupX.append(createNumberInput("investedAmount", 1500), createCurrencySelect("investedCurrency"));
  fieldX.append(lblX, groupX);

  const fieldY = el("div", "field");
  const lblY = el("label");
  lblY.append(document.createTextNode("Time Invested "), el("span", "sub-label", "(Hours & hourly rate)"));
  const groupHours = el("div", "input-group");
  groupHours.style.marginBottom = "0.5rem";
  groupHours.append(createNumberInput("hoursWorked", 10, "0.5"), createUnitBox("Hours"));
  const groupRate = el("div", "input-group");
  groupRate.append(createNumberInput("hourlyRate", 500), createCurrencySelect("hourlyCurrency"));
  fieldY.append(lblY, groupHours, groupRate);

  const fieldZ = el("div", "field");
  const lblZ = el("label");
  lblZ.append(document.createTextNode("Profit Margin "), el("span", "sub-label", "(% of materials + time)"));
  const groupZ = el("div", "input-group");
  groupZ.append(createNumberInput("profitPercent", 20, "1"), createUnitBox("%"));
  fieldZ.append(lblZ, groupZ);

  inputCard.append(fieldX, fieldY, fieldZ);
  const ratesCard = el("div", "card");
  const rHead = el("div", "rates-header");
  rHead.appendChild(el("h2", "card-title", "Exchange Rates (to ₹1 INR)"));
  rHead.firstChild.style.marginBottom = "0";
  const syncBtn = el("button", "sync-btn", "Sync Rates");
  syncBtn.id = "syncBtn";
  syncBtn.onclick = fetchLiveRates;
  rHead.appendChild(syncBtn);

  const status = el("p", "sub-label", "Loading rates...");
  status.id = "rateStatus";

  const rGrid = el("div", "rates-grid");
  [
    { id: "rateUSD", label: "1 USD (₹)", val: 84.5 },
    { id: "rateEUR", label: "1 EUR (₹)", val: 89.0 },
    { id: "rateGBP", label: "1 GBP (₹)", val: 107.0 },
  ].forEach((r) => {
    const item = el("div", "rate-item");
    item.append(el("label", "", r.label), createNumberInput(r.id, r.val, "0.01"));
    rGrid.appendChild(item);
  });

  const rateNote = el(
    "p",
    "rate-disclaimer",
    "Note: Exchange rates are for reference only and may not reflect real-time bank or payment gateway rates. Please confirm with reliable financial sources before sending final quotes."
  );

  ratesCard.append(rHead, status, rGrid, rateNote);
  leftCol.append(inputCard, ratesCard);

  const rightCol = el("div");

  const quoteCard = el("div", "card quote-card");
  const qHead = el("div", "quote-header");
  qHead.appendChild(el("span", "quote-label", "Total Charge"));
  const outSel = createCurrencySelect("outputCurrency");
  outSel.style.width = "auto";
  outSel.style.padding = "0.35rem 0.6rem";
  qHead.appendChild(outSel);

  const totalDisplay = el("div", "quote-total", "₹0.00");
  totalDisplay.id = "finalTotal";

  const breakdown = el("div", "breakdown");
  [
    { label: "Amount Invested", id: "breakdownX" },
    { label: "Time Invested", id: "breakdownY" },
    { label: "Profit Margin (%)", id: "breakdownZ" },
  ].forEach((b) => {
    const row = el("div", "breakdown-row");
    const val = el("strong", "", "₹0.00");
    val.id = b.id;
    row.append(el("span", "", b.label), val);
    breakdown.appendChild(row);
  });

      const copyQuoteBtn = el("button", "copy-quote-btn", "Copy Quote");
  copyQuoteBtn.type = "button";
  Object.assign(copyQuoteBtn.style, {
    width: "100%",
    marginTop: "0.9rem",
    padding: "0.65rem 1rem",
    border: "1px solid #9fd3cc",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#236463",
    fontSize: "0.88rem",
    fontWeight: "600",
    cursor: "pointer",
  });
  copyQuoteBtn.onclick = () => copyQuoteSummary(copyQuoteBtn);

  quoteCard.append(qHead, totalDisplay, breakdown, copyQuoteBtn);



  const chartCard = el("div", "card");
  chartCard.appendChild(el("h2", "card-title", "Cost Breakdown"));
  const chartBox = el("div", "chart-box");
  const canvas = document.createElement("canvas");
  canvas.id = "costChart";
  chartBox.appendChild(canvas);
  chartCard.appendChild(chartBox);

  rightCol.append(quoteCard, chartCard);
  grid.append(leftCol, rightCol);
  calcView.appendChild(grid);
  main.appendChild(calcView);
  main.appendChild(buildPaletteView());

  shell.appendChild(main);

  const footer = el(
    "footer",
    "app-footer",
    "StudioKit • Exchange rates are estimates and may not be accurate — please confirm with reliable financial sources."
  );
  shell.appendChild(footer);

  root.appendChild(shell);
}

function switchView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  const target = document.getElementById(viewId);
  if (target) target.classList.add("active");
  const activeNav = document.getElementById("nav-" + viewId);
  if (activeNav) activeNav.classList.add("active");

  if (viewId === "palette") {
    renderRecipe();
  }

  if (viewId === "calculator") {
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
    calculate();
  }
}

function copyQuoteSummary(btn) {
  const outCurr = document.getElementById("outputCurrency").value;
  const hours = parseFloat(document.getElementById("hoursWorked").value) || 0;
  const zPercent = parseFloat(document.getElementById("profitPercent").value) || 0;
  const invested = document.getElementById("breakdownX").textContent.trim();
  const timeCost = document.getElementById("breakdownY").textContent.trim();
  const profit = document.getElementById("breakdownZ").textContent.trim();
  const total = document.getElementById("finalTotal").textContent.trim();

  const newline = String.fromCharCode(10);
  const text = [
    "StudioKit Quote (" + outCurr + ")",
    "Amount Invested: " + invested,
    "Time Invested (" + hours + " hrs): " + timeCost,
    "Profit Margin (" + zPercent + "%): " + profit,
    "Total Charge: " + total,
  ].join(newline);

  const temp = document.createElement("textarea");
  temp.value = text;
  temp.setAttribute("readonly", "");
  Object.assign(temp.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "1px",
    height: "1px",
    opacity: "0",
  });
  document.body.appendChild(temp);
  temp.focus();
  temp.select();
  temp.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch (e) {
    copied = false;
  }
  temp.remove();

  if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
    copied = true;
  }

  let preview = document.getElementById("quotePreviewBox");
  if (!copied) {
    if (!preview) {
      preview = document.createElement("textarea");
      preview.id = "quotePreviewBox";
      preview.readOnly = true;
      preview.rows = 5;
      Object.assign(preview.style, {
        width: "100%",
        marginTop: "0.6rem",
        padding: "0.6rem",
        border: "1px solid #9fd3cc",
        borderRadius: "8px",
        fontSize: "0.82rem",
      });
      btn.parentNode.appendChild(preview);
    }
    preview.value = text;
    preview.focus();
    preview.select();
    btn.textContent = "Press Ctrl+C to copy";
    return;
  }

  if (preview) preview.remove();
  btn.textContent = "Copied!";
  setTimeout(() => {
    btn.textContent = "Copy Quote";
  }, 1500);
}


function getRatesInINR() {
  return {
    INR: 1,
    USD: parseFloat(document.getElementById("rateUSD").value) || 84.5,
    EUR: parseFloat(document.getElementById("rateEUR").value) || 89.0,
    GBP: parseFloat(document.getElementById("rateGBP").value) || 107.0,
  };
}

function formatMoney(amount, currency) {
  return symbols[currency] + amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function calculate() {
  const rates = getRatesInINR();
  const xRaw = parseFloat(document.getElementById("investedAmount").value) || 0;
  const xCurr = document.getElementById("investedCurrency").value;
  const hours = parseFloat(document.getElementById("hoursWorked").value) || 0;
  const rateRaw = parseFloat(document.getElementById("hourlyRate").value) || 0;
  const yCurr = document.getElementById("hourlyCurrency").value;
  const zPercent = parseFloat(document.getElementById("profitPercent").value) || 0;
  const outCurr = document.getElementById("outputCurrency").value;

  const xInINR = xRaw * rates[xCurr];
  const yInINR = hours * rateRaw * rates[yCurr];
  const subtotalINR = xInINR + yInINR;
  const zInINR = subtotalINR * (zPercent / 100);
  const totalINR = subtotalINR + zInINR;

  const outRate = rates[outCurr];
  const xOut = xInINR / outRate;
  const yOut = yInINR / outRate;
  const zOut = zInINR / outRate;
  const totalOut = totalINR / outRate;

  document.getElementById("finalTotal").textContent = formatMoney(totalOut, outCurr);
  document.getElementById("breakdownX").textContent = formatMoney(xOut, outCurr);
  document.getElementById("breakdownY").textContent = formatMoney(yOut, outCurr);
  document.getElementById("breakdownZ").textContent = formatMoney(zOut, outCurr);

  updateChart(xOut, yOut, zOut);
}

function updateChart(x, y, z) {
  if (typeof Chart === "undefined") return;
  const canvas = document.getElementById("costChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dataValues = [x, y, z];

  if (chartInstance) {
    chartInstance.data.datasets.at(0).data = dataValues;
    chartInstance.update();
  } else {
    const sliceColors = ["#60a5fa", "#2dd4bf", "#fbbf24"];
    const sliceLabels = ["Amount Invested", "Time Invested", "Profit Margin"];
    const datasetObj = {
      data: dataValues,
      backgroundColor: sliceColors,
      borderWidth: 2,
      borderColor: "#ffffff",
    };

    chartInstance = new Chart(ctx, {
      type: "pie",
      data: {
        labels: sliceLabels,
        datasets: [datasetObj],
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: { boxWidth: 12, padding: 12, font: { size: 12 } },
          },
        },
      },
    });
  }
}

buildApp();
calculate();
fetchLiveRates();
loadChartLibrary(() => calculate());

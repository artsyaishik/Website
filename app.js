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

function buildApp() {
  const root = document.getElementById("app");
  const shell = el("div", "app-shell");

  // Clean Navbar: Only "StudioKit" as the Home button
  const nav = el("header", "navbar");
  const brandBtn = el("button", "brand-btn", "StudioKit");
  brandBtn.onclick = () => switchView("home");
  nav.appendChild(brandBtn);
  shell.appendChild(nav);

  // Main Container
  const main = el("main", "main-container");

  // 1. Homepage View
  const homeView = el("section", "view active");
  homeView.id = "home";

  const hero = el("div", "home-hero");
  hero.append(
    el("span", "pill-tag", "Fair Pay Everyday"),
    el("h1", "", "Price Your Artwork with Clarity"),
    el("p", "", "Calculate transparent client quotes in seconds. Factor in your materials, hourly time, and profit margin in INR or any major currency.")
  );
  const startBtn = el("button", "primary-btn", "Open Calculator");
  startBtn.onclick = () => switchView("calculator");
  hero.appendChild(startBtn);

  const features = el("div", "feature-grid");
  [
    {
      tag: "1 • Amount Invested",
      title: "Materials & Supplies",
      desc: "Cover upfront costs like paints, canvases, software subscriptions, or printing in any currency."
    },
    {
      tag: "2 • Time Invested",
      title: "Custom Hourly Rate",
      desc: "Multiply your total working hours by your base hourly rate for accurate time compensation."
    },
    {
      tag: "3 • Profit Margin",
      title: "Skill & Growth %",
      desc: "Add a custom percentage margin on top of your materials and time to grow your studio."
    }
  ].forEach((f) => {
    const card = el("div", "feature-card");
    card.append(el("span", "step-badge", f.tag), el("h3", "", f.title), el("p", "", f.desc));
    features.appendChild(card);
  });

  homeView.append(hero, features, createRatingBox());
  main.appendChild(homeView);
  // 2. Calculator View
  const calcView = el("section", "view");
  calcView.id = "calculator";

  const grid = el("div", "calc-grid");
  const leftCol = el("div");

  // Inputs Card
  const inputCard = el("div", "card");
  inputCard.appendChild(el("h2", "card-title", "Project Details"));

  // 1. Amount Invested
  const fieldX = el("div", "field");
  const lblX = el("label");
  lblX.append(document.createTextNode("Amount Invested "), el("span", "sub-label", "(Materials, software)"));
  const groupX = el("div", "input-group");
  groupX.append(createNumberInput("investedAmount", 1500), createCurrencySelect("investedCurrency"));
  fieldX.append(lblX, groupX);

  // 2. Time Invested (Hourly Rate)
  const fieldY = el("div", "field");
  const lblY = el("label");
  lblY.append(document.createTextNode("Time Invested "), el("span", "sub-label", "(Hours & hourly rate)"));
  const groupHours = el("div", "input-group");
  groupHours.style.marginBottom = "0.5rem";
  groupHours.append(createNumberInput("hoursWorked", 10, "0.5"), createUnitBox("Hours"));
  const groupRate = el("div", "input-group");
  groupRate.append(createNumberInput("hourlyRate", 500), createCurrencySelect("hourlyCurrency"));
  fieldY.append(lblY, groupHours, groupRate);

  // 3. Profit Margin %
  const fieldZ = el("div", "field");
  const lblZ = el("label");
  lblZ.append(document.createTextNode("Profit Margin "), el("span", "sub-label", "(% of materials + time)"));
  const groupZ = el("div", "input-group");
  groupZ.append(createNumberInput("profitPercent", 20, "1"), createUnitBox("%"));
  fieldZ.append(lblZ, groupZ);

  inputCard.append(fieldX, fieldY, fieldZ);

  // Exchange Rates Card + Disclaimer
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

  // Right Column: Quote + Pie Chart Below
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

  quoteCard.append(qHead, totalDisplay, breakdown);

  // Pie Chart Card Below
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

  shell.appendChild(main);

  // Global Footer Disclaimer
  const footer = el(
    "footer",
    "app-footer",
    "Artsy Toolkit • Exchange rates are estimates and may not be accurate — please confirm with reliable financial sources."
  );
  shell.appendChild(footer);

  root.appendChild(shell);
}

function switchView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  const target = document.getElementById(viewId);
  if (target) target.classList.add("active");

  if (viewId === "calculator") {
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
    calculate();
  }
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
    chartInstance = new Chart(ctx, {
      type: "pie",
      data: {
        labels: ["Amount Invested", "Time Invested", "Profit Margin"],
        datasets: [{ data: dataValues, backgroundColor: ["#60a5fa", "#2dd4bf", "#fbbf24"], borderWidth: 2, borderColor: "#ffffff" }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom", labels: { boxWidth: 12, padding: 12, font: { size: 12 } } } }
      }
    });
  }
}

buildApp();
calculate();
fetchLiveRates();
loadChartLibrary(() => calculate());

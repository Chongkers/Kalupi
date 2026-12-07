// Approved shipping design reference. A and C are archived comparison layouts.
import { animate } from "./vendor/motion-mini.js";

const paths = {
  wallet: '<path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-3M3 8h18v7h-5a3.5 3.5 0 0 1 0-7m1 3.5h1"/>',
  dashboard: '<rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/>',
  receipt: '<path d="M5 3l2 2 2-2 3 2 3-2 2 2 2-2v18l-2-2-2 2-3-2-3 2-2-2-2 2zM8 9h8m-8 4h8"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h4m3 0h3"/>',
  trackers: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  palette: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="var(--surface)"/><circle cx="15" cy="17" r="2" fill="var(--surface)"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  up: '<path d="m6 14 6-6 6 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  grip: '<path d="M9 6h.01m6 0h.01M9 12h.01m6 0h.01M9 18h.01m6 0h.01" stroke-width="3"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1"/><path d="m4 17 5-5 3 3 3-4 5 6"/>',
  groceries: '<path d="M3 4h2l3 11h11l2-7H6"/><circle cx="9" cy="19" r="1"/><circle cx="18" cy="19" r="1"/>',
  coffee: '<path d="M4 7h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Zm12 1h2a2 2 0 0 1 0 4h-2M3 21h16"/>',
  commute: '<rect x="6" y="3" width="12" height="15" rx="3"/><path d="M6 10h12m-8 8-3 3m7-3 3 3M9 14h.01m6 0h.01"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h1m10 0h1"/>',
  kalupi: '<path d="m5 9 8-6 3 4m-7 2 9-4 2 4"/><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M21 13h-4a2 2 0 0 0 0 4h4"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const screens = {
  dashboard: ["Dashboard", "dashboard"], accounts: ["Accounts", "wallet"],
  transactions: ["Transactions", "receipt"], bills: ["Bills", "calendar"],
  trackers: ["Trackers", "trackers"], appearance: ["Appearance", "palette"],
};
const layouts = {
  A: ["Overview", ["budget", "bills", "activity", "trackers", "accounts"]],
  B: ["Overview refined", ["bills", "activity", "trackers", "accounts"]],
  C: ["Wallet first", ["accounts", "budget", "trackers", "activity", "bills"]],
};
const titles = { budget:"Safe to spend", bills:"Upcoming bills", activity:"Recent transactions", trackers:"Trackers", accounts:"Accounts" };
const themes = {
  lavender:["Kalupi lavender","#5a4fb8","#f8f7fe"],
  mono:["Monochrome","#202020","#f3f3f3"],
  fern:["Fern & cream","#23392d","#f3f1e6"], ink:["Ink & mist","#24395f","#edf0f7"],
  plum:["Plum & lilac","#542c50","#f5ecf2"], clay:["Clay & oat","#603824","#f7efe3"],
};
const modes = { light:"Light", dark:"Dark", system:"System" };
const systemMode = matchMedia("(prefers-color-scheme: dark)");
const savedTheme = localStorage.getItem("kalupi-prototype-palette");
const savedMode = localStorage.getItem("kalupi-prototype-mode");
const accounts = [
  ["GCash","gcash","E-wallet",4260], ["Maya","maya","E-wallet",7800],
  ["BPI","bpi","Savings",18550], ["BDO","bdo","Savings",12500],
  ["UnionBank","unionbank","Savings",6380], ["RCBC","rcbc","Savings",0],
  ["MariBank","maribank","Savings",0], ["Cash","cash","Cash",1200],
];
const bills = [["Internet","Dec 2",1499],["Electricity","Dec 5",2180],["Phone plan","Dec 9",599]];
const trackers = [
  { name:"La Union weekend", type:"Settle-up", summary:"₱1,240.00 owed to you", photo:null },
  { name:"Emergency fund", type:"Savings goal", summary:"₱12,500.00 of ₱30,000.00", photo:null },
];
const transactions = [
  { name:"Weekend groceries", account:"GCash", amount:842.50, day:27 },
  { name:"Coffee with Bea", account:"Cash", amount:190, day:26 },
  { name:"Train fare", account:"Maya", amount:64, day:26 },
  { name:"Payday", account:"BPI", amount:-20500, day:25 },
  { name:"Supermarket", account:"BPI", amount:1704, day:21 },
  { name:"Dinner with family", account:"BDO", amount:1105, day:18 },
  { name:"Design project", account:"UnionBank", amount:-4500, day:17 },
  { name:"Pharmacy", account:"Maya", amount:735, day:13 },
  { name:"Lunch", account:"Cash", amount:269.50, day:10 },
  { name:"Household supplies", account:"GCash", amount:1420, day:7 },
  { name:"Market produce", account:"Cash", amount:500, day:4 },
  { name:"Freelance payment", account:"UnionBank", amount:-3500, day:3 },
];
const presets = { Groceries:"groceries", Coffee:"coffee", Commute:"commute" };
const presetChoices = { groceries:"Cart", coffee:"Coffee cup", commute:"Train", wallet:"Wallet", receipt:"Receipt", calendar:"Calendar", cash:"Cash", trackers:"Target" };
const presetStorageKey = "kalupi-prototype-preset-icons";
let storedIcons;
try { storedIcons = JSON.parse(localStorage.getItem(presetStorageKey)); } catch { storedIcons = null; }
for (const name of Object.keys(presets)) {
  if (Object.hasOwn(presetChoices, storedIcons?.[name])) presets[name] = storedIcons[name];
}
const arrival = [.16, 1, .3, 1];
const departure = [.4, 0, 1, 1];
const dialogAnimations = new WeakMap();
const today = 27;
const money = new Intl.NumberFormat("en-PH", { style:"currency", currency:"PHP" });
const pesos = (value) => money.format(value);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
const initialVariant = new URLSearchParams(location.search).get("variant");
const finalVariant = "B";
let variant = Object.hasOwn(layouts, initialVariant) ? initialVariant : finalVariant;
const compareLayouts = variant !== finalVariant || new URLSearchParams(location.search).has("compare");
let order = [...layouts[variant][1]];
let hidden = new Set();
let theme = Object.hasOwn(themes, savedTheme) ? savedTheme : "lavender";
let mode = Object.hasOwn(modes, savedMode) ? savedMode : "system";
let editing = false;
let layoutDrag;
let added = 0;
let accountFilter = "";
let entryTask = "entry";
let entryIndex;
const paidBills = new Set();
const remainingBills = () => bills.reduce((sum, bill, index) => sum + (paidBills.has(index) ? 0 : bill[2]), 0);
trackers[0].remaining = 1240;
trackers[1].saved = 12500;
trackers[1].goal = 30000;
const main = document.querySelector("main");
const nav = document.querySelector("nav");
const switcher = document.querySelector("#switcher");
const darkToggle = document.querySelector(".mode-toggle");
const entry = document.querySelector("#entry");
const form = document.querySelector("#entry-form");
const presetDialog = document.querySelector("#preset-dialog");
const presetForm = presetDialog.querySelector("form");
const presetSelect = presetForm.elements.preset;
let presetTrigger;
presetSelect.innerHTML = Object.keys(presets).map(name => `<option>${name}</option>`).join("");
presetForm.querySelector(".preset-icons").innerHTML = Object.entries(presetChoices).map(([key, label]) =>
  `<label><input type="radio" name="preset-icon" value="${key}"><span>${icon(key)}${label}</span></label>`).join("");
const { description, amount: amountInput, account: accountSelect } = form.elements;
const entryType = form.elements["entry-type"];
const accountBadge = entry.querySelector(".account-mark");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const mobileSheet = matchMedia("(max-width:650px)");
let entryTrigger;
let statusTimeout;
const status = (message) => {
  const feedback = document.querySelector("#status");
  feedback.textContent = message;
  feedback.classList.toggle("visible-status", variant === "B");
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => feedback.classList.remove("visible-status"), 4500);
};

function currentScreen() {
  const hash = location.hash.slice(1).split("/")[0];
  return Object.hasOwn(screens, hash) ? hash : "dashboard";
}

function header(title, description, extra = "", showEntry = true) {
  return `<header><div><h1>${title}</h1><p>${description}</p></div><div class="actions">${extra}${showEntry ? `<button class="primary" data-action="entry">${icon("plus")} Add entry</button>` : ""}</div></header>`;
}

function row(mark, title, detail, value, tone = "", savedId) {
  return `<div class="row"${savedId === undefined ? "" : ` data-saved-id="${savedId}"`}${tone ? ` data-tone="${tone}"` : ""}><span class="tile">${mark}</span><div>${escape(title)}<small>${escape(detail)}</small></div><strong>${escape(value)}</strong></div>`;
}

function accountMark(key) {
  if (key === "cash") return `<span class="kalupi-account-mark">${icon("kalupi")}</span>`;
  const extension = key === "maribank" ? "png" : "svg";
  return `<img class="institution" data-provider="${key}" alt="" src="logos/${key}.${extension}?v=2">`;
}

function accountRows() {
  return accounts.map(([name, key, kind, amount]) => row(
    accountMark(key), name, kind, pesos(amount)
  )).join("");
}

function dashboardAccountLinks() {
  return accounts.map(([name, key, kind, amount]) => `
    <a class="row" href="#transactions/${key}" aria-label="View ${escape(name)} activity, ${escape(kind)}, balance ${pesos(amount)}">
      <span class="tile">${accountMark(key)}</span>
      <span class="account-summary-name">${escape(name)}<small>${escape(kind)}</small></span>
      <strong>${pesos(amount)}</strong>${icon("right")}
    </a>`).join("");
}

function transactionRows(items, grouped = false) {
  return items.map(({name, account, day, amount, movement, savedId}, index) => {
    const date = grouped && items[index - 1]?.day !== day ? `<h2 class="list-heading">November ${day}</h2>` : "";
    const detail = grouped ? account : `${account} · Nov ${day}`;
    const value = variant === "B" ? `${amount < 0 ? "+" : "−"}${pesos(Math.abs(amount))}` : pesos(-amount);
    const tone = variant === "B" && !movement ? (amount < 0 ? "income" : "expense") : "";
    return date + row(icon("receipt"), name, movement ? `${detail} · ${movement}` : detail, value, tone, savedId);
  }).join("");
}

function refinedAccounts() {
  const groups = [["E-wallets", "E-wallet"], ["Savings", "Savings"], ["Cash", "Cash"]];
  return header("Accounts", `${pesos(accounts.reduce((sum, account) => sum + account[3], 0))} across ${accounts.length} accounts`) +
    `<div class="account-groups">${groups.map(([label, kind]) => {
      const members = accounts.filter(account => account[2] === kind);
      if (!members.length) return "";
      const subtotal = members.reduce((sum, account) => sum + account[3], 0);
      return `<section class="account-group">
        <div class="account-group-heading">
          <h2>${label}</h2>
          ${members.length > 1 ? `<span><span class="sr-only">Total balance: </span>${pesos(subtotal)}</span>` : ""}
        </div>
        <ul class="account-list" role="list">
          ${members.map(([name, key, , amount]) => `<li>
            <a class="account-link" href="#transactions/${key}" aria-label="View ${escape(name)} activity, balance ${pesos(amount)}">
              <span class="tile">${accountMark(key)}</span>
              <span class="account-name">${escape(name)}</span>
              <strong>${pesos(amount)}</strong>${icon("right")}
            </a>
          </li>`).join("")}
        </ul>
      </section>`;
    }).join("")}</div>`;
}

function refinedTransactions() {
  const visible = transactions.filter(transaction => !accountFilter || transaction.account === accountFilter);
  return header("Transactions", "November 2026") +
    `<div class="list-toolbar"><label>Account <select id="account-filter"><option value="">All accounts</option>
      ${accounts.map(([name]) => `<option ${accountFilter === name ? "selected" : ""}>${name}</option>`).join("")}
    </select></label><small>${visible.length} ${visible.length === 1 ? "entry" : "entries"}</small></div>
    <div class="table-list ledger">${transactionRows(visible, true) || '<p class="list-heading">No entries for this account.</p>'}</div>`;
}

function refinedBills() {
  const next = bills.findIndex((bill, index) => !paidBills.has(index));
  return header("Bills", "Upcoming payments", "", false) +
    `<p class="summary-line">Upcoming total <strong>${pesos(remainingBills())}</strong></p>
    <div class="table-list">${bills.map(([name, date, amount], index) =>
      `<div class="bill-item ${index === next ? "next-bill" : ""}" data-bill-index="${index}">
        ${row(icon("calendar"), name, paidBills.has(index) ? "Paid" : `${index === next ? "Next due · " : "Due "}${date}`, pesos(amount))}
        ${paidBills.has(index) ? "" : `<button data-action="pay-bill" data-index="${index}" aria-label="Mark ${name} paid">Mark paid</button>`}
      </div>`).join("")}</div>`;
}

function trackerSummary(tracker) {
  if (variant !== "B") return tracker.summary;
  if (tracker.type === "Savings goal") return `${pesos(tracker.saved)} of ${pesos(tracker.goal)}`;
  return tracker.remaining ? `${pesos(tracker.remaining)} owed to you` : "Settled up";
}

function billRows() {
  return bills.map(([name,date,amount], index) =>
    paidBills.has(index) ? "" : row(icon("calendar"),name,`Due ${date}`,pesos(amount))).join("") ||
    '<p class="note">No upcoming bills.</p>';
}

function trackerMark(tracker) {
  return tracker.photo ? `<img src="${escape(tracker.photo)}" alt="">` : icon("trackers");
}

function panel(block, body, destination) {
  const link = destination ? `<a href="#${destination}">View ${screens[destination][0].toLowerCase()}</a>` : "";
  return `<section class="panel" data-block="${block}"><div class="panel-head"><h2>${titles[block]}</h2>${link}</div>${body}</section>`;
}

function flowTotals(direction) {
  const weeks = [
    { start:1, end:7, total:0 },
    { start:8, end:14, total:0 },
    { start:15, end:21, total:0 },
    { start:22, end:today, total:0 },
  ];
  for (const { amount, day, movement } of transactions) {
    if (movement) continue;
    const value = direction === "income" ? -amount : amount;
    if (value > 0) weeks[Math.floor((day - 1) / 7)].total += value;
  }
  return weeks;
}

function spentThisMonth() {
  return transactions.reduce((sum, { amount, movement }) => sum + (movement ? 0 : Math.max(0, amount)), 0);
}

function flowStat(direction, label, weeks = flowTotals(direction), sharedPeak) {
  const total = weeks.reduce((sum, week) => sum + week.total, 0);
  const peak = sharedPeak ?? Math.max(1, ...weeks.map((week) => week.total));
  const interactive = variant === "B";
  const description = weeks.map(({ start, end, total }) => `Nov ${start} to ${end}, ${pesos(total)}`).join("; ");
  return `<div class="${sharedPeak === undefined ? "stat-card" : "flow-stat"}">
    <small>${label}</small><strong class="${direction}">${pesos(total)}</strong>
    <div class="flow-bars ${direction}" role="${interactive ? "group" : "img"}" aria-label="${label} by week. ${sharedPeak !== undefined ? `Shared scale: zero to ${pesos(peak)}. ` : ""}${interactive ? "" : description}">
      ${weeks.map(({ start, end, total }) => {
        const detail = `${label} · Nov ${start}–${end} · ${pesos(total)}`;
        return `${interactive
          ? `<button type="button" class="flow-week" data-action="flow-week" data-detail="${detail}" aria-label="${detail}" aria-pressed="false">`
          : `<div class="flow-week" title="Nov ${start}–${end} · ${pesos(total)}">`}
        <span class="flow-track"><span class="flow-bar" style="--fill:${total / peak * 100}%"></span></span>
        <span>${start}–${end}</span>
      ${interactive ? "</button>" : "</div>"}`;
      }).join("")}
    </div>
  </div>`;
}

function budgetDial(spent, budget, committed) {
  const percent = Math.round(spent / budget * 100);
  const arc = "M 21.72 78.28 A 40 40 0 1 1 78.28 78.28";
  return `<div class="budget-reading">
    <div class="budget-dial ${spent > budget ? "is-over" : ""}" role="img" aria-label="${percent}% of the monthly budget used">
      <svg viewBox="0 0 100 90" aria-hidden="true">
        <path class="dial-track" d="${arc}"/>
        <path class="dial-fill" d="${arc}" pathLength="100" stroke-dasharray="${Math.min(spent / budget * 100, 100)} 100"/>
        ${variant === "B" ? `<g transform="translate(34 32) scale(1.3333)" stroke="currentColor" stroke-width="1.65">${paths.cash}</g>` : ""}
      </svg>
      ${variant === "B"
        ? `<strong class="dial-percent" aria-hidden="true">${percent}%</strong>`
        : `<div class="dial-label" aria-hidden="true"><strong>${percent}%</strong><small>used</small></div>`}
    </div>
    <div class="budget-available">
      <p class="measure">${pesos(Math.max(0, budget - spent - committed))}</p>
      <p class="note">After ${pesos(committed)} set aside for bills</p>
    </div>
  </div>
  <div class="budget-meta">
    <div><small>Spent</small><strong>${pesos(spent)}</strong></div>
    <div><small>Monthly budget</small><strong>${pesos(budget)}</strong></div>
  </div>`;
}

function dashboardPanel(block) {
  switch (block) {
    case "budget": {
      const budget = 18000;
      const committed = remainingBills();
      const flow = variant !== "C" ? "" : `<div class="budget-flow">${flowStat("income", "Money in")}${flowStat("expense", "Money out")}</div>`;
      return panel(block, budgetDial(spentThisMonth(), budget, committed) + flow);
    }
    case "bills": return panel(block,billRows(),"bills");
    case "activity": return panel(block,transactionRows(transactions.slice(0,4)),"transactions");
    case "trackers": return panel(block,trackers.map((tracker) =>
      row(trackerMark(tracker),tracker.name,tracker.type,trackerSummary(tracker))).join(""),"trackers");
    case "accounts": {
      const layout = variant === "B" ? "account-summary" : "account-strip account-cards";
      const rows = variant === "B" ? dashboardAccountLinks() : accountRows();
      return panel(block,`<div class="${layout}">${rows}</div>`,"accounts");
    }
  }
}

function editor() {
  const label = variant === "B" ? "Customize sections" : "Customize dashboard";
  return `<section class="editor" aria-label="${label}"><div class="panel-head"><h2>${label}</h2>
    <button data-action="reset">Reset layout</button></div>
    <p>Drag the handles or use the arrows to reorder sections.</p>
    <ol class="layout-list" role="list">${order.map((block,index) => `<li class="layout-row">
      <span class="layout-handle" aria-hidden="true">${icon("grip")}</span>
      <label><input type="checkbox" data-block-toggle="${block}" ${hidden.has(block) ? "" : "checked"}>${titles[block]}</label>
      <div class="actions"><button aria-label="Move ${titles[block]} up" data-action="up" data-block="${block}" ${index === 0 ? "disabled" : ""}>${icon("up")}</button>
      <button aria-label="Move ${titles[block]} down" data-action="down" data-block="${block}" ${index === order.length - 1 ? "disabled" : ""}>${icon("down")}</button></div></li>`).join("")}</ol></section>`;
}

function moveSection(from, to) {
  const [block] = order.splice(from, 1);
  order.splice(to, 0, block);
  status(`${titles[block]} moved to position ${to + 1}.`);
}

function clearLayoutDrag() {
  if (!layoutDrag) return;
  const {handle, pointerId, row, list} = layoutDrag;
  layoutDrag = undefined;
  row.style.removeProperty("transform");
  list.removeAttribute("style");
  delete row.dataset.dragging;
  list.querySelectorAll("[data-layout-shift]").forEach(item => delete item.dataset.layoutShift);
  if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
}

main.addEventListener("pointerdown", (event) => {
  const handle = event.target.closest(".layout-handle");
  if (!handle || layoutDrag || !event.isPrimary || event.button !== 0) return;
  const row = handle.closest(".layout-row");
  const list = row.parentElement;
  const from = Array.from(list.children).indexOf(row);
  const bounds = row.getBoundingClientRect();
  layoutDrag = { handle, row, list, pointerId:event.pointerId, from, to:from,
    startY:event.clientY, offsetY:event.clientY - bounds.top };
  handle.setPointerCapture(event.pointerId);
});

function updateLayoutDrag(clientY) {
  const {row, list, offsetY, from} = layoutDrag;
  if (!row.hasAttribute("data-dragging") && Math.abs(clientY - layoutDrag.startY) < 5) return;
  row.dataset.dragging = "";
  const listBounds = list.getBoundingClientRect();
  const rowHeight = row.offsetHeight;
  const top = Math.max(listBounds.top, Math.min(clientY - offsetY, listBounds.bottom - rowHeight));
  row.style.transform = `translateY(${top - listBounds.top - row.offsetTop}px)`;
  const center = clientY - offsetY + rowHeight / 2 - listBounds.top;
  const rows = Array.from(list.children);
  const to = rows.filter(item => item !== row && center >= item.offsetTop + item.offsetHeight / 2).length;
  const target = rows[to];
  const slot = target.offsetTop + (to > from ? target.offsetHeight - rowHeight : 0);
  const gap = parseFloat(getComputedStyle(list).rowGap);
  list.style.setProperty("--layout-step", `${rowHeight + gap}px`);
  list.style.setProperty("--layout-slot", `${slot}px`);
  list.style.setProperty("--layout-height", `${rowHeight}px`);
  if (layoutDrag.to !== to) {
    rows.forEach((item, index) => {
      if (index < from && index >= to) item.dataset.layoutShift = "down";
      else if (index > from && index <= to) item.dataset.layoutShift = "up";
      else delete item.dataset.layoutShift;
    });
  }
  layoutDrag.to = to;
}

main.addEventListener("pointermove", (event) => {
  if (event.pointerId === layoutDrag?.pointerId) updateLayoutDrag(event.clientY);
});

main.addEventListener("pointerup", (event) => {
  if (event.pointerId !== layoutDrag?.pointerId) return;
  updateLayoutDrag(event.clientY);
  const {from, to} = layoutDrag;
  clearLayoutDrag();
  if (from === to) return;
  moveSection(from, to);
  render();
});

for (const type of ["pointercancel", "lostpointercapture"]) {
  main.addEventListener(type, (event) => {
    if (event.pointerId === layoutDrag?.pointerId) clearLayoutDrag();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !layoutDrag) return;
  clearLayoutDrag();
});

function overviewSummary() {
  const refined = variant === "B";
  const incomeWeeks = flowTotals("income");
  const expenseWeeks = flowTotals("expense");
  const peak = Math.max(1, ...[...incomeWeeks, ...expenseWeeks].map((week) => week.total));
  const balance = accounts.reduce((sum, account) => sum + account[3], 0);
  const accountCount = `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`;
  return `<section class="quick-add" aria-label="Quick add">
    <h2>Quick add</h2>
    ${Object.keys(presets).map((name) => `<button data-action="entry" data-preset="${name}"${refined ? ' data-tone="expense"' : ""}>${refined ? icon(presets[name]) : ""}${name}</button>`).join("")}
    ${refined ? '<button class="edit-presets" data-action="edit-presets">Edit presets</button>' : ""}
    </section>
    <section class="overview-stats${refined ? " overview-refined" : ""}" aria-label="${refined ? "Financial overview" : "Monthly totals"}">
      <div class="stat-card balance-stat">
        <div class="balance-amount">
          ${refined ? "<h2>Total balance</h2>" : "<small>Available balance</small>"}
          <strong>${pesos(balance)}</strong>
        </div>
        ${refined
          ? `<a class="balance-account-count" href="#accounts"><span>Across ${accountCount}</span>${icon("right")}</a>
             <span class="balance-wallet" aria-hidden="true">${icon("wallet")}</span>`
          : `<a class="balance-accounts" href="#accounts">${icon("wallet")}<span>${accountCount}</span></a>`}
      </div>
      ${refined ? dashboardPanel("budget") : ""}
      <section class="stat-card cash-flow" aria-label="Weekly cash flow">
        ${refined ? '<h2 class="cash-flow-heading">Cash flow</h2>' : ""}
        ${flowStat("income", "Money in", incomeWeeks, peak)}
        ${flowStat("expense", "Money out", expenseWeeks, peak)}
        ${refined ? '<output class="flow-detail" aria-live="polite"></output>' : ""}
      </section>
    </section>`;
}

function dashboard() {
  const customize = variant === "B" ? "Customize sections" : "Customize";
  const blocks = order.filter((block) => !hidden.has(block)).map(dashboardPanel).join("");
  return header("Dashboard","November 2026",`<button data-action="edit" aria-expanded="${editing}">${icon("sliders")} ${editing ? "Done" : customize}</button>`) +
    (editing ? editor() : "") +
    (variant !== "C" ? overviewSummary() : "") +
    `<div class="dashboard" data-variant="${variant}">${blocks || `<p class="panel">Open ${customize} to show hidden sections.</p>`}</div>`;
}

function refinedTrackers() {
  return header("Trackers", "Savings goals and shared expenses", "", false) +
    `<div class="tracker-grid">${trackers.map((tracker, index) => {
      const savings = tracker.type === "Savings goal";
      const completed = savings ? tracker.saved >= tracker.goal : tracker.remaining === 0;
      return `<section class="tracker-card" data-tracker-index="${index}">
        <div class="tracker-heading"><span class="tile">${trackerMark(tracker)}</span><div><h2>${tracker.name}</h2><small>${tracker.type}</small></div></div>
        <p class="tracker-amount">${trackerSummary(tracker)}</p>
        ${savings ? `<progress class="sr-only" aria-label="${tracker.name} savings progress" value="${tracker.saved}" max="${tracker.goal}"></progress>
        <div class="tracker-progress" aria-hidden="true"><span style="transform:scaleX(${tracker.saved / tracker.goal})"></span></div>` : ""}
        <details class="tracker-details"><summary>Tracker details</summary>
          <p class="note">${savings ? `${pesos(Math.max(0, tracker.goal - tracker.saved))} left to save` : "Paybacks increase the receiving account balance and are excluded from income."}</p>
          <div class="actions tracker-cover">
            <button data-action="choose-photo" data-index="${index}">${icon("photo")} ${tracker.photo ? "Change cover" : "Add cover"}</button>
            ${tracker.photo ? `<button data-action="remove-photo" data-index="${index}">Remove cover</button>` : ""}
          </div>
        </details>
        ${completed ? "" : `<button class="tracker-action" data-action="${savings ? "contribute" : "payback"}" data-index="${index}">${savings ? "Add contribution" : "Record payback"}</button>`}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-photo="${index}" hidden>
      </section>`;
    }).join("")}</div>`;
}

function trackerPage() {
  return header("Trackers","Savings goals and shared expenses") +
    `<div class="tracker-grid">${trackers.map((tracker,index) => `<section class="tracker-card">
      <span class="tile">${trackerMark(tracker)}</span><h2>${tracker.name}</h2>
      <p>${tracker.summary}</p><div class="actions">
      <button data-action="choose-photo" data-index="${index}">${icon("photo")} ${tracker.photo ? "Change photo" : "Add photo"}</button>
      ${tracker.photo ? `<button data-action="remove-photo" data-index="${index}">Remove photo</button>` : ""}
      </div><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-photo="${index}" hidden>
      <p class="note"><small>${tracker.type === "Settle-up" ? "Shared tracker cover" : "Savings tracker cover"}</small></p>
    </section>`).join("")}</div>`;
}

function appearance() {
  return header("Appearance","Set your display mode and color palette", "", variant !== "B") +
    `<section class="appearance-mode" aria-labelledby="mode-heading">
      <h2 id="mode-heading">Display mode</h2>
      <div class="mode-options" role="group" aria-label="Display mode">
        ${Object.entries(modes).map(([key,label]) =>
          `<button data-action="mode" data-mode="${key}" aria-pressed="${mode === key}">${label}${key === "system" && mode === "system" && variant === "B" ? ` · ${modes[document.documentElement.dataset.mode]}` : ""}</button>`).join("")}
      </div>
    </section>
    <h2 class="palette-heading" id="palette-heading">Color palette</h2>` +
    `<div class="themes" role="group" aria-labelledby="palette-heading">${Object.entries(themes).map(([key,[name,ink,paper]]) =>
      `<button class="theme" data-action="theme" data-theme="${key}" aria-pressed="${theme === key}">
      <span class="swatch" style="--sample-ink:${ink};--sample-paper:${paper}"></span><strong>${name}</strong>
      </button>`).join("")}</div>`;
}

function applyAppearance() {
  const displayMode = mode === "system" ? (systemMode.matches ? "dark" : "light") : mode;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.mode = displayMode;
  darkToggle.setAttribute("aria-pressed", String(displayMode === "dark"));
}

function render() {
  clearLayoutDrag();
  const screen = currentScreen();
  document.body.dataset.prototype = variant;
  applyAppearance();
  const shortLabels = {dashboard:"Home", accounts:"Accounts", transactions:"Activity", bills:"Bills", trackers:"Trackers", appearance:"Theme"};
  nav.innerHTML = Object.entries(screens).map(([key,[name,glyph]]) =>
    `<a href="#${key}" aria-label="${name}" ${key === screen ? 'aria-current="page"' : ""}>${icon(glyph)} <span>${name}</span>${variant === "B" ? `<span class="mobile-nav-label" aria-hidden="true">${shortLabels[key]}</span>` : ""}</a>`).join("");
  nav.children[2].after(Object.assign(document.createElement("button"), {
    className: "mobile-entry",
    innerHTML: variant === "B" ? `${icon("plus")}<span aria-hidden="true">Add</span>` : '<svg viewBox="0 0 120 56" aria-hidden="true"><path fill="currentColor" d="M0 56C20 56 24 48 27 38C30.6 26 42 4 60 4S89.4 26 93 38C96 48 100 56 120 56Z"/></svg><span aria-hidden="true">₱</span>',
  }));
  const mobileEntry = nav.querySelector(".mobile-entry");
  mobileEntry.setAttribute("aria-label", "Add entry");
  mobileEntry.dataset.action = "entry";
  const pages = {
    dashboard,
    accounts: variant === "B" ? refinedAccounts : () => header("Accounts",`${pesos(accounts.reduce((sum,account) => sum + account[3],0))} across ${accounts.length} accounts`) + `<div class="table-list account-strip">${accountRows()}</div>`,
    transactions: variant === "B" ? refinedTransactions : () => header("Transactions","November 2026") + `<div class="table-list">${transactionRows(transactions)}</div>`,
    bills: variant === "B" ? refinedBills : () => header("Bills","Upcoming payments") + `<div class="table-list">${billRows()}</div>`,
    trackers: variant === "B" ? refinedTrackers : trackerPage,
    appearance,
  };
  main.innerHTML = pages[screen]();
  if (variant === "B" && screen === "dashboard") main.append(switcher);
  else if (switcher.parentElement !== document.body) document.body.append(switcher);
  switcher.hidden = screen !== "dashboard" || !compareLayouts;
  switcher.innerHTML = `<button data-action="previous" aria-label="Previous layout">${icon("left")}</button>
    <span aria-live="polite">${variant} · ${layouts[variant][0]}</span>
    <button data-action="next" aria-label="Next layout">${icon("right")}</button>`;
}

function switchVariant(step) {
  const keys = Object.keys(layouts);
  variant = keys[(keys.indexOf(variant) + step + keys.length) % keys.length];
  order = [...layouts[variant][1]];
  hidden = new Set();
  const url = new URL(location.href);
  url.searchParams.set("variant",variant);
  url.searchParams.set("compare", "");
  history.replaceState(null,"",url);
}

accountSelect.innerHTML = accounts.map(([name],index) => `<option value="${index}">${name}</option>`).join("");
entry.querySelector(".dialog-icon").innerHTML = icon("receipt");
function updateAccountBadge() {
  accountBadge.innerHTML = accountMark(accounts[accountSelect.selectedIndex][1]);
}
accountSelect.addEventListener("change", updateAccountBadge);
description.addEventListener("input", () => description.setCustomValidity(""));

function entryMotion() {
  return mobileSheet.matches
    ? { transform:"translateY(100%)", opacity:1 }
    : { transform:"translateY(8px) scale(.98)", opacity:0 };
}

function animateDialogIn(dialog) {
  if (reducedMotion.matches) return;
  const start = entryMotion();
  dialogAnimations.set(dialog, animate(dialog, {
    transform:[start.transform, "translateY(0) scale(1)"],
    opacity:[start.opacity, 1],
  }, { duration:mobileSheet.matches ? .26 : .2, ease:arrival }));
}

async function closeDialog(dialog) {
  if (!dialog.open || dialog.hasAttribute("data-closing")) return;
  dialog.setAttribute("data-closing", "");
  if (!reducedMotion.matches) {
    const style = getComputedStyle(dialog);
    const transform = style.transform;
    const opacity = style.opacity;
    const end = entryMotion();
    dialogAnimations.get(dialog)?.cancel();
    await animate(dialog, {transform:[transform, end.transform], opacity:[opacity, end.opacity]}, {duration:.15,ease:departure});
  }
  dialogAnimations.delete(dialog);
  dialog.close();
  dialog.removeAttribute("data-closing");
  dialog.style.removeProperty("transform");
  dialog.style.removeProperty("opacity");
}

function updatePresetPreview() {
  const choice = presetForm.elements["preset-icon"].value;
  presetForm.querySelector(".preset-preview").innerHTML = `${icon(choice)}${presetSelect.value}`;
}

function loadPresetChoice() {
  presetForm.elements["preset-icon"].value = presets[presetSelect.value];
  updatePresetPreview();
}

presetSelect.addEventListener("change", loadPresetChoice);
presetForm.querySelector(".preset-icons").addEventListener("change", updatePresetPreview);
presetDialog.addEventListener("cancel", event => { event.preventDefault(); closeDialog(presetDialog); });
presetDialog.addEventListener("close", () => { if (presetTrigger?.isConnected) presetTrigger.focus(); });
presetDialog.querySelector("[data-preset-cancel]").addEventListener("click", () => closeDialog(presetDialog));
presetForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (presetDialog.hasAttribute("data-closing")) return;
  const name = presetSelect.value;
  presets[name] = presetForm.elements["preset-icon"].value;
  localStorage.setItem(presetStorageKey, JSON.stringify(presets));
  await closeDialog(presetDialog);
  render();
  main.querySelector(".edit-presets").focus();
  status(`${name} icon saved.`);
});

function updateEntryType() {
  const isIncome = entryType.value === "income";
  description.placeholder = isIncome ? "e.g. Payday" : "e.g. Weekend groceries";
  entry.querySelector('[type="submit"]').textContent = isIncome ? "Save income" : "Save expense";
}

entryType.addEventListener("change", updateEntryType);

function openEntry(button) {
  entryTrigger = button;
  entryTask = button.dataset.action;
  entryIndex = Number(button.dataset.index);
  const isEntry = entryTask === "entry";
  const isGeneralEntry = isEntry && !button.dataset.preset;
  const isBill = entryTask === "pay-bill";
  const tracker = trackers[entryIndex];
  const bill = bills[entryIndex];
  const title = { entry:isGeneralEntry ? "Add entry" : "Add expense", "pay-bill":"Mark bill paid", payback:"Record payback", contribute:"Add contribution" }[entryTask];
  entry.querySelector("#entry-title").textContent = title;
  entry.querySelector(".dialog-close").setAttribute("aria-label", `Close ${title.toLowerCase()}`);
  entryType.closest("label").hidden = !isGeneralEntry;
  entryType.value = "expense";
  updateEntryType();
  if (!isEntry) entry.querySelector('[type="submit"]').textContent = title;
  entry.querySelector(".dialog-note").hidden = variant !== "B";
  description.value = isEntry ? button.dataset.preset ?? "" : (isBill ? bill[0] : tracker.name);
  description.readOnly = !isEntry;
  amountInput.readOnly = isBill;
  amountInput.value = isBill ? bill[2] : "";
  amountInput.max = entryTask === "payback" ? tracker.remaining : entryTask === "contribute" ? tracker.goal - tracker.saved : "";
  accountSelect.selectedIndex = Math.max(0, accounts.findIndex(([name]) => name === accountFilter));
  description.setCustomValidity("");
  entryType.autofocus = isGeneralEntry;
  amountInput.autofocus = !isBill && !isGeneralEntry;
  accountSelect.autofocus = isBill;
  updateAccountBadge();
  entry.showModal();
  (isGeneralEntry ? entryType : isBill ? accountSelect : amountInput).focus();
  animateDialogIn(entry);
}

const dismissEntry = () => closeDialog(entry);

const expenseTotals = ".overview-refined :is(.balance-amount strong, .measure, .budget-meta > :first-child strong, .flow-stat > strong)";

function highlightChangedTotals(previousTotals) {
  const viewportBottom = mobileSheet.matches ? nav.getBoundingClientRect().top : window.innerHeight;
  main.querySelectorAll(expenseTotals).forEach((total, index) => {
    if (total.textContent === previousTotals[index]) return;
    const {top, bottom} = total.getBoundingClientRect();
    if (top < 0 || bottom > viewportBottom) return;

    total.classList.add("expense-total-highlight");
    total.addEventListener("animationend", () => total.classList.remove("expense-total-highlight"), {once:true});
  });
}

function highlightSaved(target, duration) {
  if (!target || reducedMotion.matches) return;
  const tint = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  const background = getComputedStyle(target).backgroundColor;
  animate(target, {backgroundColor:[`color-mix(in srgb, ${tint} 25%, ${background})`, background]},
    {duration, ease:[.2, .65, .4, 1]});
}

entry.querySelectorAll("[data-dialog-close]").forEach((button) => {
  button.addEventListener("click", dismissEntry);
});
entry.addEventListener("cancel", (event) => {
  event.preventDefault();
  dismissEntry();
});
entry.addEventListener("close", () => {
  if (!entry.open && entryTrigger?.isConnected) entryTrigger.focus();
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (entry.hasAttribute("data-closing")) return;
  const data = new FormData(form);
  const amount = Number(data.get("amount"));
  const name = data.get("description").trim();
  if (!name) {
    description.setCustomValidity("Enter a description.");
    description.reportValidity();
    return;
  }
  if (!Number.isFinite(amount) || amount < .01) return;
  const account = accounts[Number(data.get("account"))];
  const paid = entryTask === "pay-bill";
  const received = entryTask === "payback";
  const contribution = entryTask === "contribute";
  const income = entryTask === "entry" && entryType.value === "income";
  const expense = variant === "B" && entryTask === "entry" && !income;
  const previousTotals = expense ? Array.from(main.querySelectorAll(expenseTotals), (total) => total.textContent) : [];
  const tracker = trackers[entryIndex];
  const previousDial = main.querySelector(".dial-fill")?.getAttribute("stroke-dasharray");
  const previousSaved = contribution ? tracker.saved : undefined;
  if (paid) paidBills.add(entryIndex);
  if (received) tracker.remaining = Math.round((tracker.remaining - amount) * 100) / 100;
  if (contribution) tracker.saved = Math.round((tracker.saved + amount) * 100) / 100;
  const amountChange = received || income ? -amount : amount;
  account[3] = Math.round((account[3] - amountChange) * 100) / 100;
  if (entryTask === "entry" && !income) added += 1;
  const movement = received ? "Payback" : contribution ? "Savings contribution" : "";
  const savedId = transactions.length;
  transactions.unshift({name, account:account[0], amount:amountChange, day:today, movement, savedId});
  const message = paid ? `${name} marked paid.` : received ? "Payback recorded." : contribution ? "Contribution added." : income ? "Income saved." : "Expense saved.";
  await dismissEntry();
  form.reset();
  render();
  if (variant === "B") {
    const target = paid ? main.querySelector(`[data-bill-index="${entryIndex}"]`)
      : received || contribution ? main.querySelector(`[data-tracker-index="${entryIndex}"]`)
      : main.querySelector(`[data-saved-id="${savedId}"]`);
    highlightSaved(target, entryTask === "entry" ? .45 : .35);
    if (!reducedMotion.matches) {
      const dial = main.querySelector(".dial-fill");
      const nextDial = dial?.getAttribute("stroke-dasharray");
      if (previousDial && nextDial && previousDial !== nextDial) {
        animate(dial, {strokeDasharray:[previousDial, nextDial]}, {duration:.22, ease:arrival});
      }
      const fill = contribution && target?.querySelector(".tracker-progress span");
      if (fill && previousSaved !== tracker.saved) {
        animate(fill, {transform:[`scaleX(${previousSaved / tracker.goal})`, `scaleX(${tracker.saved / tracker.goal})`]},
          {duration:.22, ease:arrival});
      }
    }
  }
  const preset = entryTrigger?.dataset.preset;
  const nextFocus = (preset && main.querySelector(`[data-preset="${preset}"]`)) ||
    (document.querySelector(`main [data-action="${entryTask}"][data-index="${entryIndex}"]`) ??
    document.querySelector(mobileSheet.matches ? ".mobile-entry" : 'header [data-action="entry"]') ?? main.querySelector("h1"));
  if (nextFocus.matches("h1")) nextFocus.tabIndex = -1;
  nextFocus.focus({preventScroll:true});
  if (previousTotals.length) highlightChangedTotals(previousTotals);
  status(variant === "B" ? `${message} Changes last until reload.` : income ? message : `Expense saved. ${added} sample expenses added.`);
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const {action, block, index} = button.dataset;
  switch (action) {
    case "entry":
    case "pay-bill":
    case "payback":
    case "contribute":
      openEntry(button);
      return;
    case "edit-presets":
      presetTrigger = button;
      loadPresetChoice();
      presetDialog.showModal();
      presetSelect.focus();
      animateDialogIn(presetDialog);
      return;
    case "flow-week": {
      const chart = button.closest(".cash-flow");
      chart.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      chart.querySelector(".flow-detail").textContent = button.dataset.detail;
      return;
    }
    case "choose-photo": main.querySelector(`[data-photo="${index}"]`).click(); return;
    case "remove-photo": URL.revokeObjectURL(trackers[index].photo); trackers[index].photo = null; break;
    case "theme":
      theme = button.dataset.theme;
      localStorage.setItem("kalupi-prototype-palette", theme);
      break;
    case "toggle-dark":
    case "mode":
      mode = button.dataset.mode ?? (document.documentElement.dataset.mode === "dark" ? "light" : "dark");
      localStorage.setItem("kalupi-prototype-mode", mode);
      break;
    case "edit": editing = !editing; break;
    case "reset": order = [...layouts[variant][1]]; hidden.clear(); break;
    case "previous": switchVariant(-1); break;
    case "next": switchVariant(1); break;
    case "up":
    case "down": {
      const from = order.indexOf(block);
      const to = from + (action === "up" ? -1 : 1);
      moveSection(from, to);
      break;
    }
  }
  render();
  if (block) {
    main.querySelector(`[data-action="${action}"][data-block="${block}"]:enabled`)?.focus();
    if (document.activeElement === document.body) main.querySelector(`[data-block-toggle="${block}"]`)?.focus();
  } else {
    const candidates = [...document.querySelectorAll(`[data-action="${action}"]`)];
    candidates.find((candidate) => candidate.dataset.index === index && candidate.dataset.theme === button.dataset.theme && candidate.dataset.mode === button.dataset.mode)?.focus();
    if (action === "remove-photo") focusCover(index);
  }
});
function focusCover(index) {
  const cover = main.querySelector(`[data-action="choose-photo"][data-index="${index}"]`);
  const details = cover.closest("details");
  if (details) details.open = true;
  cover.focus();
}

main.addEventListener("change",(event) => {
  const input = event.target;
  if (input.id === "account-filter") {
    accountFilter = input.value;
    render();
    main.querySelector("#account-filter").focus();
    return;
  }
  const block = input.dataset.blockToggle;
  if (block) {
    if (input.checked) hidden.delete(block);
    else hidden.add(block);
    render();
    main.querySelector(`[data-block-toggle="${block}"]`).focus();
  }
  if (input.dataset.photo !== undefined && input.files.length) {
    const file = input.files[0];
    if (!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type)) return;
    const tracker = trackers[input.dataset.photo];
    if (tracker.photo) URL.revokeObjectURL(tracker.photo);
    tracker.photo = URL.createObjectURL(file);
    render();
    focusCover(input.dataset.photo);
    status(`${tracker.name} photo updated.`);
  }
});
function syncAccountFilter() {
  const key = location.hash.split("/")[1];
  accountFilter = accounts.find(account => account[1] === key)?.[0] ?? "";
}

window.addEventListener("hashchange", () => {
  syncAccountFilter();
  render();
  window.scrollTo(0, 0);
  if (variant === "B" && ["accounts", "transactions"].includes(currentScreen())) {
    const heading = main.querySelector("h1");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
});
systemMode.addEventListener("change", () => {
  if (variant === "B" && currentScreen() === "appearance" && mode === "system") render();
  else applyAppearance();
});
window.addEventListener("keydown", (event) => {
  if (currentScreen() !== "dashboard" || entry.open || presetDialog.open || event.target.closest("input, textarea, select, [contenteditable]")) return;
  if (!["ArrowLeft","ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  switchVariant(event.key === "ArrowLeft" ? -1 : 1);
  render();
});
syncAccountFilter();
render();

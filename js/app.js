/* Finora app logic — vanilla JavaScript, Chart.js and LocalStorage */
(() => {
  "use strict";

  const STORAGE_KEY = "finora_data_v1";
  const CATEGORIES = {
    expense: ["Food & Dining", "Transport", "Shopping", "Bills & Utilities", "Entertainment", "Health", "Education", "Travel", "Personal Care", "Other"],
    income: ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"]
  };
  const CATEGORY_META = {
    "Food & Dining": ["🍃", "#4c9b78"], "Transport": ["↗", "#d2a85f"], "Shopping": ["◇", "#8a83bd"],
    "Bills & Utilities": ["⌂", "#6d9cbd"], "Entertainment": ["♫", "#d48780"], "Health": ["✚", "#72aaa6"],
    "Education": ["✎", "#c18eae"], "Travel": ["✈", "#7c9bc2"], "Personal Care": ["✧", "#c49c70"],
    "Other": ["•", "#9aa79f"], "Salary": ["↗", "#4c9b78"], "Freelance": ["⌘", "#8a83bd"],
    "Business": ["▣", "#6d9cbd"], "Investment": ["◈", "#c49c70"], "Gift": ["♡", "#d48780"]
  };
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const today = new Date();
  const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const dateInputValue = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;

  const state = {
    transactions: [], budgets: {}, currency: "INR", selectedMonth: monthKey(today),
    transactionType: "expense", categoryChart: null, cashflowChart: null
  };

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && typeof saved === "object") {
        state.transactions = Array.isArray(saved.transactions) ? saved.transactions : [];
        state.budgets = saved.budgets && typeof saved.budgets === "object" ? saved.budgets : {};
        state.currency = saved.currency || "INR";
        if (saved.theme === "dark") document.body.classList.add("dark-mode");
      }
    } catch (error) { console.warn("Finora data could not be loaded:", error); }
  }
  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      transactions: state.transactions, budgets: state.budgets, currency: state.currency,
      theme: document.body.classList.contains("dark-mode") ? "dark" : "light"
    }));
  }
  function money(value, compact = false) {
    const amount = Number(value) || 0;
    try {
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: state.currency,
        maximumFractionDigits: compact ? 0 : 2, notation: compact && Math.abs(amount) >= 100000 ? "compact" : "standard" }).format(amount);
    } catch { return `₹${amount.toFixed(2)}`; }
  }
  function prettyDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[char]));
  }
  function selectedTransactions(month = state.selectedMonth) {
    return state.transactions.filter(item => item.date?.startsWith(month));
  }
  function totals(items) {
    return items.reduce((result, item) => {
      result[item.type] += Number(item.amount) || 0;
      return result;
    }, { income: 0, expense: 0 });
  }
  function expenseByCategory(items) {
    const map = {};
    items.filter(item => item.type === "expense").forEach(item => {
      map[item.category] = (map[item.category] || 0) + Number(item.amount);
    });
    return map;
  }
  function meta(category) { return CATEGORY_META[category] || ["•", "#9aa79f"]; }
  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  function populateCategories() {
    $("#transactionCategory").innerHTML = CATEGORIES.expense.map(c => `<option value="${c}">${c}</option>`).join("");
    $("#budgetCategory").innerHTML = CATEGORIES.expense.map(c => `<option value="${c}">${c}</option>`).join("");
    $("#categoryFilter").innerHTML = `<option value="all">All categories</option>${[...CATEGORIES.expense,...CATEGORIES.income].map(c => `<option value="${c}">${c}</option>`).join("")}`;
  }
  function refreshCategoryOptions() {
    const list = CATEGORIES[state.transactionType];
    $("#transactionCategory").innerHTML = list.map(c => `<option value="${c}">${c}</option>`).join("");
  }
  function render() {
    const items = selectedTransactions();
    const sum = totals(items);
    const net = sum.income - sum.expense;
    $("#totalBalance").textContent = money(net);
    $("#heroIncome").textContent = money(sum.income);
    $("#heroExpense").textContent = money(sum.expense);
    $("#incomeValue").textContent = money(sum.income);
    $("#expenseValue").textContent = money(sum.expense);
    $("#savingsValue").textContent = money(net);
    $("#savingsFoot").textContent = sum.income ? `${Math.round(net / sum.income * 100)}% savings rate` : "Income minus expenses";
    $("#savingsTrend").textContent = sum.income ? `${Math.round(net / sum.income * 100)}% SAVED` : "SAVINGS RATE";
    $("#chartTotal").textContent = money(sum.expense, true);
    renderCategoryChart(items);
    renderBudgetOverview(items);
    renderRecent(items);
    renderTransactions();
    renderBudgetPage(items);
    renderInsights();
  }
  function renderCategoryChart(items) {
    const map = expenseByCategory(items), labels = Object.keys(map), values = Object.values(map);
    const canvas = $("#categoryChart");
    if (state.categoryChart) state.categoryChart.destroy();
    state.categoryChart = new Chart(canvas, {
      type: "doughnut",
      data: { labels, datasets: [{ data: values, backgroundColor: labels.map(label => meta(label)[1]), borderWidth: 0, hoverOffset: 5 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: "76%", plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${money(ctx.raw)}` } } } }
    });
    $("#categoryLegend").innerHTML = labels.length ? labels.map((label,i) =>
      `<div class="legend-item"><i class="legend-dot" style="background:${meta(label)[1]}"></i>${escapeHTML(label)}<strong>${money(values[i],true)}</strong></div>`).join("") :
      `<p class="empty-inline">Add expenses to see your breakdown.</p>`;
  }
  function budgetSpent(category, items) {
    return items.filter(t => t.type === "expense" && t.category === category).reduce((sum,t) => sum + Number(t.amount), 0);
  }
  function budgetProgress(spent, limit) { return limit > 0 ? Math.min(100, spent / limit * 100) : 0; }
  function renderBudgetOverview(items) {
    const budgets = Object.entries(state.budgets);
    const totalBudget = budgets.reduce((sum,[,amount]) => sum + Number(amount), 0);
    const totalSpent = items.filter(t => t.type === "expense").reduce((sum,t) => sum + Number(t.amount), 0);
    $("#budgetUsed").textContent = money(totalSpent);
    $("#budgetTotal").textContent = `of ${money(totalBudget)} budgeted`;
    $("#overallProgress").style.width = `${budgetProgress(totalSpent,totalBudget)}%`;
    $("#overviewBudgets").innerHTML = budgets.length ? budgets.slice(0,4).map(([category,limit]) => {
      const spent = budgetSpent(category,items), pct = budgetProgress(spent,Number(limit));
      return `<div class="budget-line"><div class="budget-line-top"><strong>${escapeHTML(category)}</strong><span>${money(spent)} / ${money(limit)}</span></div><div class="mini-progress"><span class="${pct>=100?'over':''}" style="width:${pct}%"></span></div></div>`;
    }).join("") : `<p class="empty-inline">Set a budget to start tracking.</p>`;
  }
  function transactionRow(item, withActions = false) {
    const [symbol] = meta(item.category);
    const sign = item.type === "income" ? "+" : "−";
    return `<tr>
      <td><div class="transaction-name"><span class="transaction-symbol">${symbol}</span><span>${escapeHTML(item.title)}</span></div></td>
      <td><span class="category-pill">${escapeHTML(item.category)}</span></td>
      <td>${prettyDate(item.date)}</td>
      ${withActions ? `<td>${item.type === "income" ? "Income" : "Expense"}</td>` : ""}
      <td class="${item.type === "income" ? "amount-income" : "amount-expense"}">${sign}${money(item.amount)}</td>
      ${withActions ? `<td><div class="row-actions"><button data-edit="${item.id}" aria-label="Edit ${escapeHTML(item.title)}" title="Edit">✎</button><button data-delete="${item.id}" aria-label="Delete ${escapeHTML(item.title)}" title="Delete">×</button></div></td>` : ""}
    </tr>`;
  }
  function renderRecent(items) {
    const sorted = [...items].sort((a,b) => b.date.localeCompare(a.date) || b.createdAt-a.createdAt).slice(0,5);
    $("#recentTable").innerHTML = sorted.map(item => transactionRow(item)).join("");
    $("#recentEmpty").classList.toggle("show", sorted.length === 0);
  }
  function sortTransactions(items, mode) {
    const list = [...items];
    switch (mode) {
      case "oldest":
        return list.sort((a,b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
      case "amount-desc":
        return list.sort((a,b) => (Number(b.amount) || 0) - (Number(a.amount) || 0) || b.date.localeCompare(a.date));
      case "amount-asc":
        return list.sort((a,b) => (Number(a.amount) || 0) - (Number(b.amount) || 0) || b.date.localeCompare(a.date));
      case "name-asc":
        return list.sort((a,b) => String(a.title).localeCompare(String(b.title), undefined, { sensitivity: "base" }));
      case "newest":
      default:
        return list.sort((a,b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    }
  }
  function renderTransactions() {
    const query = $("#searchInput").value.trim().toLowerCase();
    const dateVal = $("#dateFilter").value;
    const type = $("#typeFilter").value, category = $("#categoryFilter").value;
    const sortMode = $("#sortSelect")?.value || "newest";
    const filtered = state.transactions.filter(item =>
      (!query || `${item.title} ${item.category} ${item.note||""}`.toLowerCase().includes(query)) &&
      (!dateVal || item.date === dateVal) &&
      (type === "all" || item.type === type) && (category === "all" || item.category === category)
    );
    const items = sortTransactions(filtered, sortMode);
    $("#allTransactionsTable").innerHTML = items.map(item => transactionRow(item,true)).join("");
    $("#transactionEmpty").classList.toggle("show", items.length === 0);
  }
  function renderBudgetPage(items) {
    const budgets = Object.entries(state.budgets);
    const totalBudget = budgets.reduce((sum,[,amount]) => sum + Number(amount),0);
    const totalSpent = items.filter(t=>t.type==="expense").reduce((sum,t)=>sum+Number(t.amount),0);
    const pct = totalBudget ? Math.round(totalSpent/totalBudget*100) : 0;
    $("#budgetPageTotal").innerHTML = `${money(totalBudget)} <span>planned this month</span>`;
    $("#budgetPageCaption").textContent = totalBudget ? `${money(totalBudget-totalSpent)} ${totalBudget>=totalSpent?"remaining":"over budget"} across your categories.` : "Set category limits and keep your goals in sight.";
    $("#budgetPagePercent").textContent = `${pct}%`;
    $("#budgetRing").style.background = `conic-gradient(${pct>100?"#d77b70":"#138064"} ${Math.min(100,pct)*3.6}deg,#e7efea 0deg)`;
    $("#budgetCards").innerHTML = budgets.length ? budgets.map(([category,limit]) => {
      const spent=budgetSpent(category,items), p=budgetProgress(spent,Number(limit)), [symbol,color]=meta(category);
      return `<article class="budget-card"><div class="budget-card-head"><span class="budget-emoji">${symbol}</span><div><strong>${escapeHTML(category)}</strong><small>Monthly spending limit</small></div><button data-budget-delete="${escapeHTML(category)}" title="Remove budget" aria-label="Remove ${escapeHTML(category)} budget">×</button></div><div class="budget-card-numbers"><strong>${money(spent)} <span>spent</span></strong><span>of ${money(limit)}</span></div><div class="mini-progress"><span class="${p>=100?'over':''}" style="width:${p}%;background:${p>=100?'#d77b70':color}"></span></div><div class="budget-card-foot"><span>${money(Math.abs(Number(limit)-spent))} ${spent>Number(limit)?"over":"left"}</span><span>${Math.round(spent/Number(limit)*100)}% used</span></div></article>`;
    }).join("") : `<article class="panel empty-state show"><span>◷</span><strong>No budgets yet.</strong><p>Create a monthly limit for a category to get started.</p><button class="outline-button" id="emptyBudgetBtn">＋ Set your first budget</button></article>`;
    $("#emptyBudgetBtn")?.addEventListener("click",openBudgetModal);
  }
  function renderInsights() {
    const monthTotals = [];
    for (let i=5;i>=0;i--) {
      const d = new Date(today.getFullYear(),today.getMonth()-i,1), key=monthKey(d), sum=totals(selectedTransactions(key));
      monthTotals.push({label:d.toLocaleDateString("en-IN",{month:"short"}),income:sum.income,expense:sum.expense});
    }
    if (state.cashflowChart) state.cashflowChart.destroy();
    state.cashflowChart = new Chart($("#cashflowChart"), {
      type:"bar", data:{labels:monthTotals.map(x=>x.label),datasets:[
        {label:"Income",data:monthTotals.map(x=>x.income),backgroundColor:"#1b8968",borderRadius:5,barThickness:13},
        {label:"Expenses",data:monthTotals.map(x=>x.expense),backgroundColor:"#d8b979",borderRadius:5,barThickness:13}
      ]}, options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{
        x:{grid:{display:false},ticks:{color:"#91a097",font:{size:11}},border:{display:false}},
        y:{grid:{color:"#edf1ee"},ticks:{color:"#a0aaa4",font:{size:11},callback:v=>money(v,true)},border:{display:false}}
      }}
    });
    const current=selectedTransactions(), sum=totals(current), map=expenseByCategory(current), ranked=Object.entries(map).sort((a,b)=>b[1]-a[1]);
    const notes=[];
    if (sum.income===0 && sum.expense===0) notes.push(["✧","Add a few transactions to unlock your personal spending insights."]);
    else {
      if (ranked[0]) notes.push(["↗",`Your highest spending category is <strong>${escapeHTML(ranked[0][0])}</strong> at <strong>${money(ranked[0][1])}</strong> this month.`]);
      if (sum.income>0) notes.push(["◈",`You have kept <strong>${Math.round((sum.income-sum.expense)/sum.income*100)}%</strong> of your recorded income this month.`]);
      const budgetOver=Object.entries(state.budgets).filter(([cat,limit])=>budgetSpent(cat,current)>Number(limit));
      if (budgetOver.length) notes.push(["!",`Your <strong>${escapeHTML(budgetOver.map(x=>x[0]).join(", "))}</strong> budget ${budgetOver.length>1?"limits have":"limit has"} been exceeded. Review these categories.`]);
      else if (Object.keys(state.budgets).length) notes.push(["✓","Your recorded spending is within the category budget limits so far."]);
      notes.push(["◎","Try reviewing recurring purchases to find small opportunities to save."]);
    }
    $("#insightNotes").innerHTML=notes.map(([icon,copy])=>`<div class="insight-note"><span class="note-bullet">${icon}</span><p>${copy}</p></div>`).join("");
    $("#insightCategories").innerHTML=ranked.length?ranked.map(([cat,value])=>`<div class="insight-category-row"><i class="legend-dot" style="background:${meta(cat)[1]}"></i><strong>${escapeHTML(cat)}</strong><span>${money(value)}</span></div>`).join(""):`<p class="empty-inline">No category data for this month yet.</p>`;
  }
  function openTransactionModal(item=null) {
    $("#transactionForm").reset();
    $("#transactionId").value=item?.id||"";
    state.transactionType=item?.type||"expense";
    $$(".type-option").forEach(btn=>btn.classList.toggle("selected",btn.dataset.type===state.transactionType));
    refreshCategoryOptions();
    $("#modalTitle").textContent=item?"Edit transaction":"Add transaction";
    $("#transactionTitle").value=item?.title||"";
    $("#transactionAmount").value=item?.amount||"";
    $("#transactionDate").value=item?.date||dateInputValue();
    $("#transactionCategory").value=item?.category||CATEGORIES[state.transactionType][0];
    $("#transactionNote").value=item?.note||"";
    $("#transactionModal").showModal();
    setTimeout(()=>$("#transactionTitle").focus(),80);
  }
  function openBudgetModal() {
    $("#budgetForm").reset();
    $("#budgetModal").showModal();
  }
  function saveTransaction(event) {
    event.preventDefault();
    const id=$("#transactionId").value || crypto.randomUUID();
    const old=state.transactions.find(t=>t.id===id);
    const amount=Number($("#transactionAmount").value);
    if (!Number.isFinite(amount)||amount<=0) return showToast("Enter an amount greater than zero.");
    const item={id,type:state.transactionType,title:$("#transactionTitle").value.trim(),amount,date:$("#transactionDate").value,category:$("#transactionCategory").value,note:$("#transactionNote").value.trim(),createdAt:old?.createdAt||Date.now()};
    if (!item.title || !item.date) return showToast("Please complete the required fields.");
    if (old) state.transactions=state.transactions.map(t=>t.id===id?item:t); else state.transactions.push(item);
    persist(); $("#transactionModal").close(); render(); showToast(old?"Transaction updated.":"Transaction added.");
  }
  function saveBudget(event) {
    event.preventDefault();
    const category=$("#budgetCategory").value, amount=Number($("#budgetAmount").value);
    if (!Number.isFinite(amount)||amount<=0) return showToast("Enter a valid budget amount.");
    state.budgets[category]=amount; persist(); $("#budgetModal").close(); render(); showToast("Budget saved.");
  }
  function exportCSV() {
    const headers=["Date","Title","Type","Category","Amount","Note"];
    const rows=state.transactions.map(t=>[t.date,t.title,t.type,t.category,t.amount,t.note||""]);
    const csv=[headers,...rows].map(row=>row.map(value=>`"${String(value).replace(/"/g,'""')}"`).join(",")).join("\n");
    downloadFile(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"}),`finora-transactions-${dateInputValue()}.csv`);
    showToast("Your CSV export is ready.");
  }
  function downloadFile(blob,name) {
    const url=URL.createObjectURL(blob), a=document.createElement("a");
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  }
  function exportBackup() {
    const payload={app:"Finora",version:1,exportedAt:new Date().toISOString(),transactions:state.transactions,budgets:state.budgets,currency:state.currency};
    downloadFile(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),`finora-backup-${dateInputValue()}.json`);
    showToast("Backup downloaded.");
  }
  async function importBackup(file) {
    try {
      const data=JSON.parse(await file.text());
      if (!data || !Array.isArray(data.transactions) || typeof data.budgets!=="object") throw new Error("Invalid backup");
      state.transactions=data.transactions;state.budgets=data.budgets||{};state.currency=data.currency||"INR";
      $("#currencySelect").value=state.currency;persist();render();showToast("Backup imported successfully.");
    } catch { showToast("That file doesn't look like a valid Finora backup."); }
  }
  function deleteTransaction(id) {
    const item=state.transactions.find(t=>t.id===id);
    if (!item || !confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    state.transactions=state.transactions.filter(t=>t.id!==id);persist();render();showToast("Transaction deleted.");
  }
  function navigate(section) {
    $$(".page-section").forEach(page=>page.classList.toggle("active-section",page.id===section));
    $$(".nav-link[data-section]").forEach(link=>link.classList.toggle("active",link.dataset.section===section));
    $("#breadcrumbCurrent").textContent=section.charAt(0).toUpperCase()+section.slice(1);
    history.replaceState(null,"",`#${section}`);
    closeSidebar();
    if(section==="insights") renderInsights();
  }
  function closeSidebar() { $("#sidebar").classList.remove("open");$("#mobileOverlay").classList.remove("show"); }
  function initEvents() {
    $$(".nav-link[data-section]").forEach(link=>link.addEventListener("click",e=>{e.preventDefault();navigate(link.dataset.section);}));
    $$("[data-goto]").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.goto)));
    ["topAddBtn","heroAddBtn","transactionAddBtn","emptyAddBtn"].forEach(id=>$("#"+id).addEventListener("click",()=>openTransactionModal()));
    $$(".type-option").forEach(btn=>btn.addEventListener("click",()=>{state.transactionType=btn.dataset.type;$$(".type-option").forEach(b=>b.classList.toggle("selected",b===btn));refreshCategoryOptions();}));
    $("#transactionForm").addEventListener("submit",saveTransaction);
    $("#budgetForm").addEventListener("submit",saveBudget);
    $("#addBudgetBtn").addEventListener("click",openBudgetModal);
    $$("[data-close]").forEach(btn=>btn.addEventListener("click",()=>$("#"+btn.dataset.close).close()));
    $("#monthPicker").value=state.selectedMonth;
    $("#monthPicker").addEventListener("change",e=>{if(e.target.value){state.selectedMonth=e.target.value;render();}});
    ["searchInput","dateFilter","typeFilter","categoryFilter","sortSelect"].forEach(id=>$("#"+id).addEventListener(id==="searchInput"?"input":"change",renderTransactions));
    $("#clearDateBtn").addEventListener("click",()=>{ $("#dateFilter").value=""; renderTransactions(); });
    $("#allTransactionsTable").addEventListener("click",e=>{
      const edit=e.target.closest("[data-edit]"), del=e.target.closest("[data-delete]");
      if(edit){const item=state.transactions.find(t=>t.id===edit.dataset.edit);if(item)openTransactionModal(item);}
      if(del)deleteTransaction(del.dataset.delete);
    });
    $("#budgetCards").addEventListener("click",e=>{
      const btn=e.target.closest("[data-budget-delete]");
      if(btn && confirm(`Remove the ${btn.dataset.budgetDelete} budget?`)){delete state.budgets[btn.dataset.budgetDelete];persist();render();showToast("Budget removed.");}
    });
    $("#exportCsvBtn").addEventListener("click",exportCSV);
    $("#settingsBtn").addEventListener("click",()=>$("#settingsModal").showModal());
    $("#themeBtn").addEventListener("click",()=>{document.body.classList.toggle("dark-mode");persist();showToast("Theme preference saved.");});
    $("#currencySelect").addEventListener("change",e=>{state.currency=e.target.value;persist();render();showToast("Currency updated.");});
    $("#backupBtn").addEventListener("click",exportBackup);
    $("#importFile").addEventListener("change",e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value="";});
    $("#clearDataBtn").addEventListener("click",()=>{if(confirm("Permanently clear all Finora transactions and budgets from this browser?")){state.transactions=[];state.budgets={};persist();render();$("#settingsModal").close();showToast("App data cleared.");}});
    $("#menuBtn").addEventListener("click",()=>{$("#sidebar").classList.add("open");$("#mobileOverlay").classList.add("show");});
    $("#mobileOverlay").addEventListener("click",closeSidebar);
    $("#todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"}).toUpperCase();
    $("#currencySelect").value=state.currency;
    const initial=location.hash.slice(1);
    if(["overview","transactions","budgets","insights"].includes(initial))navigate(initial);
  }
  function init() {
    loadData();populateCategories();initEvents();render();
    if(typeof Chart==="undefined") showToast("Charts need an internet connection to load.");
  }
  document.addEventListener("DOMContentLoaded",init);
})();

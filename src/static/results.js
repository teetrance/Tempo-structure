"use strict";

(function () {
  const root = document.querySelector("#results");
  if (!root) return;

  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const moneyWhole = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const count = new Intl.NumberFormat("en-US");
  const hoursFmt = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function pct(value) {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + "%";
  }

  function monthLabel(iso, partial, through) {
    const date = new Date(iso + "-01T00:00:00");
    const label = date.toLocaleString("en-US", { month: "short", year: "numeric" });
    if (partial && through) {
      const end = new Date(through + "T00:00:00");
      return label + " (through " + end.toLocaleString("en-US", { month: "short", day: "numeric" }) + ")";
    }
    return label;
  }

  function yearLabel(row) {
    if (row.year === 2023) return "2023 (opened Jan 18)";
    if (row.partial) return row.year + " (through Dec 28)";
    return String(row.year);
  }

  function setText(selector, value) {
    const node = root.querySelector(selector);
    if (node) node.textContent = value;
  }

  function renderCards(data) {
    const h = data.headline;
    setText("[data-result=pos-net]", money.format(h.ytdPosNet));
    setText("[data-result=yoy]", pct(h.yoyGrowthPct));
    setText("[data-result=actual-progress]", pct(h.progressPct));
    setText("[data-result=forecast-progress]", pct(h.forecastProgressPct));
    setText("[data-result=forecast-amount]", money.format(h.forecast));
    setText("[data-result=transactions]", count.format(h.transactions));
    setText("[data-result=avg-ticket]", money.format(h.avgTicket));
    setText("[data-result=os-net]", money.format(h.ytdOsNet));
    setText("[data-result=goal]", moneyWhole.format(h.goal));
    const actualBar = root.querySelector("[data-bar=actual]");
    const forecastBar = root.querySelector("[data-bar=forecast]");
    if (actualBar) actualBar.style.width = Math.min(h.progressPct, 100) + "%";
    if (forecastBar) forecastBar.style.width = Math.min(h.forecastProgressPct, 100) + "%";
  }

  function renderAnnual(data) {
    const max = Math.max.apply(null, data.annual.map((row) => row.posNet));
    const chart = root.querySelector("[data-annual-chart]");
    const body = root.querySelector("[data-annual-body]");
    if (!chart || !body) return;
    chart.replaceChildren();
    body.replaceChildren();
    data.annual.forEach((row) => {
      const item = document.createElement("div");
      item.className = "results-bar";
      const label = document.createElement("span");
      label.className = "results-bar-label";
      label.textContent = yearLabel(row);
      const track = document.createElement("span");
      track.className = "results-bar-track";
      const fill = document.createElement("span");
      fill.className = "results-bar-fill";
      fill.style.width = ((row.posNet / max) * 100).toFixed(2) + "%";
      track.append(fill);
      const value = document.createElement("span");
      value.className = "results-bar-value";
      value.textContent = money.format(row.posNet);
      item.append(label, track, value);
      chart.append(item);

      const tr = document.createElement("tr");
      const year = document.createElement("th");
      year.scope = "row";
      year.textContent = yearLabel(row);
      const pos = document.createElement("td");
      pos.textContent = money.format(row.posNet);
      const os = document.createElement("td");
      os.textContent = row.osNet == null ? "Unavailable" : money.format(row.osNet);
      tr.append(year, pos, os);
      body.append(tr);
    });
  }

  function renderMonthly(data) {
    const max = Math.max.apply(null, data.monthly2026.map((row) => row.posNet));
    const chart = root.querySelector("[data-monthly-chart]");
    const body = root.querySelector("[data-monthly-body]");
    if (!chart || !body) return;
    chart.replaceChildren();
    body.replaceChildren();
    data.monthly2026.forEach((row) => {
      const item = document.createElement("div");
      item.className = "results-month" + (row.partial ? " is-partial" : "");
      const fill = document.createElement("span");
      fill.className = "results-month-fill";
      fill.style.height = ((row.posNet / max) * 100).toFixed(2) + "%";
      fill.title = monthLabel(row.month, row.partial, row.through) + ": " + money.format(row.posNet);
      const label = document.createElement("span");
      label.className = "results-month-label";
      label.textContent = new Date(row.month + "-01T00:00:00").toLocaleString("en-US", { month: "short" });
      item.append(fill, label);
      chart.append(item);

      const tr = document.createElement("tr");
      if (row.partial) tr.className = "is-partial";
      const month = document.createElement("th");
      month.scope = "row";
      month.textContent = monthLabel(row.month, row.partial, row.through);
      if (row.partial && row.through) {
        month.title = monthLabel(row.month, row.partial, row.through);
      }
      const cells = [
        money.format(row.posNet),
        money.format(row.cogs),
        pct(row.cogsPct),
        money.format(row.labor),
        pct(row.laborPct),
        pct(row.primeCostPct),
        money.format(row.netCashFlow),
        pct(row.netCashFlowPct),
      ];
      tr.append(month);
      cells.forEach((text, index) => {
        const td = document.createElement("td");
        td.textContent = text;
        if ((index === 6 || index === 7) && row.netCashFlow < 0) td.className = "is-negative";
        tr.append(td);
      });
      const hours = document.createElement("td");
      if (row.laborHours == null) {
        hours.textContent = "Unavailable";
      } else {
        hours.textContent = hoursFmt.format(row.laborHours);
        if (row.laborHoursPartial) {
          hours.append(" ");
          const note = document.createElement("span");
          note.className = "results-flag";
          note.textContent = "incomplete";
          hours.append(note);
        }
      }
      tr.append(hours);
      body.append(tr);
    });
  }

  function renderNotes(data) {
    setText("[data-result=store]", data.store);
    setText("[data-result=through]", formatLongDate(data.dataThrough));
    setText("[data-result=refreshed]", formatLongDate(data.refreshed));
    const list = root.querySelector("[data-footnotes]");
    if (!list) return;
    list.replaceChildren();
    data.footnotes.forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      list.append(item);
    });
  }

  function formatLongDate(iso) {
    return new Date(iso + "T00:00:00").toLocaleString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  fetch("results-data.json")
    .then((response) => {
      if (!response.ok) throw new Error("Results data could not be loaded.");
      return response.json();
    })
    .then((data) => {
      renderCards(data);
      renderAnnual(data);
      renderMonthly(data);
      renderNotes(data);
      root.classList.add("is-ready");
    })
    .catch(() => {
      const status = root.querySelector("[data-results-status]");
      if (status) {
        status.hidden = false;
        status.textContent = "Results could not be loaded. Refresh the page to try again.";
      }
    });
})();

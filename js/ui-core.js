/* Sika — composants d'interface en JavaScript pur. */
(function () {
  "use strict";

  const D = window.Sika.data;
  const esc = D.esc;

  const PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1"/><path d="M3 7v10a2 2 0 0 0 2 2h15V9H5"/><circle cx="16.5" cy="14" r="1.2"/>',
    tag: '<path d="M20 13 13 20l-9-9V4h7l9 9Z"/><circle cx="8.5" cy="8.5" r="1.2"/>',
    budget: '<path d="M4 19V9M10 19V5M16 19v-8M22 19H2"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    debt: '<path d="M7 4h10v16l-2-1.5L13 20l-2-1.5L9 20l-2-1.5L5 20V4Z"/><path d="M9 8h6M9 12h6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    transfer: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    logout: '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M18 12H9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>',
    sparkles: '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15l-1.8-4.2L5.5 9l4.7-1.3L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/>',
    upload: '<path d="M12 21V9m0 0 4 4m-4-4-4 4M4 5h16"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  };

  function icon(name, size) {
    const path = PATHS[name] || PATHS.info;
    const dimension = size || 20;
    return (
      '<svg width="' +
      dimension +
      '" height="' +
      dimension +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      path +
      "</svg>"
    );
  }

  function badge(text, tone) {
    return '<span class="badge ' + (tone || "neutral") + '">' + esc(text) + "</span>";
  }

  function progress(value, max, danger) {
    const ratio = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
    const color = danger || ratio >= 100 ? "var(--danger)" : "var(--green)";
    return (
      '<div class="progress"><span style="width:' +
      ratio +
      "%;background:" +
      color +
      '"></span></div>'
    );
  }

  function empty(title, description) {
    return (
      '<div class="empty"><strong>' +
      esc(title) +
      "</strong>" +
      (description ? "<p>" + esc(description) + "</p>" : "") +
      "</div>"
    );
  }

  function pageHeader(title, description, action) {
    return (
      '<div class="page-header"><div><h1>' +
      esc(title) +
      "</h1>" +
      (description ? "<p>" + esc(description) + "</p>" : "") +
      "</div>" +
      (action || "") +
      "</div>"
    );
  }

  function statCard(label, value, hint, tone, iconName) {
    return (
      '<div class="stat-card ' +
      (tone || "") +
      '"><div class="stat-label"><span>' +
      esc(label) +
      "</span>" +
      (iconName ? icon(iconName, 16) : "") +
      '</div><div class="stat-value">' +
      esc(value) +
      "</div>" +
      (hint ? '<div class="stat-hint">' + esc(hint) + "</div>" : "") +
      "</div>"
    );
  }

  function field(label, control, htmlFor) {
    return (
      '<div class="field">' +
      (label
        ? '<label class="label"' +
          (htmlFor ? ' for="' + htmlFor + '"' : "") +
          ">" +
          esc(label) +
          "</label>"
        : "") +
      control +
      "</div>"
    );
  }

  function input(name, options) {
    const opts = options || {};
    const attrs = [
      'name="' + esc(name) + '"',
      'type="' + (opts.type || "text") + '"',
      'class="input' + (opts.className ? " " + opts.className : "") + '"',
    ];
    if (opts.id) attrs.push('id="' + esc(opts.id) + '"');
    if (opts.value !== undefined && opts.value !== null) {
      attrs.push('value="' + esc(opts.value) + '"');
    }
    if (opts.placeholder) attrs.push('placeholder="' + esc(opts.placeholder) + '"');
    if (opts.required) attrs.push("required");
    if (opts.min !== undefined) attrs.push('min="' + opts.min + '"');
    if (opts.max !== undefined) attrs.push('max="' + opts.max + '"');
    if (opts.minLength) attrs.push('minlength="' + opts.minLength + '"');
    if (opts.maxLength) attrs.push('maxlength="' + opts.maxLength + '"');
    if (opts.inputMode) attrs.push('inputmode="' + opts.inputMode + '"');
    if (opts.pattern) attrs.push('pattern="' + opts.pattern + '"');
    if (opts.autocomplete) attrs.push('autocomplete="' + opts.autocomplete + '"');
    if (opts.ariaLabel) attrs.push('aria-label="' + esc(opts.ariaLabel) + '"');
    if (opts.checked) attrs.push("checked");
    return "<input " + attrs.join(" ") + "/>";
  }

  function select(name, options, config) {
    const opts = config || {};
    const attrs = [
      'name="' + esc(name) + '"',
      'class="select' + (opts.className ? " " + opts.className : "") + '"',
    ];
    if (opts.id) attrs.push('id="' + esc(opts.id) + '"');
    if (opts.required) attrs.push("required");
    const html = [
      "<select " + attrs.join(" ") + ">",
    ];
    if (opts.placeholder) {
      html.push(
        '<option value="" disabled' +
          (opts.value ? "" : " selected") +
          ">" +
          esc(opts.placeholder) +
          "</option>",
      );
    }
    for (const option of options) {
      const selected = String(opts.value) === String(option.value) ? " selected" : "";
      html.push(
        '<option value="' +
          esc(option.value) +
          '"' +
          selected +
          ">" +
          esc(option.label) +
          "</option>",
      );
    }
    html.push("</select>");
    return html.join("");
  }

  function operationList(data, operations, allowDelete) {
    if (!operations.length) {
      return '<p class="muted" style="padding:24px 0;text-align:center;font-size:13px">Aucune opération pour le moment.</p>';
    }
    return (
      '<ul class="list divide">' +
      operations
        .map((operation) => {
          const transfer = operation.type === "transfert";
          const income = operation.type === "revenu";
          const amount = operation.amount;
          const category = D.categoryName(data, operation.categoryId);
          const wallet = D.walletName(data, operation.walletId);
          return (
            '<li class="operation">' +
            '<span class="operation-icon ' +
            (transfer ? "transfer" : income ? "income" : "expense") +
            '">' +
            icon(transfer ? "transfer" : income ? "arrowUp" : "arrowDown", 17) +
            "</span>" +
            '<div class="grow"><div class="operation-label truncate">' +
            esc(operation.label) +
            '</div><div class="operation-meta truncate">' +
            esc(D.formatDate(operation.operationDate)) +
            " · " +
            esc(wallet || "—") +
            (category ? " · " + esc(category) : "") +
            "</div></div>" +
            '<div class="operation-amount">' +
            '<div class="' +
            (transfer ? "muted" : amount >= 0 ? "text-green" : "") +
            '">' +
            (transfer
              ? D.formatAmount(Math.abs(amount))
              : (amount >= 0 ? "+" : "−") +
                D.formatNumber(Math.abs(amount)) +
                ' <span class="tiny muted">FCFA</span>') +
            "</div>" +
            (transfer ? badge("Transfert", "night") : "") +
            "</div>" +
            (allowDelete
              ? '<button type="button" class="btn-icon" data-action="delete-operation" data-id="' +
                operation.id +
                '" aria-label="Supprimer">×</button>'
              : "") +
            "</li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function flowChart(data) {
    const max = Math.max(
      1,
      ...data.map((item) => Math.max(item.income, item.expense)),
    );
    return (
      '<div class="chart">' +
      data
        .map(
          (item) =>
            '<div class="chart-column"><div class="chart-bars">' +
            '<div class="chart-bar income" style="height:' +
            Math.max(2, (item.income / max) * 100) +
            '%" title="Revenus : ' +
            D.formatNumber(item.income) +
            ' FCFA"></div>' +
            '<div class="chart-bar expense" style="height:' +
            Math.max(2, (item.expense / max) * 100) +
            '%" title="Dépenses : ' +
            D.formatNumber(item.expense) +
            ' FCFA"></div>' +
            '</div><div class="chart-label">' +
            esc(D.monthLabel(item.month).split(" ")[0].slice(0, 4)) +
            ".</div></div>",
        )
        .join("") +
      '</div><div class="legend"><span><i style="background:rgba(22,163,106,.85)"></i>Revenus</span><span><i style="background:rgba(224,122,63,.85)"></i>Dépenses</span></div>'
    );
  }

  function horizontalBars(data) {
    if (!data.length) {
      return '<p class="muted small">Aucune donnée sur la période.</p>';
    }
    const max = Math.max(1, ...data.map((item) => item.total));
    return data
      .map(
        (item) =>
          '<div class="hbar"><div class="hbar-head"><span class="truncate">' +
          esc(item.name) +
          '</span><span class="tabular muted">' +
          D.formatNumber(item.total) +
          ' FCFA</span></div><div class="progress"><span style="width:' +
          Math.max(3, (item.total / max) * 100) +
          "%;background:" +
          esc(item.color) +
          '"></span></div></div>',
      )
      .join("");
  }

  function netChart(data) {
    const width = 600;
    const height = 160;
    const padding = 16;
    const max = Math.max(1, ...data.map((item) => Math.abs(item.net)));
    const points = data.map((item, index) => {
      const x =
        padding + (index * (width - padding * 2)) / Math.max(1, data.length - 1);
      const y = height / 2 - (item.net / max) * (height / 2 - padding);
      return [x, y];
    });
    return (
      '<svg class="net-chart" viewBox="0 0 ' +
      width +
      " " +
      height +
      '" role="img" aria-label="Flux net mensuel">' +
      '<line x1="' +
      padding +
      '" y1="' +
      height / 2 +
      '" x2="' +
      (width - padding) +
      '" y2="' +
      height / 2 +
      '" stroke="#E4E9EF" stroke-dasharray="4 4"/>' +
      '<polyline points="' +
      points.map((point) => point[0] + "," + point[1]).join(" ") +
      '" fill="none" stroke="#16A36A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      points
        .map(
          (point) =>
            '<circle cx="' +
            point[0] +
            '" cy="' +
            point[1] +
            '" r="4" fill="#102A43"/>',
        )
        .join("") +
      "</svg>"
    );
  }

  window.Sika = window.Sika || {};
  window.Sika.ui = {
    icon: icon,
    badge: badge,
    progress: progress,
    empty: empty,
    pageHeader: pageHeader,
    statCard: statCard,
    field: field,
    input: input,
    select: select,
    operationList: operationList,
    flowChart: flowChart,
    horizontalBars: horizontalBars,
    netChart: netChart,
  };
})();
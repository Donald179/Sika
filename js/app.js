/* Sika — application HTML/CSS/JS autonome et hors ligne. */
(function () {
  "use strict";

  const D = window.Sika.data;
  const UI = window.Sika.ui;
  const VIEWS = window.Sika.views;
  const esc = D.esc;
  const icon = UI.icon;
  const field = UI.field;
  const input = UI.input;
  const select = UI.select;

  const VALID_VIEWS = [
    "dashboard",
    "operations",
    "wallets",
    "categories",
    "budgets",
    "savings",
    "debts",
    "stats",
    "sika",
    "settings",
    "more",
  ];

  const ui = {
    authMode: "login",
    authError: "",
    authMessage: "",
    draft: {},
    pending2FA: null,
    recoveryCode: null,
    view: "dashboard",
    modal: null,
    menu: false,
    filters: {},
    simulated: "",
    aiAuthorized: false,
    aiLines: [],
    aiError: "",
    twoFactorSetup: null,
    toast: null,
  };

  const app = document.getElementById("app");
  const toastRoot = document.getElementById("toast-root");
  let toastTimer = null;

  function initialView() {
    const hash = window.location.hash.replace(/^#\/?/, "");
    return VALID_VIEWS.includes(hash) ? hash : "dashboard";
  }

  ui.view = initialView();

  function context() {
    const account = D.currentAccount();
    if (!account) return { account: null };
    const spaces = D.accountSpaces(account.id);
    const space = D.currentSpace();
    return {
      account: account,
      spaces: spaces,
      space: space,
      data: space ? D.spaceData(space.id) : null,
      ui: ui,
    };
  }

  function initials(account) {
    const source = (account.fullName || account.email || "S").trim();
    return (
      source
        .split(/[\s@.]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => (part[0] || "").toUpperCase())
        .join("") || "S"
    );
  }

  function navButton(item, current) {
    return (
      '<button class="nav-link ' +
      (current === item[0] ? "active" : "") +
      '" data-action="navigate" data-view="' +
      item[0] +
      '">' +
      icon(item[2], 18) +
      esc(item[1]) +
      "</button>"
    );
  }

  function mobileLink(view, label, iconName, current) {
    return (
      '<button class="bottom-link ' +
      (current === view ? "active" : "") +
      '" data-action="navigate" data-view="' +
      view +
      '">' +
      icon(iconName, 20) +
      esc(label) +
      "</button>"
    );
  }

  function renderShell(ctx) {
    const nav = [
      ["dashboard", "Accueil", "home"],
      ["operations", "Opérations", "list"],
      ["wallets", "Portefeuilles", "wallet"],
      ["categories", "Catégories", "tag"],
      ["budgets", "Budgets", "budget"],
      ["savings", "Épargne", "target"],
      ["debts", "Dettes et créances", "debt"],
      ["stats", "Statistiques", "chart"],
      ["sika", "Sika IA", "sparkles"],
      ["settings", "Réglages", "settings"],
    ];
    const spaceOptions = ctx.spaces
      .map(
        (space) =>
          '<option value="' +
          space.id +
          '"' +
          (ctx.space && ctx.space.id === space.id ? " selected" : "") +
          ">" +
          esc(space.name) +
          " · " +
          esc(D.SPACE_LABELS[space.type]) +
          "</option>",
      )
      .join("");

    return (
      '<div class="topbar"><div class="topbar-inner">' +
      '<button class="brand" data-action="navigate" data-view="dashboard" style="border:0;background:transparent;padding:0">' +
      '<span class="brand-mark">S</span><span class="brand-name">Sika</span></button>' +
      '<select id="space-switcher" class="select space-select" aria-label="Espace financier">' +
      spaceOptions +
      "</select>" +
      '<div style="margin-left:auto;display:flex;align-items:center;gap:10px">' +
      '<span class="status ' +
      (navigator.onLine ? "" : "offline") +
      '"><span class="status-dot"></span>' +
      (navigator.onLine ? "En ligne" : "Hors ligne") +
      '</span><span class="badge green" style="display:none" id="local-badge">Données locales</span>' +
      '<div style="position:relative"><button class="avatar" data-action="toggle-menu" aria-label="Menu du compte">' +
      esc(initials(ctx.account)) +
      "</button>" +
      (ui.menu
        ? '<div class="account-menu"><div class="email">' +
          esc(ctx.account.email) +
          '</div><button class="menu-item" data-action="navigate" data-view="settings">' +
          icon("user", 16) +
          ' Mon profil</button><button class="menu-item" data-action="navigate" data-view="settings">' +
          icon("settings", 16) +
          ' Réglages</button><button class="menu-item danger" data-action="logout">' +
          icon("logout", 16) +
          " Verrouiller</button></div>"
        : "") +
      "</div></div></div></div>" +
      '<div class="layout"><aside class="sidebar"><div class="sidebar-label">' +
      esc(ctx.space ? ctx.space.name + " · " + D.SPACE_LABELS[ctx.space.type] : "Espace") +
      "</div>" +
      nav.map((item) => navButton(item, ui.view)).join("") +
      '<div class="sidebar-card"><div class="row" style="font-weight:700;font-size:13px">' +
      icon("sparkles", 16) +
      ' Sika IA</div><p>Calculs hors ligne. L\'explication de l\'assistant nécessite une connexion.</p><button data-action="navigate" data-view="sika">Ouvrir l\'assistant ' +
      icon("chevronRight", 14) +
      "</button></div></aside>" +
      '<main class="main">' +
      (ctx.space && ctx.data
        ? renderView(ctx)
        : '<div class="card" style="text-align:center;padding:40px"><p style="font-weight:700">Aucun espace financier</p><p class="small muted">Créez un espace dans les réglages pour commencer.</p><button class="btn btn-primary btn-sm" data-action="navigate" data-view="settings">Ouvrir les réglages</button></div>') +
      "</main></div>" +
      '<nav class="bottom-nav">' +
      mobileLink("dashboard", "Accueil", "home", ui.view) +
      mobileLink("operations", "Opérations", "list", ui.view) +
      '<button class="bottom-link" data-action="open-modal" data-modal="operation"><span class="fab">' +
      icon("plus", 24) +
      '</span><span>Ajouter</span></button>' +
      mobileLink("wallets", "Comptes", "wallet", ui.view) +
      mobileLink("more", "Plus", "more", ui.view) +
      "</nav>" +
      renderModal(ctx)
    );
  }

  function renderView(ctx) {
    switch (ui.view) {
      case "operations":
        return VIEWS.renderOperations(ctx);
      case "wallets":
        return VIEWS.renderWallets(ctx);
      case "categories":
        return VIEWS.renderCategories(ctx);
      case "budgets":
        return VIEWS.renderBudgets(ctx);
      case "savings":
        return VIEWS.renderSavings(ctx);
      case "debts":
        return VIEWS.renderDebts(ctx);
      case "stats":
        return VIEWS.renderStats(ctx);
      case "sika":
        return VIEWS.renderSika(ctx);
      case "settings":
        return VIEWS.renderSettings(ctx);
      case "more":
        return VIEWS.renderMore(ctx);
      default:
        return VIEWS.renderDashboard(ctx);
    }
  }

  function renderModal(ctx) {
    if (ui.recoveryCode) {
      return (
        '<div class="modal-overlay"><div class="modal"><div class="modal-header"><h2>Votre code de récupération local</h2></div>' +
        '<p class="small muted">Ce code est le seul moyen de réinitialiser votre mot de passe hors ligne. Notez-le ou imprimez-le maintenant : il ne sera plus affiché.</p>' +
        '<div class="recovery-code">' +
        esc(ui.recoveryCode) +
        '</div><div class="form-actions"><button class="btn btn-ghost btn-sm" data-action="copy-recovery">' +
        icon("copy", 15) +
        ' Copier</button><button class="btn btn-ghost btn-sm" data-action="print">Imprimer</button>' +
        '<button class="btn btn-green btn-sm" style="margin-left:auto" data-action="close-recovery">' +
        icon("check", 15) +
        " J'ai conservé mon code</button></div></div></div>"
      );
    }
    if (!ui.modal) return "";
    const type = ui.modal.type;
    let title = "";
    let body = "";

    if (type === "operation") {
      title = "Nouvelle opération";
      body =
        '<form data-form="operation" class="stack">' +
        '<div class="form-grid two">' +
        field("Type", select("type", [
          { value: "depense", label: "Dépense" },
          { value: "revenu", label: "Revenu" },
        ], { value: "depense" })) +
        field("Montant (FCFA)", input("amount", { inputMode: "numeric", required: true, placeholder: "25000", className: "tabular" })) +
        field("Libellé", input("label", { required: true, placeholder: "Courses du marché" })) +
        field("Date", input("operationDate", { type: "date", required: true, value: D.todayISO() })) +
        field("Portefeuille", select("walletId", ctx.data.wallets.map((wallet) => ({ value: wallet.id, label: wallet.name })), { placeholder: "Choisir…", required: true })) +
        field("Catégorie", select("categoryId", ctx.data.categories.map((category) => ({ value: category.id, label: category.name + " · " + (category.kind === "revenu" ? "revenu" : "dépense") })), { placeholder: "Sans catégorie" })) +
        '</div>' +
        field("Note (facultatif)", input("note", { placeholder: "Précision utile" })) +
        '<input type="hidden" name="idempotencyKey" value="' +
        esc(ui.modal.key) +
        '"/><button class="btn btn-green btn-block" type="submit">Enregistrer l\'opération</button></form>';
    } else if (type === "wallet") {
      const wallet = ui.modal.id
        ? ctx.data.wallets.find((item) => item.id === ui.modal.id)
        : null;
      title = wallet ? "Modifier le portefeuille" : "Nouveau portefeuille";
      body =
        '<form data-form="wallet" class="stack">' +
        (wallet ? '<input type="hidden" name="id" value="' + wallet.id + '"/>' : "") +
        '<div class="form-grid two">' +
        field("Nom", input("name", { required: true, value: wallet ? wallet.name : "", placeholder: "Caisse boutique" })) +
        field("Type", select("kind", Object.keys(D.WALLET_LABELS).map((key) => ({ value: key, label: D.WALLET_LABELS[key] })), { value: wallet ? wallet.kind : "especes" })) +
        field("Solde initial (FCFA)", input("initialBalance", { inputMode: "numeric", value: wallet ? wallet.initialBalance : 0, className: "tabular" })) +
        "</div>" +
        '<button class="btn btn-green btn-block" type="submit">' +
        (wallet ? "Enregistrer" : "Créer le portefeuille") +
        "</button></form>";
    } else if (type === "transfer") {
      title = "Transfert entre portefeuilles";
      body =
        '<p class="small muted">Le transfert est atomique : la trésorerie totale reste inchangée et il ne compte ni en revenu ni en dépense.</p>' +
        '<form data-form="transfer" class="stack mt-3"><div class="form-grid two">' +
        field("Depuis", select("fromWalletId", ctx.data.wallets.map((wallet) => ({ value: wallet.id, label: wallet.name })), { placeholder: "Choisir…", required: true })) +
        field("Vers", select("toWalletId", ctx.data.wallets.map((wallet) => ({ value: wallet.id, label: wallet.name })), { placeholder: "Choisir…", required: true })) +
        field("Montant (FCFA)", input("amount", { inputMode: "numeric", required: true, placeholder: "50000", className: "tabular" })) +
        field("Date", input("operationDate", { type: "date", required: true, value: D.todayISO() })) +
        "</div>" +
        field("Libellé", input("label", { placeholder: "Transfert" })) +
        '<input type="hidden" name="idempotencyKey" value="' +
        esc(ui.modal.key) +
        '"/><button class="btn btn-green btn-block" type="submit">Effectuer le transfert</button></form>';
    } else if (type === "category") {
      title = "Nouvelle catégorie";
      body =
        '<form data-form="category" class="stack"><div class="form-grid two">' +
        field("Nom", input("name", { required: true, placeholder: "Alimentation" })) +
        field("Type", select("kind", [
          { value: "depense", label: "Dépense" },
          { value: "revenu", label: "Revenu" },
        ], { value: "depense" })) +
        field("Couleur", input("color", { type: "color", value: "#102A43", className: "color-input" })) +
        '<div class="stack" style="justify-content:end"><label class="check"><input type="checkbox" name="isEssential"/> Besoin essentiel</label><label class="check"><input type="checkbox" name="isFixed"/> Charge fixe</label></div>' +
        '</div><button class="btn btn-green btn-block" type="submit">Créer la catégorie</button></form>';
    } else if (type === "budget") {
      title = "Nouveau budget";
      body =
        '<form data-form="budget" class="stack"><div class="form-grid two">' +
        field("Catégorie", select("categoryId", ctx.data.categories.filter((category) => category.kind === "depense").map((category) => ({ value: category.id, label: category.name })), { placeholder: "Toutes les dépenses" })) +
        field("Montant mensuel (FCFA)", input("amount", { inputMode: "numeric", required: true, placeholder: "150000", className: "tabular" })) +
        field("Mois (si non récurrent)", input("month", { type: "month", value: D.currentMonth() })) +
        '<label class="check" style="align-self:end;padding-bottom:10px"><input type="checkbox" name="recurring" checked/> Budget récurrent chaque mois</label>' +
        '</div><button class="btn btn-green btn-block" type="submit">Enregistrer le budget</button></form>';
    } else if (type === "goal") {
      title = "Nouvel objectif";
      body =
        '<form data-form="goal" class="stack"><div class="form-grid two">' +
        field("Nom du projet", input("name", { required: true, placeholder: "Fonds de sécurité" })) +
        field("Montant cible (FCFA)", input("targetAmount", { inputMode: "numeric", required: true, placeholder: "500000", className: "tabular" })) +
        field("Portefeuille associé (facultatif)", select("walletId", ctx.data.wallets.map((wallet) => ({ value: wallet.id, label: wallet.name })), { placeholder: "Aucun" })) +
        field("Échéance (facultatif)", input("deadline", { type: "date" })) +
        '</div><button class="btn btn-green btn-block" type="submit">Créer l\'objectif</button></form>';
    } else if (type === "debt") {
      title = "Nouvelle dette ou créance";
      body =
        '<form data-form="debt" class="stack"><div class="form-grid two">' +
        field("Sens", select("direction", [
          { value: "dette", label: "Je dois (dette)" },
          { value: "creance", label: "On me doit (créance)" },
        ], { value: "dette" })) +
        field("Personne", input("personName", { required: true, placeholder: "Nom du contact" })) +
        field("Libellé", input("label", { required: true, placeholder: "Prêt familial" })) +
        field("Montant (FCFA)", input("principalAmount", { inputMode: "numeric", required: true, placeholder: "100000", className: "tabular" })) +
        field("Échéance (facultatif)", input("dueDate", { type: "date" })) +
        '</div><button class="btn btn-green btn-block" type="submit">Enregistrer</button></form>';
    } else {
      return "";
    }

    return (
      '<div class="modal-overlay" data-action="overlay-close"><div class="modal" role="dialog" aria-modal="true"><div class="modal-header"><h2>' +
      esc(title) +
      '</h2><button class="close-button" data-action="close-modal" aria-label="Fermer">' +
      icon("x", 17) +
      "</button></div>" +
      body +
      "</div></div>"
    );
  }

  function renderToast() {
    if (!ui.toast) {
      toastRoot.innerHTML = "";
      return;
    }
    toastRoot.innerHTML =
      '<div class="toast ' +
      (ui.toast.tone === "error" ? "error" : "") +
      '" role="status">' +
      esc(ui.toast.message) +
      "</div>";
  }

  function render() {
    const ctx = context();
    document.title =
      ctx.account && ctx.space
        ? "Sika — " + ctx.space.name
        : "Sika — Gestion financière hors ligne";
    app.innerHTML = ctx.account ? renderShell(ctx) : VIEWS.renderAuth(ui);
    renderToast();
    const localBadge = document.getElementById("local-badge");
    if (localBadge && window.innerWidth >= 1024) localBadge.style.display = "inline-flex";
  }

  function notify(message, tone) {
    ui.toast = { message: message, tone: tone || "success" };
    renderToast();
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      ui.toast = null;
      renderToast();
    }, 4200);
  }

  function commit(message) {
    render();
    if (message) notify(message);
  }

  function navigate(view) {
    if (!VALID_VIEWS.includes(view)) return;
    ui.view = view;
    ui.menu = false;
    if (window.location.hash !== "#" + view) {
      window.location.hash = view;
    } else {
      render();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openModal(type, id) {
    ui.modal = { type: type, id: id || null, key: D.uid() };
    render();
  }

  function closeModal() {
    ui.modal = null;
    render();
  }

  function formObject(form) {
    const data = new FormData(form);
    const result = {};
    for (const [key, value] of data.entries()) result[key] = value;
    return result;
  }

  function currentSikaResult() {
    const ctx = context();
    const override =
      ui.simulated && ui.simulated.trim()
        ? Math.max(0, D.parseAmount(ui.simulated))
        : undefined;
    return D.sikaSnapshot(ctx.data, ctx.account, override).result;
  }

  async function handleSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const type = form.dataset.form;
    if (!type) return;
    event.preventDefault();
    const values = formObject(form);

    try {
      if (type === "login") {
        const result = await D.login(values.email, values.password);
        ui.authError = "";
        ui.authMessage = "";
        if (result.status === "2fa") {
          ui.pending2FA = result.account.id;
          ui.authMode = "twofactor";
          render();
        } else {
          ui.view = "dashboard";
          window.location.hash = "dashboard";
          commit("Bienvenue dans Sika.");
        }
      } else if (type === "register1") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(values.email || "").trim())) {
          throw new Error("Adresse e-mail invalide.");
        }
        if (String(values.password || "").length < 8) {
          throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
        }
        ui.draft = {
          email: values.email,
          password: values.password,
          fullName: values.fullName,
          lifeSituation: ui.draft.lifeSituation || "celibataire",
          childrenCount: ui.draft.childrenCount || 0,
        };
        ui.authMode = "register2";
        ui.authError = "";
        render();
      } else if (type === "register2") {
        const result = await D.registerAccount({
          email: ui.draft.email,
          password: ui.draft.password,
          fullName: ui.draft.fullName,
          lifeSituation: values.lifeSituation,
          childrenCount: values.childrenCount,
        });
        ui.recoveryCode = result.recoveryCode;
        ui.authMode = "login";
        ui.authError = "";
        ui.view = "dashboard";
        window.location.hash = "dashboard";
        render();
      } else if (type === "twofactor") {
        await D.verifyTwoFactor(ui.pending2FA, values.code);
        ui.pending2FA = null;
        ui.authError = "";
        ui.view = "dashboard";
        window.location.hash = "dashboard";
        commit("Connexion réussie.");
      } else if (type === "recovery") {
        await D.resetPassword(values.email, values.recoveryCode, values.password);
        ui.authMode = "login";
        ui.authError = "";
        ui.authMessage = "Mot de passe réinitialisé. Vous pouvez vous connecter.";
        render();
      } else if (type === "operation") {
        D.addOperation({
          type: values.type,
          walletId: values.walletId,
          categoryId: values.categoryId || null,
          amount: D.parseAmount(values.amount),
          label: values.label,
          note: values.note,
          operationDate: values.operationDate,
          idempotencyKey: values.idempotencyKey,
        });
        ui.modal = null;
        commit("Opération enregistrée sur cet appareil.");
      } else if (type === "wallet") {
        if (values.id) {
          D.updateWallet(values.id, {
            name: values.name,
            kind: values.kind,
            initialBalance: D.parseAmount(values.initialBalance),
          });
        } else {
          D.addWallet({
            name: values.name,
            kind: values.kind,
            initialBalance: D.parseAmount(values.initialBalance),
          });
        }
        ui.modal = null;
        commit(values.id ? "Portefeuille mis à jour." : "Portefeuille créé localement.");
      } else if (type === "transfer") {
        D.addTransfer({
          fromWalletId: values.fromWalletId,
          toWalletId: values.toWalletId,
          amount: D.parseAmount(values.amount),
          label: values.label,
          operationDate: values.operationDate,
          idempotencyKey: values.idempotencyKey,
        });
        ui.modal = null;
        commit("Transfert effectué localement.");
      } else if (type === "category") {
        D.addCategory({
          name: values.name,
          kind: values.kind,
          color: values.color,
          isFixed: values.isFixed === "on",
          isEssential: values.isEssential === "on",
        });
        ui.modal = null;
        commit("Catégorie créée localement.");
      } else if (type === "budget") {
        D.addBudget({
          categoryId: values.categoryId || null,
          amount: D.parseAmount(values.amount),
          month: values.recurring === "on" ? null : values.month,
        });
        ui.modal = null;
        commit("Budget enregistré localement.");
      } else if (type === "goal") {
        D.addGoal({
          name: values.name,
          targetAmount: D.parseAmount(values.targetAmount),
          walletId: values.walletId || null,
          deadline: values.deadline || null,
        });
        ui.modal = null;
        commit("Objectif créé localement.");
      } else if (type === "contribution") {
        D.contributeGoal({
          goalId: values.goalId,
          amount: D.parseAmount(values.amount),
          contributionDate: values.contributionDate,
        });
        commit("Contribution ajoutée localement.");
      } else if (type === "debt") {
        D.addDebt({
          direction: values.direction,
          personName: values.personName,
          label: values.label,
          principalAmount: D.parseAmount(values.principalAmount),
          dueDate: values.dueDate || null,
        });
        ui.modal = null;
        commit("Enregistré localement.");
      } else if (type === "repayment") {
        D.repayDebt({
          debtId: values.debtId,
          amount: D.parseAmount(values.amount),
          repaymentDate: values.repaymentDate,
        });
        commit("Remboursement enregistré localement.");
      } else if (type === "profile") {
        D.updateProfile({
          fullName: values.fullName,
          lifeSituation: values.lifeSituation,
          childrenCount: values.childrenCount,
        });
        commit("Profil enregistré sur cet appareil.");
      } else if (type === "password") {
        await D.changePassword(values.current, values.next);
        commit("Mot de passe local mis à jour.");
      } else if (type === "create-space") {
        D.createSpace(values.name, values.type);
        commit("Espace créé localement.");
      } else if (type === "edit-space") {
        D.updateSpace(values.id, values.name, values.type);
        commit("Espace mis à jour.");
      } else if (type === "enable-2fa") {
        await D.enableTwoFactor(values.code);
        ui.twoFactorSetup = null;
        commit("Double authentification activée.");
      } else if (type === "filters") {
        ui.filters = {
          query: values.query || "",
          type: values.type || "",
          walletId: values.walletId || "",
          categoryId: values.categoryId || "",
          month: values.month || "",
        };
        render();
      } else if (type === "simulator") {
        ui.simulated = values.simulated || "";
        ui.aiAuthorized = false;
        ui.aiLines = [];
        render();
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "Une erreur est survenue.", "error");
    }
  }

  async function handleClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    const id = target.dataset.id;

    if (action === "overlay-close") {
      if (event.target !== target) return;
      closeModal();
      return;
    }
    if (action === "navigate") {
      navigate(target.dataset.view);
    } else if (action === "auth-mode") {
      ui.authMode = target.dataset.mode;
      ui.authError = "";
      ui.authMessage = "";
      render();
    } else if (action === "open-modal") {
      openModal(target.dataset.modal, id);
    } else if (action === "close-modal") {
      closeModal();
    } else if (action === "toggle-menu") {
      ui.menu = !ui.menu;
      render();
    } else if (action === "logout") {
      D.logout();
      ui.menu = false;
      ui.view = "dashboard";
      window.location.hash = "";
      render();
    } else if (action === "select-space") {
      D.setCurrentSpace(id);
      commit("Espace ouvert.");
    } else if (action === "delete-operation") {
      if (window.confirm("Supprimer cette opération ?")) {
        D.deleteOperation(id);
        commit("Opération supprimée.");
      }
    } else if (action === "toggle-wallet") {
      D.toggleWallet(id);
      commit("Portefeuille mis à jour.");
    } else if (action === "delete-wallet") {
      if (window.confirm("Supprimer ce portefeuille et ses opérations ?")) {
        D.deleteWallet(id);
        commit("Portefeuille supprimé.");
      }
    } else if (action === "delete-category") {
      if (window.confirm("Supprimer cette catégorie ?")) {
        D.deleteCategory(id);
        commit("Catégorie supprimée.");
      }
    } else if (action === "delete-budget") {
      if (window.confirm("Supprimer ce budget ?")) {
        D.deleteBudget(id);
        commit("Budget supprimé.");
      }
    } else if (action === "delete-goal") {
      if (window.confirm("Supprimer cet objectif et ses contributions ?")) {
        D.deleteGoal(id);
        commit("Objectif supprimé.");
      }
    } else if (action === "delete-debt") {
      if (window.confirm("Supprimer cet élément et ses remboursements ?")) {
        D.deleteDebt(id);
        commit("Supprimé.");
      }
    } else if (action === "delete-space") {
      if (window.confirm("Supprimer cet espace et toutes ses données locales ?")) {
        try {
          D.deleteSpace(id);
          commit("Espace supprimé.");
        } catch (error) {
          notify(error.message, "error");
        }
      }
    } else if (action === "delete-account") {
      if (
        window.confirm(
          "Supprimer définitivement ce compte local et toutes ses données ?",
        )
      ) {
        D.deleteAccount();
        ui.view = "dashboard";
        ui.menu = false;
        window.location.hash = "";
        commit("Compte local supprimé.");
      }
    } else if (action === "reset-filters") {
      ui.filters = {};
      render();
    } else if (action === "reset-simulation") {
      ui.simulated = "";
      ui.aiAuthorized = false;
      ui.aiLines = [];
      render();
    } else if (action === "prepare-2fa") {
      try {
        ui.twoFactorSetup = D.prepareTwoFactor();
        render();
      } catch (error) {
        notify(error.message, "error");
      }
    } else if (action === "disable-2fa") {
      D.disableTwoFactor();
      ui.twoFactorSetup = null;
      commit("Double authentification désactivée.");
    } else if (action === "export") {
      try {
        const payload = D.exportAccount();
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download =
          "sika-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        notify("Sauvegarde exportée.");
      } catch (error) {
        notify(error.message, "error");
      }
    } else if (action === "import") {
      const fileInput = document.getElementById("import-file");
      if (fileInput) fileInput.click();
    } else if (action === "persist-storage") {
      if (!navigator.storage || !navigator.storage.persist) {
        notify("Stockage persistant non pris en charge.", "error");
        return;
      }
      const granted = await navigator.storage.persist();
      notify(
        granted
          ? "Stockage persistant activé."
          : "Le navigateur n'a pas accordé le stockage persistant.",
        granted ? "success" : "error",
      );
    } else if (action === "copy-recovery") {
      try {
        await navigator.clipboard.writeText(ui.recoveryCode || "");
        notify("Code copié.");
      } catch (error) {
        notify("Copie impossible : sélectionnez le code manuellement.", "error");
      }
    } else if (action === "print") {
      window.print();
    } else if (action === "close-recovery") {
      ui.recoveryCode = null;
      render();
    } else if (action === "ai-explain") {
      if (!navigator.onLine) {
        ui.aiError =
          "L'assistant nécessite une connexion Internet. Les calculs restent disponibles hors ligne.";
        render();
        return;
      }
      ui.aiError = "";
      const result = currentSikaResult();
      try {
        let lines = null;
        if (window.location.protocol === "http:" || window.location.protocol === "https:") {
          const response = await fetch("../api/sika-ia/expliquer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ result: result }),
          });
          if (response.ok) {
            const payload = await response.json();
            if (payload.lines) lines = payload.lines;
          }
        }
        if (!lines) lines = D.explainResult(result);
        ui.aiLines = lines;
        ui.aiAuthorized = true;
        render();
      } catch (error) {
        ui.aiLines = D.explainResult(result);
        ui.aiAuthorized = true;
        render();
      }
    } else if (action === "ai-revoke") {
      ui.aiAuthorized = false;
      ui.aiLines = [];
      ui.aiError = "";
      render();
    }
  }

  function handleChange(event) {
    if (event.target.id === "space-switcher") {
      D.setCurrentSpace(event.target.value);
      render();
      return;
    }
    if (event.target.id === "import-file") {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          D.importAccount(JSON.parse(String(reader.result)));
          ui.view = "dashboard";
          ui.menu = false;
          window.location.hash = "dashboard";
          commit("Sauvegarde restaurée sur cet appareil.");
        } catch (error) {
          notify(error.message || "Fichier invalide.", "error");
        }
      };
      reader.readAsText(file);
      event.target.value = "";
    }
  }

  document.addEventListener("submit", handleSubmit);
  document.addEventListener("click", handleClick);
  document.addEventListener("change", handleChange);
  window.addEventListener("hashchange", () => {
    ui.view = initialView();
    ui.menu = false;
    render();
  });
  window.addEventListener("online", render);
  window.addEventListener("offline", render);
  window.addEventListener("resize", () => {
    const badge = document.getElementById("local-badge");
    if (badge) badge.style.display = window.innerWidth >= 1024 ? "inline-flex" : "none";
  });

  render();

  if (
    "serviceWorker" in navigator &&
    (window.location.protocol === "http:" || window.location.protocol === "https:")
  ) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => undefined);
    });
  }
})();
/* Sika — rendu des écrans. */
(function () {
  "use strict";

  const D = window.Sika.data;
  const UI = window.Sika.ui;
  const esc = D.esc;
  const icon = UI.icon;
  const field = UI.field;
  const input = UI.input;
  const select = UI.select;

  function walletOptions(data, selected, placeholder) {
    return select(
      "walletId",
      data.wallets.map((wallet) => ({ value: wallet.id, label: wallet.name })),
      { value: selected || "", placeholder: placeholder || "Choisir…", required: true },
    );
  }

  function categoryOptions(data, kind, selected, emptyLabel) {
    return select(
      "categoryId",
      data.categories
        .filter((category) => !kind || category.kind === kind)
        .map((category) => ({ value: category.id, label: category.name })),
      { value: selected || "", placeholder: emptyLabel || "Sans catégorie" },
    );
  }

  function renderAuth(ui) {
    let content = "";
    if (ui.authMode === "login") {
      content =
        '<h1>Connexion locale</h1><p>Ouvrez votre espace financier sur cet appareil.</p>' +
        (ui.authError ? '<div class="alert error">' + esc(ui.authError) + "</div>" : "") +
        (ui.authMessage ? '<div class="alert success">' + esc(ui.authMessage) + "</div>" : "") +
        '<form data-form="login" class="stack mt-4">' +
        field("Adresse e-mail", input("email", { type: "email", required: true, autocomplete: "email", placeholder: "vous@exemple.com" }), "login-email") +
        field("Mot de passe", input("password", { type: "password", required: true, autocomplete: "current-password", placeholder: "••••••••" })) +
        '<button class="btn btn-primary btn-block" type="submit">Se connecter</button>' +
        "</form>" +
        '<button type="button" class="link-button muted-link mt-4 btn-block" data-action="auth-mode" data-mode="recovery">Mot de passe oublié ? Utiliser le code de récupération</button>' +
        '<p class="auth-footer">Pas encore de compte local ? <button type="button" class="link-button" data-action="auth-mode" data-mode="register1">Créer un compte</button></p>';
    } else if (ui.authMode === "register1") {
      const draft = ui.draft || {};
      content =
        '<p class="tiny text-green" style="font-weight:700;text-transform:uppercase;letter-spacing:.08em">Étape 1 sur 2 · Compte local</p>' +
        '<h1>Créer votre compte</h1><p>Le compte sera enregistré dans ce navigateur, sur cet appareil.</p>' +
        (ui.authError ? '<div class="alert error">' + esc(ui.authError) + "</div>" : "") +
        '<form data-form="register1" class="stack mt-4">' +
        field("Nom complet (facultatif)", input("fullName", { value: draft.fullName || "", autocomplete: "name", placeholder: "Awa Diallo" })) +
        field("Adresse e-mail", input("email", { type: "email", required: true, value: draft.email || "", autocomplete: "email", placeholder: "vous@exemple.com" })) +
        field("Mot de passe", input("password", { type: "password", required: true, minLength: 8, autocomplete: "new-password", placeholder: "8 caractères minimum" })) +
        '<button class="btn btn-primary btn-block" type="submit">Suivant</button>' +
        "</form>" +
        '<button type="button" class="link-button muted-link mt-4 btn-block" data-action="auth-mode" data-mode="login">Retour à la connexion</button>';
    } else if (ui.authMode === "register2") {
      const draft = ui.draft || {};
      content =
        '<p class="tiny text-green" style="font-weight:700;text-transform:uppercase;letter-spacing:.08em">Étape 2 sur 2 · Foyer</p>' +
        '<h1>Votre situation de vie</h1><p>Ces informations restent locales et servent au calcul du budget minimum.</p>' +
        (ui.authError ? '<div class="alert error">' + esc(ui.authError) + "</div>" : "") +
        '<form data-form="register2" class="stack mt-4">' +
        field("Situation de vie", select("lifeSituation", [
          { value: "celibataire", label: "Célibataire" },
          { value: "marie", label: "Marié(e)" },
          { value: "divorce", label: "Divorcé(e)" },
        ], { value: draft.lifeSituation || "celibataire" })) +
        field("Nombre d'enfants à charge", input("childrenCount", { type: "number", min: 0, max: 20, value: draft.childrenCount || 0 })) +
        '<button class="btn btn-green btn-block" type="submit">Créer mon compte sur cet appareil</button>' +
        '<button class="btn btn-ghost btn-block" type="button" data-action="auth-mode" data-mode="register1">Retour</button>' +
        "</form>";
    } else if (ui.authMode === "twofactor") {
      content =
        '<h1>Double authentification</h1><p>Saisissez le code à 6 chiffres de votre application d\'authentification. Cette vérification fonctionne hors ligne.</p>' +
        (ui.authError ? '<div class="alert error">' + esc(ui.authError) + "</div>" : "") +
        '<form data-form="twofactor" class="stack mt-4">' +
        field("Code d'authentification", input("code", { inputMode: "numeric", pattern: "[0-9]{6}", maxLength: 6, required: true, placeholder: "123456", className: "tabular" })) +
        '<button class="btn btn-primary btn-block" type="submit">Valider</button>' +
        "</form>" +
        '<button type="button" class="link-button muted-link mt-4 btn-block" data-action="auth-mode" data-mode="login">Retour à la connexion</button>';
    } else {
      content =
        '<h1>Récupération locale</h1><p>Utilisez le code de récupération affiché à la création du compte. Aucune connexion n\'est requise.</p>' +
        (ui.authError ? '<div class="alert error">' + esc(ui.authError) + "</div>" : "") +
        '<form data-form="recovery" class="stack mt-4">' +
        field("Adresse e-mail", input("email", { type: "email", required: true })) +
        field("Code de récupération", input("recoveryCode", { required: true, placeholder: "SIKA-XXXX-XXXX-XXXX" })) +
        field("Nouveau mot de passe", input("password", { type: "password", required: true, minLength: 8, autocomplete: "new-password" })) +
        '<button class="btn btn-primary btn-block" type="submit">Réinitialiser hors ligne</button>' +
        "</form>" +
        '<button type="button" class="link-button muted-link mt-4 btn-block" data-action="auth-mode" data-mode="login">Retour à la connexion</button>';
    }

    return (
      '<main class="auth-page"><div class="auth-box">' +
      '<div class="row" style="justify-content:center;margin-bottom:22px"><span class="brand-mark lg">S</span><span class="brand-name" style="font-size:22px">Sika</span></div>' +
      '<div class="card auth-card">' +
      '<div class="notice mb-3"><strong>100 % hors ligne.</strong> Votre compte et vos données sont enregistrés uniquement sur cet appareil. Aucune inscription serveur n\'est nécessaire.</div>' +
      content +
      '</div><p class="auth-footer">' +
      icon("shield", 14) +
      " Données locales · FCFA (XOF) · Gratuit en V1</p>" +
      '<p class="auth-footer">' +
      icon("sparkles", 14) +
      " Seule l'explication Sika IA nécessite Internet</p>" +
      "</div></main>"
    );
  }

  function renderDashboard(ctx) {
    const D2 = D;
    const data = ctx.data;
    const month = D2.currentMonth();
    const balances = D2.walletBalances(data);
    const totals = D2.monthTotals(data, month);
    const start = D2.startBalance(data, month);
    const flow = D2.monthlyFlow(data, D2.lastMonths(6));
    const recent = D2.searchOperations(data, {}).slice(0, 6);
    const budgets = D2.activeBudgets(data, month);
    const netSix = flow.reduce((sum, item) => sum + item.net, 0);
    const firstName = ctx.account.fullName
      ? ctx.account.fullName.split(" ")[0]
      : "";

    const walletList = balances.length
      ? '<ul class="list">' +
        balances
          .map(
            (wallet) =>
              '<li class="row-between" style="padding:6px 0"><div class="grow"><div class="truncate" style="font-size:13px;font-weight:600">' +
              esc(wallet.name) +
              (wallet.archived ? ' <span class="tiny muted">(archivé)</span>' : "") +
              '</div><div class="tiny muted">' +
              esc(D2.WALLET_LABELS[wallet.kind]) +
              '</div></div><div class="tabular" style="font-size:13px;font-weight:700">' +
              D2.formatAmount(wallet.balance) +
              "</div></li>",
          )
          .join("") +
        "</ul>"
      : UI.empty("Aucun portefeuille");

    const budgetList = budgets.length
      ? '<div class="stack">' +
        budgets
          .map((budget) => {
            const ratio = budget.amount > 0 ? budget.spent / budget.amount : 0;
            return (
              '<div><div class="row-between tiny"><span class="truncate" style="font-weight:600">' +
              esc(budget.categoryName) +
              '</span><span class="tabular muted">' +
              D2.formatAmount(budget.spent) +
              " / " +
              D2.formatAmount(budget.amount) +
              '</span></div><div class="mt-1">' +
              UI.progress(budget.spent, budget.amount) +
              '</div><p class="tiny muted mt-1">' +
              (ratio > 1
                ? "Dépassement de " + D2.formatAmount(budget.spent - budget.amount)
                : "Reste " + D2.formatAmount(Math.max(0, budget.amount - budget.spent))) +
              "</p></div>"
            );
          })
          .join("") +
        "</div>"
      : UI.empty("Aucun budget", "Créez un budget mensuel pour suivre vos dépenses.");

    return (
      UI.pageHeader(
        "Bonjour" + (firstName ? ", " + firstName : ""),
        ctx.space.name + " · " + D2.monthLabel(month) + " · données locales",
        '<button class="btn btn-green btn-sm" data-action="navigate" data-view="sika">' +
          icon("sparkles", 16) +
          " Analyser avec Sika IA</button>",
      ) +
      '<div class="grid grid-5">' +
      UI.statCard("Trésorerie totale", D2.formatAmount(D2.totalBalance(data)), "Tous portefeuilles", "", "wallet") +
      UI.statCard("Solde de début", D2.formatAmount(start), "Au 1er du mois", "muted") +
      UI.statCard("Revenus du mois", D2.formatAmount(totals.income), "", "green", "arrowUp") +
      UI.statCard("Dépenses du mois", D2.formatAmount(totals.expense), "", "red", "arrowDown") +
      UI.statCard("Variation / résultat", D2.formatAmount(totals.net), "Revenus − dépenses", totals.net >= 0 ? "green" : "red") +
      '</div><div class="grid grid-3 mt-5"><div class="card span-2">' +
      '<div class="row-between mb-3"><div><h2 style="font-size:14px;margin:0">Flux net sur six mois</h2><p class="tiny muted" style="margin:3px 0 0">Résultat cumulé : ' +
      D2.formatAmount(netSix) +
      "</p></div>" +
      UI.badge(netSix >= 0 ? "Excédent" : "Déficit", netSix >= 0 ? "green" : "red") +
      "</div>" +
      UI.flowChart(flow) +
      '</div><div class="card"><div class="row-between mb-3"><h2 style="font-size:14px;margin:0">Portefeuilles</h2><button class="link-button tiny" data-action="navigate" data-view="wallets">Gérer</button></div>' +
      walletList +
      '<button class="btn btn-ghost btn-sm btn-block mt-4" data-action="navigate" data-view="wallets">' +
      icon("transfer", 15) +
      " Faire un transfert</button></div></div>" +
      '<div class="grid grid-3 mt-5"><div class="card span-2"><div class="row-between mb-2"><h2 style="font-size:14px;margin:0">Dernières opérations</h2><button class="link-button tiny" data-action="navigate" data-view="operations">Tout voir</button></div>' +
      UI.operationList(data, recent, false) +
      '</div><div class="card"><div class="row-between mb-3"><h2 style="font-size:14px;margin:0">Budgets actifs</h2><button class="link-button tiny" data-action="navigate" data-view="budgets">Gérer</button></div>' +
      budgetList +
      '<button class="btn btn-ghost btn-sm btn-block mt-4" data-action="open-modal" data-modal="operation">' +
      icon("plus", 15) +
      " Ajouter une opération</button></div></div>"
    );
  }

  function renderOperations(ctx) {
    const data = ctx.data;
    const filters = ctx.ui.filters || {};
    const operations = D.searchOperations(data, filters);
    const walletFilter = select(
      "walletId",
      data.wallets.map((wallet) => ({ value: wallet.id, label: wallet.name })),
      { value: filters.walletId || "", placeholder: "Tous" },
    );
    const categoryFilter = select(
      "categoryId",
      data.categories.map((category) => ({ value: category.id, label: category.name })),
      { value: filters.categoryId || "", placeholder: "Toutes" },
    );
    return (
      UI.pageHeader(
        "Opérations",
        "Recherche et filtres fonctionnent sans connexion.",
        '<button class="btn btn-green btn-sm" data-action="open-modal" data-modal="operation">' +
          icon("plus", 16) +
          " Ajouter</button>",
      ) +
      '<div class="card mb-4"><form data-form="filters"><div class="form-grid two">' +
      '<div class="field"><label class="label">Recherche</label><div style="position:relative">' +
      '<span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--night-muted)">' +
      icon("search", 15) +
      '</span><input class="input" style="padding-left:34px" name="query" value="' +
      esc(filters.query || "") +
      '" placeholder="Libellé ou note"/></div></div>' +
      field("Type", select("type", [
        { value: "revenu", label: "Revenus" },
        { value: "depense", label: "Dépenses" },
        { value: "transfert", label: "Transferts" },
      ], { value: filters.type || "", placeholder: "Tous" })) +
      field("Portefeuille", walletFilter) +
      field("Catégorie", categoryFilter) +
      field("Mois", input("month", { type: "month", value: filters.month || "" })) +
      '</div><div class="form-actions mt-3"><button class="btn btn-primary btn-sm" type="submit">Filtrer</button><button class="btn btn-ghost btn-sm" type="button" data-action="reset-filters">Réinitialiser</button></div></form></div>' +
      '<div class="card"><h2 style="font-size:14px;margin:0 0 8px">' +
      operations.length +
      " opération" +
      (operations.length > 1 ? "s" : "") +
      "</h2>" +
      UI.operationList(data, operations, true) +
      "</div>"
    );
  }

  function renderWallets(ctx) {
    const data = ctx.data;
    const balances = D.walletBalances(data);
    const cards = balances.length
      ? '<div class="grid grid-3">' +
        balances
          .map(
            (wallet) =>
              '<div class="card ' +
              (wallet.archived ? 'style="opacity:.6"' : "") +
              '"><div class="row-between"><div class="row"><span class="operation-icon transfer">' +
              icon("wallet", 19) +
              '</span><div><div style="font-size:13px;font-weight:700">' +
              esc(wallet.name) +
              '</div><div class="tiny muted">' +
              esc(D.WALLET_LABELS[wallet.kind]) +
              "</div></div></div>" +
              (wallet.archived ? UI.badge("Archivé", "neutral") : "") +
              '</div><div class="tabular mt-4" style="font-size:21px;font-weight:700">' +
              D.formatAmount(wallet.balance) +
              '</div><div class="tiny muted mt-1">Solde initial : ' +
              D.formatAmount(wallet.initialBalance) +
              '</div><div class="actions">' +
              '<button class="btn btn-ghost btn-sm" data-action="open-modal" data-modal="wallet" data-id="' +
              wallet.id +
              '">Modifier</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="toggle-wallet" data-id="' +
              wallet.id +
              '">' +
              (wallet.archived ? "Réactiver" : "Archiver") +
              "</button>" +
              '<button class="btn btn-danger btn-sm" data-action="delete-wallet" data-id="' +
              wallet.id +
              '">Supprimer</button>' +
              "</div></div>",
          )
          .join("") +
        "</div>"
      : UI.empty("Aucun portefeuille", "Créez votre premier portefeuille pour commencer.");

    return (
      UI.pageHeader(
        "Portefeuilles",
        "Trésorerie locale : " + D.formatAmount(D.totalBalance(data)),
        '<div class="row"><button class="btn btn-ghost btn-sm" data-action="open-modal" data-modal="wallet">' +
          icon("plus", 15) +
          ' Portefeuille</button><button class="btn btn-green btn-sm" data-action="open-modal" data-modal="transfer">' +
          icon("transfer", 15) +
          " Transfert</button></div>",
      ) + cards
    );
  }

  function renderCategories(ctx) {
    const data = ctx.data;
    const column = (title, categories) =>
      '<div class="card"><h2 style="font-size:14px;margin:0 0 10px">' +
      title +
      "</h2>" +
      (categories.length
        ? '<ul class="list divide">' +
          categories
            .map(
              (category) =>
                '<li class="row" style="padding:11px 0"><span style="width:12px;height:12px;border-radius:50%;flex-shrink:0;background:' +
                esc(category.color) +
                '"></span><div class="grow"><div style="font-size:13px;font-weight:600">' +
                esc(category.name) +
                '</div><div class="mt-1">' +
                (category.isEssential ? UI.badge("Essentiel", "green") : "") +
                " " +
                (category.isFixed ? UI.badge("Fixe", "night") : "") +
                '</div></div><button class="btn-icon" data-action="delete-category" data-id="' +
                category.id +
                '" aria-label="Supprimer">×</button></li>',
            )
            .join("") +
          "</ul>"
        : UI.empty("Aucune catégorie")) +
      "</div>";
    const sort = (a, b) => a.name.localeCompare(b.name);
    return (
      UI.pageHeader(
        "Catégories",
        "Les catégories essentielles et fixes alimentent le calcul local de Sika IA.",
        '<button class="btn btn-green btn-sm" data-action="open-modal" data-modal="category">' +
          icon("plus", 16) +
          " Nouvelle</button>",
      ) +
      '<div class="grid grid-2">' +
      column(
        "Revenus",
        data.categories.filter((category) => category.kind === "revenu").sort(sort),
      ) +
      column(
        "Dépenses",
        data.categories.filter((category) => category.kind === "depense").sort(sort),
      ) +
      "</div>"
    );
  }

  function renderBudgets(ctx) {
    const data = ctx.data;
    const month = D.currentMonth();
    const budgets = D.activeBudgets(data, month);
    const cards = budgets.length
      ? '<div class="grid grid-3">' +
        budgets
          .map((budget) => {
            const ratio = budget.amount > 0 ? budget.spent / budget.amount : 0;
            const over = budget.spent > budget.amount;
            return (
              '<div class="card"><div class="row-between"><div><div style="font-size:13px;font-weight:700">' +
              esc(budget.categoryName) +
              '</div><div class="tiny muted">' +
              (budget.month ? esc(D.monthLabel(budget.month)) : "Récurrent chaque mois") +
              "</div></div>" +
              UI.badge(over ? "Dépassé" : ratio > 0.8 ? "Attention" : "Maîtrisé", over ? "red" : ratio > 0.8 ? "amber" : "green") +
              '</div><div class="tabular mt-4" style="font-size:18px;font-weight:700">' +
              D.formatAmount(budget.spent) +
              ' <span class="small muted" style="font-weight:400">/ ' +
              D.formatAmount(budget.amount) +
              '</span></div><div class="mt-3">' +
              UI.progress(budget.spent, budget.amount) +
              '</div><p class="tiny muted mt-2">' +
              (over
                ? "Dépassement de " + D.formatAmount(budget.spent - budget.amount)
                : "Reste " + D.formatAmount(budget.amount - budget.spent)) +
              '</p><button class="btn btn-danger btn-sm mt-3" data-action="delete-budget" data-id="' +
              budget.id +
              '">Supprimer</button></div>'
            );
          })
          .join("") +
        "</div>"
      : UI.empty("Aucun budget actif", "Créez un budget par catégorie ou un budget global.");
    return (
      UI.pageHeader(
        "Budgets",
        "Suivi des budgets de " + D.monthLabel(month) + ".",
        '<button class="btn btn-green btn-sm" data-action="open-modal" data-modal="budget">' +
          icon("plus", 16) +
          " Nouveau</button>",
      ) + cards
    );
  }

  function renderSavings(ctx) {
    const goals = D.goalProgress(ctx.data);
    const cards = goals.length
      ? '<div class="grid grid-3">' +
        goals
          .map((goal) => {
            const ratio = goal.targetAmount > 0 ? goal.saved / goal.targetAmount : 0;
            const reached = goal.saved >= goal.targetAmount;
            return (
              '<div class="card"><div class="row-between"><span class="operation-icon income">' +
              icon("target", 19) +
              "</span>" +
              (reached ? UI.badge("Atteint", "green") : UI.badge(Math.round(ratio * 100) + " %", "night")) +
              '</div><div class="mt-3" style="font-size:13px;font-weight:700">' +
              esc(goal.name) +
              '</div><div class="tiny muted">' +
              (goal.walletName ? "Portefeuille : " + esc(goal.walletName) : "Sans portefeuille associé") +
              (goal.deadline ? " · Échéance : " + esc(D.formatDate(goal.deadline)) : "") +
              '</div><div class="tabular mt-3" style="font-size:18px;font-weight:700">' +
              D.formatAmount(goal.saved) +
              ' <span class="small muted" style="font-weight:400">/ ' +
              D.formatAmount(goal.targetAmount) +
              '</span></div><div class="mt-3">' +
              UI.progress(goal.saved, goal.targetAmount) +
              '</div><p class="tiny muted mt-2">' +
              (reached ? "Objectif atteint." : "Reste " + D.formatAmount(goal.targetAmount - goal.saved)) +
              '</p><form data-form="contribution" class="stack mt-3"><input type="hidden" name="goalId" value="' +
              goal.id +
              '"/><div class="grid grid-2">' +
              input("amount", { inputMode: "numeric", required: true, placeholder: "Montant", ariaLabel: "Montant de la contribution", className: "tabular" }) +
              input("contributionDate", { type: "date", required: true, value: D.todayISO(), ariaLabel: "Date de la contribution" }) +
              '</div><button class="btn btn-green btn-sm btn-block" type="submit">Ajouter une contribution</button></form>' +
              '<button class="btn btn-danger btn-sm btn-block mt-2" data-action="delete-goal" data-id="' +
              goal.id +
              '">Supprimer</button></div>'
            );
          })
          .join("") +
        "</div>"
      : UI.empty("Aucun objectif d'épargne", "Créez un objectif pour suivre vos contributions.");
    return (
      UI.pageHeader(
        "Objectifs d'épargne",
        "Suivez vos projets, même sans connexion.",
        '<button class="btn btn-green btn-sm" data-action="open-modal" data-modal="goal">' +
          icon("plus", 16) +
          " Nouvel objectif</button>",
      ) + cards
    );
  }

  function debtColumn(title, emptyLabel, debts) {
    return (
      '<div class="card"><h2 class="row" style="font-size:14px;margin:0 0 12px">' +
      icon("debt", 17) +
      esc(title) +
      "</h2>" +
      (debts.length
        ? '<div class="stack">' +
          debts
            .map(
              (debt) =>
                '<div style="border:1px solid var(--border);border-radius:16px;padding:14px"><div class="row-between"><div><div style="font-size:13px;font-weight:700">' +
                esc(debt.label) +
                '</div><div class="tiny muted">' +
                esc(debt.personName) +
                (debt.dueDate ? " · Échéance : " + esc(D.formatDate(debt.dueDate)) : "") +
                "</div></div>" +
                UI.badge(debt.status === "soldee" ? "Soldée" : "Ouverte", debt.status === "soldee" ? "green" : "amber") +
                '</div><div class="tabular mt-3" style="font-size:16px;font-weight:700">' +
                D.formatAmount(debt.remaining) +
                ' <span class="tiny muted" style="font-weight:400">restants sur ' +
                D.formatAmount(debt.principalAmount) +
                '</span></div><div class="mt-2">' +
                UI.progress(debt.repaid, debt.principalAmount) +
                '</div><form data-form="repayment" class="stack mt-3"><input type="hidden" name="debtId" value="' +
                debt.id +
                '"/><div class="grid grid-2">' +
                input("amount", { inputMode: "numeric", required: true, placeholder: "Remboursement", ariaLabel: "Montant du remboursement", className: "tabular" }) +
                input("repaymentDate", { type: "date", required: true, value: D.todayISO(), ariaLabel: "Date du remboursement" }) +
                '</div><button class="btn btn-ghost btn-sm btn-block" type="submit">Enregistrer un remboursement</button></form>' +
                '<button class="btn btn-danger btn-sm btn-block mt-2" data-action="delete-debt" data-id="' +
                debt.id +
                '">Supprimer</button></div>',
            )
            .join("") +
          "</div>"
        : UI.empty(emptyLabel)) +
      "</div>"
    );
  }

  function renderDebts(ctx) {
    const debts = D.debtProgress(ctx.data);
    return (
      UI.pageHeader(
        "Dettes et créances",
        "Suivez les remboursements, même hors ligne.",
        '<button class="btn btn-green btn-sm" data-action="open-modal" data-modal="debt">' +
          icon("plus", 16) +
          " Nouvelle</button>",
      ) +
      '<div class="grid grid-2">' +
      debtColumn("Je dois", "Aucune dette", debts.filter((debt) => debt.direction === "dette")) +
      debtColumn("On me doit", "Aucune créance", debts.filter((debt) => debt.direction === "creance")) +
      "</div>"
    );
  }

  function renderStats(ctx) {
    const data = ctx.data;
    const month = D.currentMonth();
    const flow = D.monthlyFlow(data, D.lastMonths(12));
    const totals = D.monthTotals(data, month);
    const expenses = D.categoryTotals(data, month, "depense");
    const incomes = D.categoryTotals(data, month, "revenu");
    const yearIncome = flow.reduce((sum, item) => sum + item.income, 0);
    const yearExpense = flow.reduce((sum, item) => sum + item.expense, 0);
    return (
      UI.pageHeader("Statistiques", "Analyse locale de " + ctx.space.name + " · " + D.monthLabel(month)) +
      '<div class="grid grid-4">' +
      UI.statCard("Revenus du mois", D.formatAmount(totals.income), "", "green") +
      UI.statCard("Dépenses du mois", D.formatAmount(totals.expense), "", "red") +
      UI.statCard("Revenus sur 12 mois", D.formatAmount(yearIncome), "", "muted") +
      UI.statCard("Dépenses sur 12 mois", D.formatAmount(yearExpense), "", "muted") +
      '</div><div class="grid grid-3 mt-5"><div class="card span-2"><h2 style="font-size:14px;margin:0 0 14px">Revenus et dépenses sur 6 mois</h2>' +
      UI.flowChart(flow.slice(-6)) +
      '</div><div class="card"><h2 style="font-size:14px;margin:0">Flux net mensuel</h2><p class="tiny muted">Revenus − dépenses, transferts exclus.</p>' +
      UI.netChart(flow) +
      '<div class="grid grid-2 mt-2">' +
      flow
        .slice(-4)
        .map(
          (item) =>
            '<div class="row-between tiny"><span>' +
            esc(D.monthLabel(item.month).split(" ")[0]) +
            '</span><span class="' +
            (item.net >= 0 ? "text-green" : "text-red") +
            '">' +
            D.formatAmount(item.net) +
            "</span></div>",
        )
        .join("") +
      '</div></div></div><div class="grid grid-2 mt-5"><div class="card"><h2 style="font-size:14px;margin:0 0 14px">Dépenses par catégorie · ' +
      esc(D.monthLabel(month)) +
      "</h2>" +
      UI.horizontalBars(expenses) +
      '</div><div class="card"><h2 style="font-size:14px;margin:0 0 14px">Revenus par catégorie · ' +
      esc(D.monthLabel(month)) +
      "</h2>" +
      UI.horizontalBars(incomes) +
      "</div></div>"
    );
  }

  function renderSika(ctx) {
    const data = ctx.data;
    const online = navigator.onLine;
    const override = ctx.ui.simulated && ctx.ui.simulated.trim()
      ? Math.max(0, D.parseAmount(ctx.ui.simulated))
      : undefined;
    const snapshot = D.sikaSnapshot(data, ctx.account, override);
    const result = snapshot.result;
    const month = D.currentMonth();
    const budgets = D.activeBudgets(data, month);
    const overruns = budgets.filter((budget) => budget.spent > budget.amount);

    const distribution = result.distribution
      .map((line) => {
        const max = Math.max(1, ...result.distribution.map((item) => item.amount));
        const color =
          line.key === "epargne"
            ? "var(--green)"
            : line.key === "marge"
              ? "#3B82C4"
              : "var(--night)";
        return (
          '<div><div class="row-between small"><span style="font-weight:600">' +
          esc(line.label) +
          '</span><span class="tabular" style="font-weight:700">' +
          D.formatAmount(line.amount) +
          '</span></div><div class="progress mt-1"><span style="width:' +
          Math.max(2, (line.amount / max) * 100) +
          "%;background:" +
          color +
          '"></span></div><p class="tiny muted mt-1">' +
          esc(line.description) +
          "</p></div>"
        );
      })
      .join("");

    let assistant = "";
    if (ctx.ui.aiError) {
      assistant += '<div class="alert error mt-3">' + esc(ctx.ui.aiError) + "</div>";
    }
    if (!ctx.ui.aiAuthorized) {
      assistant +=
        '<button class="btn btn-primary mt-4" data-action="ai-explain"' +
        (online ? "" : " disabled") +
        ">" +
        icon("sparkles", 16) +
        (online ? " J'autorise l'explication en ligne" : " Connexion requise pour l'assistant") +
        "</button>";
    } else {
      assistant +=
        '<div class="notice mt-4"><strong>Explication autorisée</strong><ul style="margin:10px 0 0;padding-left:18px">' +
        ctx.ui.aiLines.map((line) => "<li>" + esc(line) + "</li>").join("") +
        '</ul><button class="link-button muted-link mt-3" data-action="ai-revoke">Retirer l\'autorisation</button></div>';
    }

    return (
      (result.deficit > 0
        ? '<div class="alert error">Déficit de ' +
          D.formatAmount(result.deficit) +
          " : les priorités du foyer dépassent le revenu analysé. Aucune épargne n'est inventée.</div>"
        : "") +
      UI.pageHeader("Sika IA", "Calculs locaux vérifiables, sans règle automatique 50/30/20.", UI.badge("Espace : " + ctx.space.name, "night")) +
      '<div class="grid grid-4">' +
      UI.statCard("Revenu analysé", D.formatAmount(result.analysedIncome), "Moyenne sur " + result.monthsConsidered + " mois", "green", "sparkles") +
      UI.statCard("Budget minimum nécessaire", D.formatAmount(result.minimumBudget), "Foyer et opérations réelles") +
      UI.statCard("Charges fixes", D.formatAmount(result.fixedCharges), "", "muted") +
      UI.statCard("Disponible", D.formatAmount(result.available), "Après charges fixes et dettes", result.available >= 0 ? "" : "red") +
      UI.statCard("Épargne recommandée", D.formatAmount(result.recommendedSavings), "", result.deficit > 0 ? "muted" : "green") +
      UI.statCard("Marge libre", D.formatAmount(result.freeMargin), "", "muted") +
      UI.statCard("Obligations de dettes", D.formatAmount(result.obligations), "", "muted") +
      UI.statCard("Déficit", D.formatAmount(result.deficit), "", result.deficit > 0 ? "red" : "muted") +
      '</div><div class="grid grid-3 mt-5"><div class="card span-2"><h2 style="font-size:14px;margin:0">Répartition proposée</h2><p class="tiny muted">Besoins essentiels et obligations d\'abord, épargne ensuite, loisirs en dernier.</p><div class="stack mt-4">' +
      distribution +
      '</div></div><div class="card"><h2 style="font-size:14px;margin:0">Simulateur de revenus</h2><p class="tiny muted">Testez un revenu mensuel sans modifier vos données locales.</p>' +
      '<form data-form="simulator" class="stack mt-3">' +
      field("Revenu mensuel simulé (FCFA)", input("simulated", { inputMode: "numeric", value: ctx.ui.simulated || "", placeholder: String(result.analysedIncome), className: "tabular" })) +
      '<button class="btn btn-green btn-block" type="submit">Simuler</button>' +
      (override !== undefined
        ? '<button class="btn btn-ghost btn-block" type="button" data-action="reset-simulation">Revenir aux données réelles</button><div class="notice warning">Simulation active : revenu analysé remplacé par ' +
          D.formatAmount(override) +
          ".</div>"
        : "") +
      '</form><div class="mt-4" style="border-radius:16px;background:var(--bg);padding:14px"><p class="row tiny" style="font-weight:700;margin:0">' +
      icon("info", 14) +
      ' Hypothèses vérifiables</p><ul class="tiny muted" style="margin:8px 0 0;padding-left:16px"><li>1er adulte : ' +
      D.formatNumber(D.ASSUMPTIONS.firstAdult) +
      " FCFA</li><li>Adulte supplémentaire : " +
      D.formatNumber(D.ASSUMPTIONS.additionalAdult) +
      " FCFA</li><li>Enfant à charge : " +
      D.formatNumber(D.ASSUMPTIONS.child) +
      " FCFA</li><li>Foyer retenu : " +
      snapshot.adults +
      " adulte(s), " +
      snapshot.children +
      " enfant(s)</li><li>Épargne : 25 % du reste après priorités, arrondi à 100 FCFA</li></ul></div></div></div>" +
      '<div class="grid grid-2 mt-5"><div class="card"><h2 style="font-size:14px;margin:0 0 12px">Dépassements de budget · ' +
      esc(D.monthLabel(month)) +
      "</h2>" +
      (overruns.length
        ? '<div class="stack">' +
          overruns
            .map(
              (budget) =>
                '<div><div class="row-between small"><span style="font-weight:600">' +
                esc(budget.categoryName) +
                "</span>" +
                UI.badge("+" + D.formatAmount(budget.spent - budget.amount), "red") +
                '</div><div class="mt-1">' +
                UI.progress(budget.spent, budget.amount, true) +
                '</div><p class="tiny muted mt-1">Dépensé ' +
                D.formatAmount(budget.spent) +
                " sur " +
                D.formatAmount(budget.amount) +
                ".</p></div>",
            )
            .join("") +
          "</div>"
        : UI.empty("Aucun dépassement", "Vos budgets actifs sont respectés ce mois-ci.")) +
      '</div><div class="card"><h2 class="row" style="font-size:14px;margin:0">' +
      icon("shield", 16) +
      " Assistant Sika IA " +
      UI.badge(online ? "En ligne" : "Hors ligne", online ? "green" : "neutral") +
      '</h2><p class="small muted mt-2">L\'assistant explique les chiffres déjà calculés. Il ne crée, ne modifie et ne supprime aucune opération. Cette explication est la seule fonction qui nécessite une connexion.</p>' +
      assistant +
      "</div></div>"
    );
  }

  function renderSettings(ctx) {
    const account = ctx.account;
    const spaces = ctx.spaces;
    const twoFactor = ctx.ui.twoFactorSetup;
    const spaceCards = spaces
      .map(
        (space) =>
          '<div style="border:1px solid var(--border);border-radius:16px;padding:14px">' +
          '<div class="row-between mb-2">' +
          (ctx.space && ctx.space.id === space.id ? UI.badge("Actif", "green") : "<span></span>") +
          '<button class="link-button tiny" data-action="select-space" data-id="' +
          space.id +
          '">Ouvrir</button></div>' +
          '<form data-form="edit-space" class="stack"><input type="hidden" name="id" value="' +
          space.id +
          '"/>' +
          field("Nom", input("name", { value: space.name, required: true })) +
          field("Type", select("type", [
            { value: "personnel", label: "Personnel" },
            { value: "professionnel", label: "Professionnel" },
            { value: "mixte", label: "Mixte" },
          ], { value: space.type })) +
          '<button class="btn btn-primary btn-sm" type="submit">Enregistrer</button></form>' +
          '<button class="btn btn-danger btn-sm mt-2" data-action="delete-space" data-id="' +
          space.id +
          '">Supprimer l\'espace</button></div>',
      )
      .join("");

    let twoFactorBlock = "";
    if (account.twoFactorEnabled) {
      twoFactorBlock =
        '<p class="row small" style="font-weight:700">' +
        icon("shield", 16) +
        " Double authentification " +
        UI.badge("Active", "green") +
        '</p><button class="btn btn-danger btn-sm mt-3" data-action="disable-2fa">Désactiver la 2FA</button>';
    } else if (twoFactor) {
      twoFactorBlock =
        '<p class="row small" style="font-weight:700">' +
        icon("shield", 16) +
        " Double authentification</p>" +
        '<p class="tiny muted mt-2">Ajoutez ce secret dans votre application d\'authentification, puis confirmez avec un code.</p>' +
        '<div class="code-block mt-2">' +
        esc(twoFactor.secret) +
        '</div><p class="tiny muted mt-2" style="overflow-wrap:anywhere">' +
        esc(twoFactor.url) +
        '</p><form data-form="enable-2fa" class="stack mt-3">' +
        field("Code à 6 chiffres", input("code", { inputMode: "numeric", maxLength: 6, required: true, placeholder: "123456", className: "tabular" })) +
        '<button class="btn btn-green btn-sm" type="submit">Activer</button></form>';
    } else {
      twoFactorBlock =
        '<p class="row small" style="font-weight:700">' +
        icon("shield", 16) +
        " Double authentification " +
        UI.badge("Inactive", "neutral") +
        '</p><p class="tiny muted mt-1">Codes TOTP vérifiés localement, sans serveur.</p><button class="btn btn-ghost btn-sm mt-3" data-action="prepare-2fa">Configurer la double authentification</button>';
    }

    return (
      UI.pageHeader("Réglages", "Compte local, sécurité et sauvegarde sur cet appareil.") +
      '<div class="card soft mb-4"><p class="row" style="font-weight:700;color:var(--green-dark);margin:0">' +
      icon("shield", 17) +
      ' Stockage 100 % local</p><p class="small mt-2" style="margin-bottom:0">Vos données sont dans ce navigateur, isolées par compte et par espace. Elles ne sont ni envoyées ni synchronisées avec un serveur. Exportez régulièrement une sauvegarde : vider les données du navigateur efface Sika.</p>' +
      '<div class="actions"><button class="btn btn-ghost btn-sm" data-action="persist-storage">Activer le stockage persistant</button><span id="storage-status"></span></div></div>' +
      '<div class="grid grid-2"><div class="card"><h2 style="font-size:14px;margin:0">Profil et foyer</h2><p class="tiny muted">' +
      esc(account.email) +
      '</p><form data-form="profile" class="stack mt-3">' +
      field("Nom complet", input("fullName", { value: account.fullName || "" })) +
      '<div class="form-grid two">' +
      field("Situation de vie", select("lifeSituation", [
        { value: "celibataire", label: "Célibataire" },
        { value: "marie", label: "Marié(e)" },
        { value: "divorce", label: "Divorcé(e)" },
      ], { value: account.lifeSituation })) +
      field("Enfants à charge", input("childrenCount", { type: "number", min: 0, max: 20, value: account.childrenCount })) +
      '</div><button class="btn btn-primary" type="submit">Enregistrer le profil</button></form></div>' +
      '<div class="card"><h2 style="font-size:14px;margin:0">Sécurité locale</h2><p class="tiny muted">Mot de passe haché localement. La récupération se fait avec votre code local, sans e-mail.</p>' +
      '<form data-form="password" class="stack mt-3">' +
      field("Mot de passe actuel", input("current", { type: "password", required: true, autocomplete: "current-password" })) +
      field("Nouveau mot de passe", input("next", { type: "password", required: true, minLength: 8, autocomplete: "new-password" })) +
      '<button class="btn btn-ghost" type="submit">Changer le mot de passe</button></form>' +
      '<div class="mt-4" style="border-top:1px solid var(--border);padding-top:16px">' +
      twoFactorBlock +
      '</div><div class="mt-4" style="border-top:1px solid var(--border);padding-top:16px"><button class="btn btn-ghost btn-sm" data-action="logout">' +
      icon("logout", 15) +
      " Verrouiller / se déconnecter</button></div></div></div>" +
      '<div class="card mt-5"><h2 style="font-size:14px;margin:0">Espaces financiers</h2><p class="tiny muted">Les données sont isolées par espace et ne sont jamais mélangées.</p><div class="grid grid-2 mt-4">' +
      spaceCards +
      '<div style="border:1px dashed var(--border);border-radius:16px;padding:14px"><p style="font-size:13px;font-weight:700;margin:0">Nouvel espace</p><form data-form="create-space" class="stack mt-3">' +
      field("Nom", input("name", { required: true, placeholder: "Activité professionnelle" })) +
      field("Type", select("type", [
        { value: "personnel", label: "Personnel" },
        { value: "professionnel", label: "Professionnel" },
        { value: "mixte", label: "Mixte" },
      ], { value: "professionnel" })) +
      '<button class="btn btn-green btn-sm" type="submit">Créer l\'espace</button></form></div></div></div>' +
      '<div class="card mt-5"><h2 class="row" style="font-size:14px;margin:0">' +
      icon("copy", 16) +
      ' Sauvegarde et restauration</h2><p class="tiny muted mt-2">Le fichier contient votre compte local et toutes ses données. Conservez-le dans un endroit sûr pour le restaurer sur ce PC ou votre Android.</p><div class="actions"><button class="btn btn-green btn-sm" data-action="export">' +
      icon("download", 15) +
      ' Exporter la sauvegarde</button><button class="btn btn-ghost btn-sm" data-action="import">' +
      icon("upload", 15) +
      ' Importer une sauvegarde</button><input id="import-file" type="file" accept="application/json" class="hidden"/></div></div>' +
      '<div class="card danger-zone mt-5"><h2 style="font-size:14px;margin:0;color:var(--danger)">Zone sensible</h2><p class="tiny muted mt-1">La suppression efface définitivement le compte local et toutes ses données de cet appareil.</p><button class="btn btn-danger btn-sm mt-3" data-action="delete-account">Supprimer mon compte local</button></div>'
    );
  }

  function renderMore() {
    const links = [
      ["sika", "Sika IA", "Budget minimum, simulation et explications en ligne", "sparkles"],
      ["budgets", "Budgets", "Suivi des budgets par période", "budget"],
      ["savings", "Épargne", "Objectifs et contributions", "target"],
      ["debts", "Dettes et créances", "Remboursements et soldes restants", "debt"],
      ["categories", "Catégories", "Revenus, dépenses, charges fixes", "tag"],
      ["stats", "Statistiques", "Tendances et répartitions", "chart"],
      ["wallets", "Portefeuilles", "Comptes et transferts", "wallet"],
      ["settings", "Réglages", "Profil, sécurité et sauvegarde", "settings"],
    ];
    return (
      UI.pageHeader("Plus", "Toutes les rubriques de Sika, disponibles hors ligne.") +
      '<div class="grid grid-2">' +
      links
        .map(
          (link) =>
            '<button class="more-link" data-action="navigate" data-view="' +
            link[0] +
            '"><span class="more-icon">' +
            icon(link[3], 19) +
            '</span><span class="more-text"><strong>' +
            esc(link[1]) +
            "</strong><small>" +
            esc(link[2]) +
            '</small></span>' +
            icon("chevronRight", 16) +
            "</button>",
        )
        .join("") +
      "</div>"
    );
  }

  window.Sika = window.Sika || {};
  window.Sika.views = {
    renderAuth: renderAuth,
    renderDashboard: renderDashboard,
    renderOperations: renderOperations,
    renderWallets: renderWallets,
    renderCategories: renderCategories,
    renderBudgets: renderBudgets,
    renderSavings: renderSavings,
    renderDebts: renderDebts,
    renderStats: renderStats,
    renderSika: renderSika,
    renderSettings: renderSettings,
    renderMore: renderMore,
  };
})();
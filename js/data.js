/* Sika — couche données 100 % locale. Aucune dépendance. */
(function () {
  "use strict";

  const DB_KEY = "sika-html-db-v1";
  const SESSION_KEY = "sika-html-session-v1";
  const SPACE_KEY = "sika-html-spaces-v1";

  const DEFAULT_CATEGORIES = [
    ["Salaire", "revenu", "#16A36A", false, false],
    ["Ventes", "revenu", "#16A36A", false, false],
    ["Autres revenus", "revenu", "#2E7D5B", false, false],
    ["Alimentation", "depense", "#E07A3F", false, true],
    ["Transport", "depense", "#3B82C4", false, true],
    ["Logement", "depense", "#102A43", true, true],
    ["Santé", "depense", "#C44545", false, true],
    ["Éducation", "depense", "#7A5AF8", false, true],
    ["Communication", "depense", "#0E8A8A", true, true],
    ["Loisirs", "depense", "#D45D8C", false, false],
    ["Autres dépenses", "depense", "#64748B", false, false],
  ];

  const WALLET_LABELS = {
    especes: "Espèces",
    mobile_money: "Mobile money",
    banque: "Banque",
    epargne: "Épargne",
    caisse: "Caisse",
  };

  const SPACE_LABELS = {
    personnel: "Personnel",
    professionnel: "Professionnel",
    mixte: "Mixte",
  };

  const LIFE_LABELS = {
    celibataire: "Célibataire",
    marie: "Marié(e)",
    divorce: "Divorcé(e)",
  };

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 11);
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function currentMonth() {
    return new Date().toISOString().slice(0, 7);
  }

  function lastMonths(count) {
    const months = [];
    const base = new Date();
    const first = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1));
    for (let index = count - 1; index >= 0; index -= 1) {
      const date = new Date(first);
      date.setUTCMonth(first.getUTCMonth() - index);
      months.push(date.toISOString().slice(0, 7));
    }
    return months;
  }

  function previousCompleteMonths(count) {
    const now = new Date();
    const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const months = [];
    for (let index = count; index >= 1; index -= 1) {
      const date = new Date(first);
      date.setUTCMonth(first.getUTCMonth() - index);
      months.push(date.toISOString().slice(0, 7));
    }
    return months;
  }

  function formatNumber(value) {
    const number = Math.round(Number.isFinite(Number(value)) ? Number(value) : 0);
    return new Intl.NumberFormat("fr-FR").format(number);
  }

  function formatAmount(value) {
    return formatNumber(value) + " FCFA";
  }

  function formatSigned(value) {
    const number = Math.round(value);
    if (number > 0) return "+" + formatNumber(number) + " FCFA";
    if (number < 0) return "−" + formatNumber(Math.abs(number)) + " FCFA";
    return "0 FCFA";
  }

  function parseAmount(value) {
    if (value === null || value === undefined) return 0;
    const cleaned = String(value)
      .replace(/\s/g, "")
      .replace(/\u202f/g, "")
      .replace(/FCFA/gi, "")
      .replace(/,/g, ".");
    const number = Number.parseFloat(cleaned);
    return Number.isFinite(number) ? Math.round(number) : 0;
  }

  function monthLabel(month) {
    const parts = String(month).split("-").map(Number);
    const date = new Date(Date.UTC(parts[0], (parts[1] || 1) - 1, 1));
    return new Intl.DateTimeFormat("fr-FR", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value + "T00:00:00Z");
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }

  function esc(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function fallbackDigest(text) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let index = 0; index < text.length; index += 1) {
      const code = text.charCodeAt(index);
      h1 = Math.imul(h1 ^ code, 0x01000193);
      h2 = Math.imul(h2 ^ code, 0x85ebca6b);
    }
    h1 = (h1 ^ (h1 >>> 16)) >>> 0;
    h2 = (h2 ^ (h2 >>> 16)) >>> 0;
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  async function digest(text) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const buffer = await window.crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(text),
        );
        return Array.from(new Uint8Array(buffer))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");
      }
    } catch (error) {
      /* fallback local */
    }
    return fallbackDigest(text);
  }

  async function hashSecret(secret, salt) {
    const actualSalt = salt || uid() + uid();
    let hash = actualSalt + "::" + String(secret).normalize("NFKC");
    for (let index = 0; index < 800; index += 1) {
      hash = await digest(hash + "::" + actualSalt);
    }
    return { salt: actualSalt, hash: hash };
  }

  function safeEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    if (a.length !== b.length) return false;
    let difference = 0;
    for (let index = 0; index < a.length; index += 1) {
      difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
    }
    return difference === 0;
  }

  async function verifySecret(secret, salt, expected) {
    const result = await hashSecret(secret, salt);
    return safeEqual(result.hash, expected);
  }

  function generateRecoveryCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let chars = "";
    if (window.crypto && window.crypto.getRandomValues) {
      const bytes = window.crypto.getRandomValues(new Uint8Array(12));
      chars = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
    } else {
      for (let index = 0; index < 12; index += 1) {
        chars += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    return (
      "SIKA-" +
      chars.slice(0, 4) +
      "-" +
      chars.slice(4, 8) +
      "-" +
      chars.slice(8, 12)
    );
  }

  /* TOTP local (RFC 6238) */
  const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

  function base32Encode(bytes) {
    let bits = "";
    for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");
    let output = "";
    for (let index = 0; index + 5 <= bits.length; index += 5) {
      output += BASE32[Number.parseInt(bits.slice(index, index + 5), 2)];
    }
    return output;
  }

  function base32Decode(secret) {
    const clean = String(secret).toUpperCase().replace(/[^A-Z2-7]/g, "");
    let bits = "";
    for (const char of clean) {
      const value = BASE32.indexOf(char);
      if (value >= 0) bits += value.toString(2).padStart(5, "0");
    }
    const bytes = [];
    for (let index = 0; index + 8 <= bits.length; index += 8) {
      bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
    }
    return new Uint8Array(bytes);
  }

  function generateTotpSecret() {
    const bytes = new Uint8Array(20);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = Math.floor(Math.random() * 256);
      }
    }
    return base32Encode(bytes);
  }

  async function hotp(secret, counter) {
    if (!window.crypto || !window.crypto.subtle) return null;
    const keyBytes = base32Decode(secret);
    const keyBuffer = keyBytes.buffer.slice(0);
    const key = await window.crypto.subtle.importKey(
      "raw",
      keyBuffer,
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"],
    );
    const buffer = new ArrayBuffer(8);
    new DataView(buffer).setBigUint64(0, BigInt(counter));
    const signature = new Uint8Array(
      await window.crypto.subtle.sign("HMAC", key, buffer),
    );
    const offset = signature[signature.length - 1] & 0x0f;
    const code =
      ((signature[offset] & 0x7f) << 24) |
      ((signature[offset + 1] & 0xff) << 16) |
      ((signature[offset + 2] & 0xff) << 8) |
      (signature[offset + 3] & 0xff);
    return String(code % 1000000).padStart(6, "0");
  }

  async function verifyTotp(secret, token) {
    const clean = String(token).replace(/\s/g, "");
    if (!/^\d{6}$/.test(clean)) return false;
    const counter = Math.floor(Date.now() / 1000 / 30);
    for (let drift = -1; drift <= 1; drift += 1) {
      const expected = await hotp(secret, counter + drift);
      if (expected && safeEqual(expected, clean)) return true;
    }
    return false;
  }

  function totpUrl(email, secret) {
    return (
      "otpauth://totp/" +
      encodeURIComponent("Sika:" + email) +
      "?secret=" +
      secret +
      "&issuer=Sika&algorithm=SHA1&digits=6&period=30"
    );
  }

  /* Base de données locale */
  function blankState() {
    return {
      version: 1,
      accounts: [],
      spaces: [],
      wallets: [],
      categories: [],
      operations: [],
      transfers: [],
      budgets: [],
      goals: [],
      contributions: [],
      debts: [],
      repayments: [],
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(DB_KEY);
      if (!raw) return blankState();
      const parsed = JSON.parse(raw);
      return Object.assign(blankState(), parsed);
    } catch (error) {
      return blankState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      window.localStorage.setItem(DB_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      window.alert(
        "Impossible d'enregistrer localement. Vérifiez l'espace de stockage du navigateur.",
      );
      return false;
    }
  }

  function readSession() {
    try {
      return JSON.parse(window.localStorage.getItem(SESSION_KEY) || "null");
    } catch (error) {
      return null;
    }
  }

  let session = readSession();

  function writeSession(accountId) {
    session = accountId ? { accountId: accountId, startedAt: nowISO() } : null;
    if (session) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  }

  function readSpaceMap() {
    try {
      return JSON.parse(window.localStorage.getItem(SPACE_KEY) || "{}");
    } catch (error) {
      return {};
    }
  }

  function writeSpaceMap(map) {
    window.localStorage.setItem(SPACE_KEY, JSON.stringify(map));
  }

  function currentAccount() {
    if (!session || !session.accountId) return null;
    return state.accounts.find((account) => account.id === session.accountId) || null;
  }

  function accountSpaces(accountId) {
    return state.spaces
      .filter((space) => space.accountId === accountId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  function currentSpace() {
    const account = currentAccount();
    if (!account) return null;
    const spaces = accountSpaces(account.id);
    if (!spaces.length) return null;
    const map = readSpaceMap();
    const found = spaces.find((space) => space.id === map[account.id]);
    const space = found || spaces[0];
    map[account.id] = space.id;
    writeSpaceMap(map);
    return space;
  }

  function setCurrentSpace(spaceId) {
    const account = currentAccount();
    if (!account) return;
    const exists = accountSpaces(account.id).some((space) => space.id === spaceId);
    if (!exists) return;
    const map = readSpaceMap();
    map[account.id] = spaceId;
    writeSpaceMap(map);
  }

  function spaceData(spaceId) {
    const pick = (name) =>
      state[name].filter((record) => record.spaceId === spaceId);
    return {
      wallets: pick("wallets"),
      categories: pick("categories"),
      operations: pick("operations"),
      transfers: pick("transfers"),
      budgets: pick("budgets"),
      goals: pick("goals"),
      contributions: pick("contributions"),
      debts: pick("debts"),
      repayments: pick("repayments"),
    };
  }

  function addDefaultSpaceContent(spaceId) {
    const timestamp = nowISO();
    state.wallets.push(
      {
        id: uid(),
        spaceId: spaceId,
        name: "Espèces",
        kind: "especes",
        initialBalance: 0,
        archived: false,
        createdAt: timestamp,
      },
      {
        id: uid(),
        spaceId: spaceId,
        name: "Mobile Money",
        kind: "mobile_money",
        initialBalance: 0,
        archived: false,
        createdAt: timestamp,
      },
    );
    for (const item of DEFAULT_CATEGORIES) {
      state.categories.push({
        id: uid(),
        spaceId: spaceId,
        name: item[0],
        kind: item[1],
        color: item[2],
        isFixed: item[3],
        isEssential: item[4],
        createdAt: timestamp,
      });
    }
  }

  async function registerAccount(input) {
    const email = String(input.email || "").trim().toLowerCase();
    if (state.accounts.some((account) => account.email === email)) {
      throw new Error("Un compte local existe déjà avec cet e-mail.");
    }
    const password = await hashSecret(input.password);
    const recoveryCode = generateRecoveryCode();
    const recovery = await hashSecret(recoveryCode);
    const account = {
      id: uid(),
      email: email,
      fullName: String(input.fullName || "").trim() || null,
      passwordHash: password.hash,
      salt: password.salt,
      recoveryHash: recovery.hash,
      recoverySalt: recovery.salt,
      lifeSituation: input.lifeSituation,
      childrenCount: Math.max(0, Math.min(20, Number(input.childrenCount) || 0)),
      twoFactorEnabled: false,
      twoFactorSecret: null,
      createdAt: nowISO(),
    };
    const space = {
      id: uid(),
      accountId: account.id,
      name: "Personnel",
      type: "personnel",
      createdAt: nowISO(),
    };
    state.accounts.push(account);
    state.spaces.push(space);
    addDefaultSpaceContent(space.id);
    saveState();
    writeSession(account.id);
    setCurrentSpace(space.id);
    return { account: account, recoveryCode: recoveryCode };
  }

  async function login(email, password) {
    const account = state.accounts.find(
      (item) => item.email === String(email || "").trim().toLowerCase(),
    );
    if (!account) throw new Error("Compte local introuvable sur cet appareil.");
    const valid = await verifySecret(password, account.salt, account.passwordHash);
    if (!valid) throw new Error("E-mail ou mot de passe incorrect.");
    if (account.twoFactorEnabled && account.twoFactorSecret) {
      return { status: "2fa", account: account };
    }
    writeSession(account.id);
    currentSpace();
    return { status: "ok", account: account };
  }

  async function verifyTwoFactor(accountId, code) {
    const account = state.accounts.find((item) => item.id === accountId);
    if (!account || !account.twoFactorSecret) {
      throw new Error("Compte local introuvable.");
    }
    if (!(await verifyTotp(account.twoFactorSecret, code))) {
      throw new Error("Code d'authentification invalide.");
    }
    writeSession(account.id);
    currentSpace();
    return account;
  }

  async function resetPassword(email, recoveryCode, newPassword) {
    const account = state.accounts.find(
      (item) => item.email === String(email || "").trim().toLowerCase(),
    );
    if (!account) throw new Error("Compte local introuvable sur cet appareil.");
    const valid = await verifySecret(
      String(recoveryCode || "").trim().toUpperCase(),
      account.recoverySalt,
      account.recoveryHash,
    );
    if (!valid) throw new Error("Code de récupération invalide.");
    if (String(newPassword).length < 8) {
      throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
    }
    const password = await hashSecret(newPassword);
    account.salt = password.salt;
    account.passwordHash = password.hash;
    saveState();
  }

  function logout() {
    writeSession(null);
  }

  function createSpace(name, type) {
    const account = currentAccount();
    if (!account) throw new Error("Session expirée.");
    if (!String(name || "").trim()) throw new Error("Le nom de l'espace est requis.");
    const space = {
      id: uid(),
      accountId: account.id,
      name: String(name).trim(),
      type: type,
      createdAt: nowISO(),
    };
    state.spaces.push(space);
    addDefaultSpaceContent(space.id);
    saveState();
    setCurrentSpace(space.id);
    return space;
  }

  function updateSpace(id, name, type) {
    const account = currentAccount();
    const space = state.spaces.find(
      (item) => item.id === id && item.accountId === account.id,
    );
    if (!space) throw new Error("Espace introuvable.");
    space.name = String(name || "").trim() || space.name;
    space.type = type;
    saveState();
  }

  function deleteSpace(id) {
    const account = currentAccount();
    const spaces = accountSpaces(account.id);
    if (spaces.length <= 1) {
      throw new Error("Vous devez conserver au moins un espace.");
    }
    if (!spaces.some((space) => space.id === id)) return;
    const stores = [
      "wallets",
      "categories",
      "operations",
      "transfers",
      "budgets",
      "goals",
      "contributions",
      "debts",
      "repayments",
    ];
    state.spaces = state.spaces.filter((space) => space.id !== id);
    for (const store of stores) {
      state[store] = state[store].filter((record) => record.spaceId !== id);
    }
    saveState();
    const remaining = accountSpaces(account.id)[0];
    if (remaining) setCurrentSpace(remaining.id);
  }

  function addWallet(input) {
    const space = currentSpace();
    const wallet = {
      id: uid(),
      spaceId: space.id,
      name: String(input.name || "").trim(),
      kind: input.kind,
      initialBalance: Math.round(Number(input.initialBalance) || 0),
      archived: false,
      createdAt: nowISO(),
    };
    if (!wallet.name) throw new Error("Le nom du portefeuille est requis.");
    state.wallets.push(wallet);
    saveState();
    return wallet;
  }

  function updateWallet(id, input) {
    const space = currentSpace();
    const wallet = state.wallets.find(
      (item) => item.id === id && item.spaceId === space.id,
    );
    if (!wallet) throw new Error("Portefeuille introuvable.");
    wallet.name = String(input.name || "").trim() || wallet.name;
    wallet.kind = input.kind;
    wallet.initialBalance = Math.round(Number(input.initialBalance) || 0);
    saveState();
  }

  function toggleWallet(id) {
    const space = currentSpace();
    const wallet = state.wallets.find(
      (item) => item.id === id && item.spaceId === space.id,
    );
    if (!wallet) return;
    wallet.archived = !wallet.archived;
    saveState();
  }

  function deleteWallet(id) {
    const space = currentSpace();
    const transferIds = state.transfers
      .filter(
        (transfer) =>
          transfer.spaceId === space.id &&
          (transfer.fromWalletId === id || transfer.toWalletId === id),
      )
      .map((transfer) => transfer.id);
    state.operations = state.operations.filter(
      (operation) =>
        operation.walletId !== id && !transferIds.includes(operation.transferGroup),
    );
    state.transfers = state.transfers.filter(
      (transfer) => !transferIds.includes(transfer.id),
    );
    state.wallets = state.wallets.filter(
      (wallet) => !(wallet.id === id && wallet.spaceId === space.id),
    );
    for (const goal of state.goals) {
      if (goal.spaceId === space.id && goal.walletId === id) goal.walletId = null;
    }
    saveState();
  }

  function addCategory(input) {
    const space = currentSpace();
    const name = String(input.name || "").trim();
    if (!name) throw new Error("Le nom de la catégorie est requis.");
    state.categories.push({
      id: uid(),
      spaceId: space.id,
      name: name,
      kind: input.kind === "revenu" ? "revenu" : "depense",
      color: input.color || "#102A43",
      isFixed: Boolean(input.isFixed),
      isEssential: Boolean(input.isEssential),
      createdAt: nowISO(),
    });
    saveState();
  }

  function deleteCategory(id) {
    const space = currentSpace();
    state.categories = state.categories.filter(
      (category) => !(category.id === id && category.spaceId === space.id),
    );
    for (const operation of state.operations) {
      if (operation.spaceId === space.id && operation.categoryId === id) {
        operation.categoryId = null;
      }
    }
    state.budgets = state.budgets.filter(
      (budget) => !(budget.spaceId === space.id && budget.categoryId === id),
    );
    saveState();
  }

  function addOperation(input) {
    const space = currentSpace();
    const wallet = state.wallets.find(
      (item) => item.id === input.walletId && item.spaceId === space.id,
    );
    if (!wallet) throw new Error("Choisissez un portefeuille valide.");
    if (input.categoryId) {
      const category = state.categories.find(
        (item) => item.id === input.categoryId && item.spaceId === space.id,
      );
      if (!category) throw new Error("Catégorie invalide.");
    }
    const amount = Math.abs(Math.round(Number(input.amount) || 0));
    if (amount <= 0) throw new Error("Le montant doit être positif.");
    const label = String(input.label || "").trim();
    if (!label) throw new Error("Le libellé est requis.");
    const key = input.idempotencyKey || uid();
    const duplicate = state.operations.some(
      (operation) =>
        operation.spaceId === space.id && operation.idempotencyKey === key,
    );
    if (duplicate) return;
    state.operations.push({
      id: uid(),
      spaceId: space.id,
      walletId: input.walletId,
      categoryId: input.categoryId || null,
      type: input.type === "revenu" ? "revenu" : "depense",
      amount: input.type === "revenu" ? amount : -amount,
      label: label,
      note: String(input.note || "").trim() || null,
      operationDate: input.operationDate || todayISO(),
      transferGroup: null,
      idempotencyKey: key,
      createdAt: nowISO(),
    });
    saveState();
  }

  function deleteOperation(id) {
    const space = currentSpace();
    const operation = state.operations.find(
      (item) => item.id === id && item.spaceId === space.id,
    );
    if (!operation) return;
    if (operation.transferGroup) {
      state.operations = state.operations.filter(
        (item) => item.transferGroup !== operation.transferGroup,
      );
      state.transfers = state.transfers.filter(
        (transfer) => transfer.id !== operation.transferGroup,
      );
    } else {
      state.operations = state.operations.filter((item) => item.id !== id);
    }
    saveState();
  }

  function addTransfer(input) {
    const space = currentSpace();
    if (input.fromWalletId === input.toWalletId) {
      throw new Error("Choisissez deux portefeuilles différents.");
    }
    const amount = Math.abs(Math.round(Number(input.amount) || 0));
    if (amount <= 0) throw new Error("Le montant doit être positif.");
    const from = state.wallets.find(
      (wallet) => wallet.id === input.fromWalletId && wallet.spaceId === space.id,
    );
    const to = state.wallets.find(
      (wallet) => wallet.id === input.toWalletId && wallet.spaceId === space.id,
    );
    if (!from || !to) throw new Error("Choisissez deux portefeuilles valides.");
    const key = input.idempotencyKey || uid();
    if (
      state.transfers.some(
        (transfer) => transfer.spaceId === space.id && transfer.idempotencyKey === key,
      )
    ) {
      return;
    }
    const transferId = uid();
    const timestamp = nowISO();
    const label = String(input.label || "").trim() || "Transfert";
    const operationDate = input.operationDate || todayISO();
    state.transfers.push({
      id: transferId,
      spaceId: space.id,
      fromWalletId: from.id,
      toWalletId: to.id,
      amount: amount,
      label: label,
      operationDate: operationDate,
      idempotencyKey: key,
      createdAt: timestamp,
    });
    state.operations.push(
      {
        id: uid(),
        spaceId: space.id,
        walletId: from.id,
        categoryId: null,
        type: "transfert",
        amount: -amount,
        label: label + " → " + to.name,
        note: null,
        operationDate: operationDate,
        transferGroup: transferId,
        idempotencyKey: key + ":sortie",
        createdAt: timestamp,
      },
      {
        id: uid(),
        spaceId: space.id,
        walletId: to.id,
        categoryId: null,
        type: "transfert",
        amount: amount,
        label: label + " ← " + from.name,
        note: null,
        operationDate: operationDate,
        transferGroup: transferId,
        idempotencyKey: key + ":entree",
        createdAt: timestamp,
      },
    );
    saveState();
  }

  function addBudget(input) {
    const space = currentSpace();
    const amount = Math.abs(Math.round(Number(input.amount) || 0));
    if (amount <= 0) throw new Error("Le montant du budget doit être positif.");
    state.budgets.push({
      id: uid(),
      spaceId: space.id,
      categoryId: input.categoryId || null,
      amount: amount,
      month: input.month || null,
      createdAt: nowISO(),
    });
    saveState();
  }

  function deleteBudget(id) {
    const space = currentSpace();
    state.budgets = state.budgets.filter(
      (budget) => !(budget.id === id && budget.spaceId === space.id),
    );
    saveState();
  }

  function addGoal(input) {
    const space = currentSpace();
    const name = String(input.name || "").trim();
    const targetAmount = Math.abs(Math.round(Number(input.targetAmount) || 0));
    if (!name || targetAmount <= 0) {
      throw new Error("Nom et montant cible requis.");
    }
    state.goals.push({
      id: uid(),
      spaceId: space.id,
      name: name,
      targetAmount: targetAmount,
      walletId: input.walletId || null,
      deadline: input.deadline || null,
      createdAt: nowISO(),
    });
    saveState();
  }

  function contributeGoal(input) {
    const space = currentSpace();
    const goal = state.goals.find(
      (item) => item.id === input.goalId && item.spaceId === space.id,
    );
    if (!goal) throw new Error("Objectif introuvable.");
    const amount = Math.abs(Math.round(Number(input.amount) || 0));
    if (amount <= 0) throw new Error("Le montant doit être positif.");
    state.contributions.push({
      id: uid(),
      goalId: goal.id,
      spaceId: space.id,
      amount: amount,
      contributionDate: input.contributionDate || todayISO(),
      note: String(input.note || "").trim() || null,
      createdAt: nowISO(),
    });
    saveState();
  }

  function deleteGoal(id) {
    const space = currentSpace();
    state.goals = state.goals.filter(
      (goal) => !(goal.id === id && goal.spaceId === space.id),
    );
    state.contributions = state.contributions.filter(
      (contribution) => !(contribution.goalId === id && contribution.spaceId === space.id),
    );
    saveState();
  }

  function addDebt(input) {
    const space = currentSpace();
    const personName = String(input.personName || "").trim();
    const label = String(input.label || "").trim();
    const principalAmount = Math.abs(Math.round(Number(input.principalAmount) || 0));
    if (!personName || !label || principalAmount <= 0) {
      throw new Error("Personne, libellé et montant sont requis.");
    }
    state.debts.push({
      id: uid(),
      spaceId: space.id,
      direction: input.direction === "creance" ? "creance" : "dette",
      personName: personName,
      label: label,
      principalAmount: principalAmount,
      dueDate: input.dueDate || null,
      status: "ouverte",
      createdAt: nowISO(),
    });
    saveState();
  }

  function repayDebt(input) {
    const space = currentSpace();
    const debt = state.debts.find(
      (item) => item.id === input.debtId && item.spaceId === space.id,
    );
    if (!debt) throw new Error("Dette ou créance introuvable.");
    const amount = Math.abs(Math.round(Number(input.amount) || 0));
    if (amount <= 0) throw new Error("Le montant doit être positif.");
    state.repayments.push({
      id: uid(),
      debtId: debt.id,
      spaceId: space.id,
      amount: amount,
      repaymentDate: input.repaymentDate || todayISO(),
      note: String(input.note || "").trim() || null,
      createdAt: nowISO(),
    });
    const repaid = state.repayments
      .filter((repayment) => repayment.debtId === debt.id)
      .reduce((sum, repayment) => sum + repayment.amount, 0);
    debt.status = repaid >= debt.principalAmount ? "soldee" : "ouverte";
    saveState();
  }

  function deleteDebt(id) {
    const space = currentSpace();
    state.debts = state.debts.filter(
      (debt) => !(debt.id === id && debt.spaceId === space.id),
    );
    state.repayments = state.repayments.filter(
      (repayment) => !(repayment.debtId === id && repayment.spaceId === space.id),
    );
    saveState();
  }

  function updateProfile(input) {
    const account = currentAccount();
    account.fullName = String(input.fullName || "").trim() || null;
    account.lifeSituation = input.lifeSituation;
    account.childrenCount = Math.max(
      0,
      Math.min(20, Number(input.childrenCount) || 0),
    );
    saveState();
  }

  async function changePassword(current, next) {
    const account = currentAccount();
    if (!(await verifySecret(current, account.salt, account.passwordHash))) {
      throw new Error("Mot de passe actuel incorrect.");
    }
    if (String(next).length < 8) {
      throw new Error("Le nouveau mot de passe doit contenir 8 caractères.");
    }
    const password = await hashSecret(next);
    account.salt = password.salt;
    account.passwordHash = password.hash;
    saveState();
  }

  function prepareTwoFactor() {
    const account = currentAccount();
    if (account.twoFactorEnabled) {
      throw new Error("La double authentification est déjà active.");
    }
    const secret = generateTotpSecret();
    account.twoFactorSecret = secret;
    saveState();
    return { secret: secret, url: totpUrl(account.email, secret) };
  }

  async function enableTwoFactor(code) {
    const account = currentAccount();
    if (!account.twoFactorSecret) throw new Error("Configurez d'abord la 2FA.");
    if (!(await verifyTotp(account.twoFactorSecret, code))) {
      throw new Error("Code invalide. Vérifiez votre application d'authentification.");
    }
    account.twoFactorEnabled = true;
    saveState();
  }

  function disableTwoFactor() {
    const account = currentAccount();
    account.twoFactorEnabled = false;
    account.twoFactorSecret = null;
    saveState();
  }

  function deleteAccount() {
    const account = currentAccount();
    if (!account) return;
    const spaceIds = accountSpaces(account.id).map((space) => space.id);
    state.accounts = state.accounts.filter((item) => item.id !== account.id);
    state.spaces = state.spaces.filter((space) => space.accountId !== account.id);
    const stores = [
      "wallets",
      "categories",
      "operations",
      "transfers",
      "budgets",
      "goals",
      "contributions",
      "debts",
      "repayments",
    ];
    for (const store of stores) {
      state[store] = state[store].filter(
        (record) => !spaceIds.includes(record.spaceId),
      );
    }
    saveState();
    writeSession(null);
    const map = readSpaceMap();
    delete map[account.id];
    writeSpaceMap(map);
  }

  function exportAccount() {
    const account = currentAccount();
    if (!account) throw new Error("Aucun compte.");
    const spaces = accountSpaces(account.id);
    const spaceIds = spaces.map((space) => space.id);
    const payload = {
      format: "sika-html-backup-v1",
      exportedAt: nowISO(),
      account: clone(account),
      spaces: clone(spaces),
      data: {},
    };
    const stores = [
      "wallets",
      "categories",
      "operations",
      "transfers",
      "budgets",
      "goals",
      "contributions",
      "debts",
      "repayments",
    ];
    for (const store of stores) {
      payload.data[store] = clone(
        state[store].filter((record) => spaceIds.includes(record.spaceId)),
      );
    }
    return payload;
  }

  function importAccount(payload) {
    if (!payload || payload.format !== "sika-html-backup-v1" || !payload.account) {
      throw new Error("Fichier de sauvegarde Sika invalide.");
    }
    const account = payload.account;
    const spaces = Array.isArray(payload.spaces) ? payload.spaces : [];
    const data = payload.data || {};
    const spaceIds = spaces.map((space) => space.id);

    state.accounts = state.accounts.filter(
      (item) => item.id !== account.id && item.email !== account.email,
    );
    state.spaces = state.spaces.filter(
      (space) => space.accountId !== account.id && !spaceIds.includes(space.id),
    );
    const stores = [
      "wallets",
      "categories",
      "operations",
      "transfers",
      "budgets",
      "goals",
      "contributions",
      "debts",
      "repayments",
    ];
    for (const store of stores) {
      state[store] = state[store].filter(
        (record) => !spaceIds.includes(record.spaceId),
      );
      if (Array.isArray(data[store])) {
        state[store] = state[store].concat(clone(data[store]));
      }
    }
    state.accounts.push(clone(account));
    state.spaces = state.spaces.concat(clone(spaces));
    saveState();
    writeSession(account.id);
    if (spaces[0]) setCurrentSpace(spaces[0].id);
  }

  /* Calculs financiers */
  function walletBalances(data) {
    const movements = {};
    for (const operation of data.operations) {
      movements[operation.walletId] =
        (movements[operation.walletId] || 0) + operation.amount;
    }
    return data.wallets
      .map((wallet) =>
        Object.assign({}, wallet, {
          balance: wallet.initialBalance + (movements[wallet.id] || 0),
        }),
      )
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  function totalBalance(data) {
    return walletBalances(data)
      .filter((wallet) => !wallet.archived)
      .reduce((sum, wallet) => sum + wallet.balance, 0);
  }

  function monthTotals(data, month) {
    let income = 0;
    let expense = 0;
    for (const operation of data.operations) {
      if (!operation.operationDate.startsWith(month)) continue;
      if (operation.type === "revenu") income += Math.abs(operation.amount);
      if (operation.type === "depense") expense += Math.abs(operation.amount);
    }
    return { income: income, expense: expense, net: income - expense };
  }

  function startBalance(data, month) {
    const start = month + "-01";
    let total = data.wallets.reduce(
      (sum, wallet) => sum + wallet.initialBalance,
      0,
    );
    for (const operation of data.operations) {
      if (operation.operationDate < start) total += operation.amount;
    }
    return total;
  }

  function monthlyFlow(data, months) {
    return months.map((month) =>
      Object.assign({ month: month }, monthTotals(data, month)),
    );
  }

  function activeBudgets(data, month) {
    return data.budgets
      .filter((budget) => budget.month === null || budget.month === month)
      .map((budget) => {
        const category = budget.categoryId
          ? data.categories.find((item) => item.id === budget.categoryId)
          : null;
        const spent = data.operations
          .filter(
            (operation) =>
              operation.type === "depense" &&
              operation.operationDate.startsWith(month) &&
              (!budget.categoryId || operation.categoryId === budget.categoryId),
          )
          .reduce((sum, operation) => sum + Math.abs(operation.amount), 0);
        return Object.assign({}, budget, {
          categoryName: category ? category.name : "Toutes catégories",
          categoryColor: category ? category.color : "#102A43",
          spent: spent,
        });
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  function categoryTotals(data, month, kind) {
    const totals = {};
    for (const operation of data.operations) {
      if (operation.type !== kind) continue;
      if (!operation.operationDate.startsWith(month)) continue;
      if (!operation.categoryId) continue;
      const category = data.categories.find(
        (item) => item.id === operation.categoryId,
      );
      if (!category) continue;
      if (!totals[category.id]) {
        totals[category.id] = {
          name: category.name,
          color: category.color,
          total: 0,
        };
      }
      totals[category.id].total += Math.abs(operation.amount);
    }
    return Object.values(totals).sort((a, b) => b.total - a.total);
  }

  function goalProgress(data) {
    return data.goals
      .map((goal) => ({
        ...goal,
        saved: data.contributions
          .filter((contribution) => contribution.goalId === goal.id)
          .reduce((sum, contribution) => sum + contribution.amount, 0),
        walletName:
          (data.wallets.find((wallet) => wallet.id === goal.walletId) || {}).name ||
          null,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  function debtProgress(data) {
    return data.debts
      .map((debt) => {
        const repaid = data.repayments
          .filter((repayment) => repayment.debtId === debt.id)
          .reduce((sum, repayment) => sum + repayment.amount, 0);
        return {
          ...debt,
          repaid: repaid,
          remaining: Math.max(0, debt.principalAmount - repaid),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  function searchOperations(data, filters) {
    const query = String(filters.query || "").trim().toLowerCase();
    return data.operations
      .filter((operation) => {
        if (filters.type && operation.type !== filters.type) return false;
        if (filters.walletId && operation.walletId !== filters.walletId) return false;
        if (filters.categoryId && operation.categoryId !== filters.categoryId) {
          return false;
        }
        if (filters.month && !operation.operationDate.startsWith(filters.month)) {
          return false;
        }
        if (query) {
          const haystack = (operation.label + " " + (operation.note || "")).toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          b.operationDate.localeCompare(a.operationDate) ||
          b.createdAt.localeCompare(a.createdAt),
      );
  }

  function categoryName(data, id) {
    if (!id) return null;
    const category = data.categories.find((item) => item.id === id);
    return category ? category.name : null;
  }

  function walletName(data, id) {
    const wallet = data.wallets.find((item) => item.id === id);
    return wallet ? wallet.name : null;
  }

  /* Sika IA : moteur local vérifiable */
  const ASSUMPTIONS = {
    firstAdult: 75000,
    additionalAdult: 45000,
    child: 30000,
    savingsRate: 0.25,
  };

  function householdFloor(adults, children) {
    return (
      ASSUMPTIONS.firstAdult +
      Math.max(0, adults - 1) * ASSUMPTIONS.additionalAdult +
      Math.max(0, children) * ASSUMPTIONS.child
    );
  }

  function sikaEngine(input) {
    const income = Math.max(0, Math.round(input.income));
    const floor = householdFloor(input.adults, input.children);
    const essential = Math.max(0, Math.round(input.averageEssentialExpenses));
    const fixedCharges = Math.max(0, Math.round(input.averageFixedCharges));
    const obligations = Math.max(0, Math.round(input.averageObligations));
    const minimumBudget = Math.max(floor, essential, fixedCharges);
    const available = income - fixedCharges - obligations;
    const required = minimumBudget + obligations;
    const deficit = Math.max(0, required - income);

    let recommendedSavings = 0;
    let freeMargin = 0;
    let needsFunded = 0;
    let obligationsFunded = 0;

    if (deficit === 0) {
      needsFunded = minimumBudget;
      obligationsFunded = obligations;
      const remainder = income - required;
      recommendedSavings =
        Math.round((remainder * ASSUMPTIONS.savingsRate) / 100) * 100;
      freeMargin = remainder - recommendedSavings;
    } else {
      needsFunded = Math.min(income, minimumBudget);
      obligationsFunded = Math.min(Math.max(0, income - needsFunded), obligations);
    }

    return {
      analysedIncome: income,
      householdFloor: floor,
      minimumBudget: minimumBudget,
      fixedCharges: fixedCharges,
      available: available,
      recommendedSavings: recommendedSavings,
      freeMargin: freeMargin,
      deficit: deficit,
      obligations: obligations,
      monthsConsidered: input.monthsConsidered,
      distribution: [
        {
          key: "besoins",
          label: "Besoins essentiels",
          amount: needsFunded,
          description:
            "Budget minimum du foyer et dépenses essentielles constatées, financés en premier.",
        },
        {
          key: "obligations",
          label: "Charges fixes et obligations",
          amount: obligationsFunded,
          description:
            "Charges fixes récurrentes et remboursements de dettes constatés.",
        },
        {
          key: "epargne",
          label: "Épargne recommandée",
          amount: recommendedSavings,
          description:
            deficit > 0
              ? "Aucune épargne proposée : le revenu ne couvre pas les priorités."
              : "25 % du reste après priorités, arrondi à 100 FCFA.",
        },
        {
          key: "marge",
          label: "Marge libre",
          amount: freeMargin,
          description:
            "Ce qui reste pour les loisirs et dépenses non essentielles, après priorités et épargne.",
        },
      ],
    };
  }

  function sikaSnapshot(data, account, incomeOverride) {
    const adults = account.lifeSituation === "marie" ? 2 : 1;
    const children = Math.max(0, account.childrenCount || 0);
    const months = previousCompleteMonths(3);
    const month = currentMonth();
    const totals = months.map((item) => monthTotals(data, item));
    const hasHistory = totals.some(
      (item) => item.income > 0 || item.expense > 0,
    );
    const considered = hasHistory ? totals : [monthTotals(data, month)];
    const divisor = considered.length || 1;
    const averageIncome = Math.round(
      considered.reduce((sum, item) => sum + item.income, 0) / divisor,
    );
    const averageExpenses = Math.round(
      considered.reduce((sum, item) => sum + item.expense, 0) / divisor,
    );
    const start = months[0] + "-01";
    const end = months[months.length - 1] + "-32";

    function inWindow(date) {
      return date >= start && date < end;
    }

    let essential = 0;
    let fixed = 0;
    for (const operation of data.operations) {
      if (operation.type !== "depense" || !inWindow(operation.operationDate)) {
        continue;
      }
      const category = data.categories.find(
        (item) => item.id === operation.categoryId,
      );
      if (!category) continue;
      if (category.isEssential) essential += Math.abs(operation.amount);
      if (category.isFixed) fixed += Math.abs(operation.amount);
    }
    const obligations = data.repayments
      .filter((repayment) => inWindow(repayment.repaymentDate))
      .reduce((sum, repayment) => sum + repayment.amount, 0);
    const analysedIncome =
      incomeOverride !== undefined && incomeOverride >= 0
        ? Math.round(incomeOverride)
        : averageIncome || averageExpenses;

    return {
      adults: adults,
      children: children,
      months: months,
      result: sikaEngine({
        income: analysedIncome,
        averageEssentialExpenses: Math.round(essential / 3),
        averageFixedCharges: Math.round(fixed / 3),
        averageObligations: Math.round(obligations / 3),
        adults: adults,
        children: children,
        monthsConsidered: hasHistory ? months.length : 1,
      }),
    };
  }

  function explainResult(result) {
    const lines = [
      "Le revenu analysé est de " +
        formatAmount(result.analysedIncome) +
        ", calculé à partir des opérations locales de " +
        result.monthsConsidered +
        " mois.",
      "Le budget minimum nécessaire est de " +
        formatAmount(result.minimumBudget) +
        " : il retient le montant le plus élevé entre le plancher du foyer (" +
        formatAmount(result.householdFloor) +
        ") et les dépenses essentielles réellement constatées.",
      "Les charges fixes représentent " +
        formatAmount(result.fixedCharges) +
        " et les obligations de dettes " +
        formatAmount(result.obligations) +
        ". Le disponible après ces postes est de " +
        formatAmount(result.available) +
        ".",
    ];
    if (result.deficit > 0) {
      lines.push(
        "Le revenu ne couvre pas les priorités : le déficit est de " +
          formatAmount(result.deficit) +
          ". Sika ne propose aucune épargne tant que ce déficit existe.",
      );
    } else {
      lines.push(
        "Après les priorités, l'épargne recommandée est de " +
          formatAmount(result.recommendedSavings) +
          " et la marge libre de " +
          formatAmount(result.freeMargin) +
          ". Cette répartition ne suit pas une règle automatique 50/30/20.",
      );
    }
    lines.push(
      "Sika IA explique uniquement des chiffres déjà calculés. Aucune opération n'est créée ou modifiée sans votre confirmation explicite.",
    );
    return lines;
  }

  window.Sika = window.Sika || {};
  window.Sika.data = {
    DB_KEY: DB_KEY,
    WALLET_LABELS: WALLET_LABELS,
    SPACE_LABELS: SPACE_LABELS,
    LIFE_LABELS: LIFE_LABELS,
    ASSUMPTIONS: ASSUMPTIONS,
    uid: uid,
    nowISO: nowISO,
    todayISO: todayISO,
    currentMonth: currentMonth,
    lastMonths: lastMonths,
    formatNumber: formatNumber,
    formatAmount: formatAmount,
    formatSigned: formatSigned,
    parseAmount: parseAmount,
    monthLabel: monthLabel,
    formatDate: formatDate,
    esc: esc,
    clone: clone,
    currentAccount: currentAccount,
    accountSpaces: accountSpaces,
    currentSpace: currentSpace,
    setCurrentSpace: setCurrentSpace,
    spaceData: spaceData,
    registerAccount: registerAccount,
    login: login,
    verifyTwoFactor: verifyTwoFactor,
    resetPassword: resetPassword,
    logout: logout,
    createSpace: createSpace,
    updateSpace: updateSpace,
    deleteSpace: deleteSpace,
    addWallet: addWallet,
    updateWallet: updateWallet,
    toggleWallet: toggleWallet,
    deleteWallet: deleteWallet,
    addCategory: addCategory,
    deleteCategory: deleteCategory,
    addOperation: addOperation,
    deleteOperation: deleteOperation,
    addTransfer: addTransfer,
    addBudget: addBudget,
    deleteBudget: deleteBudget,
    addGoal: addGoal,
    contributeGoal: contributeGoal,
    deleteGoal: deleteGoal,
    addDebt: addDebt,
    repayDebt: repayDebt,
    deleteDebt: deleteDebt,
    updateProfile: updateProfile,
    changePassword: changePassword,
    prepareTwoFactor: prepareTwoFactor,
    enableTwoFactor: enableTwoFactor,
    disableTwoFactor: disableTwoFactor,
    deleteAccount: deleteAccount,
    exportAccount: exportAccount,
    importAccount: importAccount,
    walletBalances: walletBalances,
    totalBalance: totalBalance,
    monthTotals: monthTotals,
    startBalance: startBalance,
    monthlyFlow: monthlyFlow,
    activeBudgets: activeBudgets,
    categoryTotals: categoryTotals,
    goalProgress: goalProgress,
    debtProgress: debtProgress,
    searchOperations: searchOperations,
    categoryName: categoryName,
    walletName: walletName,
    sikaSnapshot: sikaSnapshot,
    explainResult: explainResult,
    generateTotpSecret: generateTotpSecret,
    verifyTotp: verifyTotp,
    totpUrl: totpUrl,
  };
})();
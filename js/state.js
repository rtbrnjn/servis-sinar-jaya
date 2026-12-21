import { DIFFICULTIES, LEVELS, PARTS, TOOLS, SHOP_UPGRADES, STAFF, LOAN_BASE_INSTALLMENTS, DEVICES, FAULTS, CUSTOMERS } from './data.js';

const SAVE_PREFIX = 'servis_sinar_jaya_slot_';

export function getSlotSummary(slotIndex) {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + slotIndex);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return {
      slot: slotIndex,
      playerName: s.playerName || 'Mas Raka',
      difficulty: s.difficulty,
      day: s.day,
      cash: s.cash,
      rep: s.rep,
      level: getLevelInfo(s.xp).level,
      score: s.careerScore || 0,
      hasRuko: !!s.upgrades?.ruko,
    };
  } catch (_) {
    return null;
  }
}

export function deleteSlot(slotIndex) {
  try { localStorage.removeItem(SAVE_PREFIX + slotIndex); } catch (_) {}
}

export function loadSlot(slotIndex) {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + slotIndex);
    if (!raw) return null;
    const s = JSON.parse(raw);
    // Ensure transient runtime arrays exist
    s.waitingCustomer = null;
    s.pendingEventModal = null;
    s.powerCutActive = false;
    return s;
  } catch (_) {
    return null;
  }
}

export function saveGame(state) {
  if (!state || state.slot === undefined) return;
  try {
    const clone = { ...state, waitingCustomer: null, pendingEventModal: null };
    localStorage.setItem(SAVE_PREFIX + state.slot, JSON.stringify(clone));
  } catch (_) {}
}

export function createNewGame(slotIndex, difficultyId, playerName) {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.sedang;
  const tools = {};
  Object.values(TOOLS).forEach((t) => {
    tools[t.id] = t.ownedByDefault === false ? 0 : 1;
  });

  const loanSchedule = LOAN_BASE_INSTALLMENTS.map((amt, i) => ({
    idx: i,
    dueDay: (i + 1) * 7,
    amount: Math.round(amt * diff.loanMult / 1000) * 1000,
    paid: false,
    missedCount: 0,
  }));

  const state = {
    slot: slotIndex,
    playerName: (playerName || 'Mas Raka').trim() || 'Mas Raka',
    difficulty: diff.id,
    day: 1,
    minutes: 480, // 08:00
    overtime: false,
    overtimeOffered: false,
    cash: diff.startCash,
    rep: 25,
    xp: 0,
    careerScore: 0,
    parts: { ...diff.startParts },
    tools,
    upgrades: {},
    staff: {},
    queue: [],
    waitingCustomer: null,
    loanSchedule,
    dailyStats: freshDailyStats(),
    ledger: [
      { day: 1, desc: 'Modal awal toko & laci', amount: diff.startCash, type: 'in' },
    ],
    eventToday: 'normal', // normal | rain | power | price_surge | preman | wongbaim
    priceSurgeActive: false,
    rivalActive: false,
    powerCutActive: false,
    powerCutFixed: false,
    eventFiredToday: false,
    returnsUsedToday: 0,
    nextCustomerId: 1,
    nextJobId: 1,
    gameOver: false,
    victoryShown: false,
    totalJobsDone: 0,
    totalJobsFailed: 0,
  };
  saveGame(state);
  return state;
}

export function freshDailyStats() {
  return {
    incomeService: 0,
    incomeTips: 0,
    incomeOther: 0,
    spendParts: 0,
    spendUpgrades: 0,
    spendWages: 0,
    spendUtility: 0,
    spendOvertime: 0,
    spendLoan: 0,
    doneCount: 0,
    failedCount: 0,
    rejectedCount: 0,
  };
}

export function getDiff(state) {
  return DIFFICULTIES[state.difficulty] || DIFFICULTIES.sedang;
}

export function getLevelInfo(xp) {
  let current = LEVELS[0];
  let next = LEVELS[1] || null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].xp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
    }
  }
  const progress = next ? Math.min(1, Math.max(0, (xp - current.xp) / (next.xp - current.xp))) : 1;
  return { ...current, next, progress };
}

export function getQueueCap(state) {
  return state.upgrades?.rak_antrian ? 6 : 4;
}

export function getPartPrice(state, partId) {
  const part = PARTS[partId];
  const diff = getDiff(state);
  const surge = state.priceSurgeActive ? 1.25 : 1.0;
  return Math.round(part.packPrice * diff.partMult * surge / 500) * 500;
}

export function getToleranceBonus(state, toolId) {
  const diff = getDiff(state);
  let bonus = (diff.toleranceMult - 1) * 0.5;
  const lv = state.tools?.[toolId] || 1;
  const toolDef = TOOLS[toolId];
  const lvDef = toolDef?.levels?.find((l) => l.lv === lv);
  if (lvDef) bonus += lvDef.tolBonus;
  if (state.upgrades?.lampu_led) bonus += 0.08;
  return bonus;
}

export function getToolSpeed(state, toolId) {
  const lv = state.tools?.[toolId] || 1;
  const toolDef = TOOLS[toolId];
  const lvDef = toolDef?.levels?.find((l) => l.lv === lv);
  return lvDef ? lvDef.speed : 1.0;
}

export function addLedger(state, desc, amount, type = 'in') {
  state.ledger.unshift({ day: state.day, desc, amount: Math.round(amount), type });
  if (state.ledger.length > 60) state.ledger.pop();
}

export function getNextDueInstallment(state) {
  return state.loanSchedule.find((l) => !l.paid) || null;
}

export function getDailyUtilityCost(state) {
  const diff = getDiff(state);
  let base = 22000;
  if (state.upgrades?.ruko) base += 55000;
  if (state.upgrades?.ac_ruko) base += 20000;
  if (state.upgrades?.lampu_led) base += 3000;
  return Math.round(base * diff.dailyCostMult / 1000) * 1000;
}

export function getDailyWages(state) {
  return STAFF.reduce((sum, s) => sum + (state.staff?.[s.id] ? s.wage : 0), 0);
}

export function weightedPick(items, weightFn) {
  const total = items.reduce((s, x) => s + Math.max(0.001, weightFn(x)), 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= Math.max(0.001, weightFn(item));
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

export function computeAcceptChance(state, custArchetype, tier) {
  let base = tier === 'cheap' ? 0.99 : tier === 'fair' ? 0.92 : 0.44;
  if (tier === 'expensive') {
    base += (custArchetype.budget - 1.0) * 1.15;
    base += ((state.rep - 25) / 100) * 0.45;
    if (state.rivalActive) base -= 0.14;
    if (state.upgrades?.ac_ruko) base += 0.05;
    if (state.upgrades?.iklan_radio) base += 0.1;
  } else if (tier === 'fair') {
    base += (custArchetype.budget - 0.85) * 0.25;
    if (state.rep < 15) base -= 0.15;
    if (state.rivalActive) base -= 0.04;
  }
  return Math.max(0.05, Math.min(0.99, base));
}

export function computeBaseJobPrice(state, device, fault) {
  const diff = getDiff(state);
  const partCost = fault.parts.reduce((s, pid) => {
    const p = PARTS[pid];
    return s + (p ? p.packPrice / p.packQty : 0);
  }, 0);
  const raw = (device.basePrice + fault.diff * 12000 + partCost * 1.35) * diff.priceMult;
  return Math.round(raw / 1000) * 1000;
}

export function spawnCustomer(state) {
  const lvInfo = getLevelInfo(state.xp);
  const hasRuko = !!state.upgrades?.ruko;

  // Choose customer archetype
  const arch = weightedPick(CUSTOMERS, (c) => c.weight);
  const name = arch.names[Math.floor(Math.random() * arch.names.length)];

  // Eligible devices
  const eligDevices = Object.values(DEVICES).filter(
    (d) => d.unlockLevel <= lvInfo.level && (!d.needsRuko || hasRuko)
  );
  const device = weightedPick(eligDevices, (d) => {
    const fav = arch.fav?.[d.id] || 1.0;
    return d.weight * fav;
  });

  // Eligible faults for this device
  const devFaults = FAULTS.filter((f) => f.device === device.id);
  const fault = devFaults[Math.floor(Math.random() * devFaults.length)];

  // Rush or warranty chance
  const isWarranty = !!state.upgrades?.garansi_30 && Math.random() < 0.16;
  const isFakeWarranty = isWarranty && Math.random() < 0.42;
  const isRush = !isWarranty && state.day >= 2 && Math.random() < 0.2;

  const basePrice = computeBaseJobPrice(state, device, fault);
  const diff = getDiff(state);

  let patienceMult = arch.patience * diff.patienceMult;
  if (state.upgrades?.kursi_tunggu) patienceMult *= 1.22;
  if (state.upgrades?.kipas_toko) patienceMult *= 1.05;
  if (state.upgrades?.ac_ruko) patienceMult *= 1.15;
  if (state.staff?.kasir_sari) patienceMult *= 1.2;
  if (state.powerCutActive && !state.powerCutFixed) patienceMult *= 0.72;

  const maxPatience = Math.round(78 * patienceMult); // in real seconds of counter wait

  return {
    id: state.nextCustomerId++,
    name,
    archetype: arch,
    device,
    fault,
    basePrice,
    isRush,
    isWarranty,
    isFakeWarranty,
    warrantyChecked: false,
    patience: maxPatience,
    maxPatience,
    arrivedMin: state.minutes,
  };
}

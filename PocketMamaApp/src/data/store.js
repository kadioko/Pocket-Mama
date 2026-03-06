import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  GROUPS: '@pm_groups',
  SETTINGS: '@pm_settings',
  ONBOARDED: '@pm_onboarded',
};

// ── Default demo data ─────────────────────────────────────────────────────────
const DEMO_GROUPS = [
  {
    id: '1',
    name: 'Mama Pesa Kikosi',
    currency: 'TZS',
    contributionAmount: 50000,
    frequencyLabel: 'Weekly',
    members: [
      { id: 'm1', name: 'Amina Juma', phone: '+255712000001', avatar: '👩🏾' },
      { id: 'm2', name: 'Fatuma Said', phone: '+255712000002', avatar: '👩🏿' },
      { id: 'm3', name: 'Grace Mwangi', phone: '+255712000003', avatar: '👩🏾' },
      { id: 'm4', name: 'Zainab Ali', phone: '+255712000004', avatar: '👩🏽' },
    ],
    contributions: [
      { id: 'c1', memberId: 'm1', amount: 50000, date: '2025-06-01', status: 'paid' },
      { id: 'c2', memberId: 'm2', amount: 50000, date: '2025-06-01', status: 'paid' },
      { id: 'c3', memberId: 'm3', amount: 50000, date: '2025-06-01', status: 'pending' },
      { id: 'c4', memberId: 'm4', amount: 50000, date: '2025-06-01', status: 'paid' },
    ],
    currentPayoutMemberId: 'm4',
    cycle: 1,
    createdAt: '2025-05-01',
    providerId: 'mpesa_tz',
  },
  {
    id: '2',
    name: 'Biashara Ndogo',
    currency: 'KES',
    contributionAmount: 2000,
    frequencyLabel: 'Monthly',
    members: [
      { id: 'm5', name: 'Wanjiru Kamau', phone: '+254712000001', avatar: '👩🏿' },
      { id: 'm6', name: 'Aisha Mohamed', phone: '+254712000002', avatar: '👩🏾' },
      { id: 'm7', name: 'Esther Oloo', phone: '+254712000003', avatar: '👩🏽' },
    ],
    contributions: [
      { id: 'c5', memberId: 'm5', amount: 2000, date: '2025-06-15', status: 'paid' },
      { id: 'c6', memberId: 'm6', amount: 2000, date: '2025-06-15', status: 'paid' },
      { id: 'c7', memberId: 'm7', amount: 2000, date: '2025-06-15', status: 'failed' },
    ],
    currentPayoutMemberId: 'm5',
    cycle: 2,
    createdAt: '2025-04-01',
    providerId: 'mpesa_ke',
  },
];

// ── Storage helpers ───────────────────────────────────────────────────────────
export async function loadGroups() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.GROUPS);
    return raw ? JSON.parse(raw) : DEMO_GROUPS;
  } catch {
    return DEMO_GROUPS;
  }
}

export async function saveGroups(groups) {
  await AsyncStorage.setItem(KEYS.GROUPS, JSON.stringify(groups));
}

export async function loadSettings() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    return raw ? JSON.parse(raw) : { language: 'en', name: '' };
  } catch {
    return { language: 'en', name: '' };
  }
}

export async function saveSettings(settings) {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export async function isOnboarded() {
  const val = await AsyncStorage.getItem(KEYS.ONBOARDED);
  return val === 'true';
}

export async function setOnboarded() {
  await AsyncStorage.setItem(KEYS.ONBOARDED, 'true');
}

// ── Group helpers ─────────────────────────────────────────────────────────────
export function createGroup({ name, currency, contributionAmount, frequencyLabel, providerId }) {
  return {
    id: Date.now().toString(),
    name,
    currency,
    contributionAmount,
    frequencyLabel,
    members: [],
    contributions: [],
    currentPayoutMemberId: null,
    cycle: 1,
    createdAt: new Date().toISOString().slice(0, 10),
    providerId,
  };
}

export function addMember(group, { name, phone, avatar = '👤' }) {
  const member = { id: `m${Date.now()}`, name, phone, avatar };
  return { ...group, members: [...group.members, member] };
}

export function totalCollected(group) {
  return group.contributions
    .filter((c) => c.status === 'paid')
    .reduce((sum, c) => sum + c.amount, 0);
}

export function pendingCount(group) {
  return group.contributions.filter((c) => c.status === 'pending').length;
}

export function memberById(group, memberId) {
  return group.members.find((m) => m.id === memberId);
}

export function formatCurrency(amount, currency) {
  return `${currency} ${amount.toLocaleString()}`;
}

// Pick next payout winner randomly, excluding anyone who already received a payout this cycle
export function pickNextPayout(group) {
  const eligible = group.members.filter((m) => m.id !== group.currentPayoutMemberId);
  if (!eligible.length) return group.members[Math.floor(Math.random() * group.members.length)];
  return eligible[Math.floor(Math.random() * eligible.length)];
}

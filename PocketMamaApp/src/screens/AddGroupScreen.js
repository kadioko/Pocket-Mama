import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, StatusBar, KeyboardAvoidingView, Platform,
} from 'react-native';
import { colors, spacing, radius, typography, shadow } from '../theme';
import { loadGroups, saveGroups, createGroup } from '../data/store';

const CURRENCIES = [
  { code: 'TZS', label: 'Tanzanian Shilling', flag: '🇹🇿', providerId: 'mpesa_tz' },
  { code: 'KES', label: 'Kenyan Shilling', flag: '🇰🇪', providerId: 'mpesa_ke' },
];

const FREQUENCIES = ['Weekly', 'Bi-weekly', 'Monthly'];

export default function AddGroupScreen({ navigation }) {
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('TZS');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('Monthly');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedCurrency = CURRENCIES.find((c) => c.code === currency);

  async function handleCreate() {
    setError('');
    if (!name.trim()) return setError('Group name is required.');
    const amt = Number(amount);
    if (!amount || isNaN(amt) || amt <= 0) return setError('Enter a valid contribution amount.');

    setSaving(true);
    try {
      const groups = await loadGroups();
      const newGroup = createGroup({
        name: name.trim(),
        currency,
        contributionAmount: amt,
        frequencyLabel: frequency,
        providerId: selectedCurrency.providerId,
      });
      await saveGroups([...groups, newGroup]);
      navigation.goBack();
    } catch (e) {
      setError('Failed to save group. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancel}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Group</Text>
        <TouchableOpacity onPress={handleCreate} disabled={saving}>
          <Text style={[styles.save, saving && styles.saveDisabled]}>
            {saving ? 'Saving…' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

          <Label>Group Name</Label>
          <TextInput
            style={styles.input}
            placeholder="e.g. Mama Pesa Kikosi"
            value={name}
            onChangeText={setName}
            maxLength={50}
            autoFocus
          />

          <Label>Currency / Provider</Label>
          <View style={styles.optionRow}>
            {CURRENCIES.map((c) => (
              <TouchableOpacity
                key={c.code}
                style={[styles.optionBtn, currency === c.code && styles.optionBtnActive]}
                onPress={() => setCurrency(c.code)}
              >
                <Text style={styles.optionFlag}>{c.flag}</Text>
                <Text style={[styles.optionLabel, currency === c.code && styles.optionLabelActive]}>
                  {c.code}
                </Text>
                <Text style={styles.optionSub}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Label>Contribution Amount ({currency})</Label>
          <TextInput
            style={styles.input}
            placeholder={currency === 'TZS' ? 'e.g. 50000' : 'e.g. 2000'}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            maxLength={10}
          />

          <Label>Contribution Frequency</Label>
          <View style={styles.freqRow}>
            {FREQUENCIES.map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.freqBtn, frequency === f && styles.freqBtnActive]}
                onPress={() => setFrequency(f)}
              >
                <Text style={[styles.freqLabel, frequency === f && styles.freqLabelActive]}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.previewCard}>
            <Text style={styles.previewTitle}>Group Preview</Text>
            <Row label="Name" value={name || '—'} />
            <Row label="Currency" value={currency} />
            <Row label="Contribution" value={amount ? `${currency} ${Number(amount).toLocaleString()}` : '—'} />
            <Row label="Frequency" value={frequency} />
            <Row label="Provider" value={selectedCurrency.providerId} />
          </View>

          <TouchableOpacity style={[styles.createBtn, saving && styles.createBtnDisabled]} onPress={handleCreate} disabled={saving}>
            <Text style={styles.createBtnText}>{saving ? 'Creating…' : '✨ Create Group'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Label({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

function Row({ label, value }) {
  return (
    <View style={styles.previewRow}>
      <Text style={styles.previewLabel}>{label}</Text>
      <Text style={styles.previewValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  headerTitle: { color: colors.white, fontSize: 17, fontWeight: '700' },
  cancel: { color: 'rgba(255,255,255,0.8)', fontSize: 16 },
  save: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  saveDisabled: { color: 'rgba(255,255,255,0.4)' },

  scroll: { backgroundColor: colors.background, padding: spacing.md, paddingBottom: spacing.xxl },

  errorBanner: {
    backgroundColor: colors.dangerLight,
    color: colors.danger,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    fontWeight: '600',
  },

  label: { ...typography.label, marginBottom: spacing.xs, marginTop: spacing.md },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    ...shadow.sm,
  },

  optionRow: { flexDirection: 'row', gap: spacing.sm },
  optionBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  optionBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionFlag: { fontSize: 28, marginBottom: spacing.xs },
  optionLabel: { ...typography.bodyBold, fontSize: 16 },
  optionLabelActive: { color: colors.primary },
  optionSub: { ...typography.caption, textAlign: 'center' },

  freqRow: { flexDirection: 'row', gap: spacing.sm },
  freqBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
  },
  freqBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  freqLabel: { ...typography.body, fontSize: 13 },
  freqLabelActive: { color: colors.primary, fontWeight: '700' },

  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.lg,
    ...shadow.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  previewTitle: { ...typography.label, marginBottom: spacing.sm, color: colors.primary },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  previewLabel: { ...typography.caption },
  previewValue: { ...typography.bodyBold, fontSize: 14 },

  createBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  createBtnDisabled: { backgroundColor: colors.textMuted },
  createBtnText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});

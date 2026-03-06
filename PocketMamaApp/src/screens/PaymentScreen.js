import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, StatusBar, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { colors, spacing, radius, typography, shadow } from '../theme';
import { loadGroups, memberById, formatCurrency } from '../data/store';

// In a real deployment this points to your mpesa-proxy server.
const PROXY_URL = process.env.EXPO_PUBLIC_PROXY_URL || 'http://localhost:4000';

const PAYMENT_STATES = { idle: 'idle', sending: 'sending', polling: 'polling', success: 'success', failed: 'failed', error: 'error' };

export default function PaymentScreen({ route, navigation }) {
  const { groupId } = route.params;
  const [group, setGroup] = useState(null);
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const [state, setState] = useState(PAYMENT_STATES.idle);
  const [statusMsg, setStatusMsg] = useState('');
  const [checkoutId, setCheckoutId] = useState(null);

  useEffect(() => {
    loadGroups().then((groups) => {
      const g = groups.find((g) => g.id === groupId);
      if (g) {
        setGroup(g);
        setAmount(String(g.contributionAmount));
        setRef(g.name.slice(0, 12).replace(/\s+/g, '').toUpperCase());
      }
    });
  }, [groupId]);

  // Poll for payment status
  useEffect(() => {
    if (state !== PAYMENT_STATES.polling || !checkoutId) return;

    let attempts = 0;
    const maxAttempts = 15;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const res = await fetch(`${PROXY_URL}/api/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ checkoutRequestId: checkoutId }),
        });
        const data = await res.json();
        if (data.status === 'success') {
          clearInterval(interval);
          setState(PAYMENT_STATES.success);
          setStatusMsg('Payment confirmed! ✅');
        } else if (data.status === 'failed') {
          clearInterval(interval);
          setState(PAYMENT_STATES.failed);
          setStatusMsg('Payment was declined or cancelled.');
        } else if (attempts >= maxAttempts) {
          clearInterval(interval);
          setState(PAYMENT_STATES.error);
          setStatusMsg('Timed out waiting for payment confirmation. Check with your group admin.');
        } else {
          setStatusMsg(`Waiting for M-Pesa confirmation… (${attempts}/${maxAttempts})`);
        }
      } catch {
        // Network error during polling; keep trying
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [state, checkoutId]);

  async function sendPayment() {
    if (!phone || !amount || !ref || !group) return;
    setState(PAYMENT_STATES.sending);
    setStatusMsg('Sending STK push to your phone…');

    try {
      const res = await fetch(`${PROXY_URL}/api/stk-push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          amount: Number(amount),
          ref,
          providerId: group.providerId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setState(PAYMENT_STATES.error);
        setStatusMsg(data.error || 'Failed to initiate payment.');
        return;
      }

      setCheckoutId(data.checkoutRequestId);
      setState(PAYMENT_STATES.polling);
      setStatusMsg('Check your phone — enter your M-Pesa PIN to confirm.');
    } catch (e) {
      setState(PAYMENT_STATES.error);
      setStatusMsg('Network error — is the server running?');
    }
  }

  function reset() {
    setState(PAYMENT_STATES.idle);
    setStatusMsg('');
    setCheckoutId(null);
  }

  if (!group) return null;
  const isActive = state !== PAYMENT_STATES.idle;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>M-Pesa Payment</Text>
        <View style={{ width: 60 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Group info */}
          <View style={styles.groupBadge}>
            <Text style={styles.groupBadgeText}>💰 {group.name}</Text>
            <Text style={styles.groupBadgeSub}>{group.currency} · {group.providerId === 'mpesa_tz' ? '🇹🇿 Tanzania' : '🇰🇪 Kenya'}</Text>
          </View>

          {/* Status card */}
          {isActive && (
            <View style={[styles.statusCard, state === PAYMENT_STATES.success && styles.statusCardSuccess, state === PAYMENT_STATES.failed && styles.statusCardFailed, state === PAYMENT_STATES.error && styles.statusCardError]}>
              {(state === PAYMENT_STATES.sending || state === PAYMENT_STATES.polling) && (
                <ActivityIndicator color={colors.primary} style={{ marginBottom: spacing.sm }} />
              )}
              <Text style={styles.statusEmoji}>
                {state === PAYMENT_STATES.success ? '✅' : state === PAYMENT_STATES.failed ? '❌' : state === PAYMENT_STATES.error ? '⚠️' : '📱'}
              </Text>
              <Text style={styles.statusMsg}>{statusMsg}</Text>
              {(state === PAYMENT_STATES.success || state === PAYMENT_STATES.failed || state === PAYMENT_STATES.error) && (
                <TouchableOpacity style={styles.resetBtn} onPress={reset}>
                  <Text style={styles.resetBtnText}>Try again</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {!isActive && (
            <>
              <Text style={styles.label}>Phone Number (M-Pesa)</Text>
              <TextInput
                style={styles.input}
                placeholder={group.currency === 'TZS' ? '+255712345678' : '+254712345678'}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                maxLength={15}
              />

              <Text style={styles.label}>Amount ({group.currency})</Text>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                maxLength={10}
              />

              <Text style={styles.label}>Reference (max 12 chars)</Text>
              <TextInput
                style={styles.input}
                value={ref}
                onChangeText={(t) => setRef(t.slice(0, 12))}
                maxLength={12}
                autoCapitalize="characters"
              />

              <View style={styles.previewCard}>
                <Text style={styles.previewTitle}>Payment Summary</Text>
                <PreviewRow label="To" value={group.name} />
                <PreviewRow label="Amount" value={formatCurrency(Number(amount) || 0, group.currency)} />
                <PreviewRow label="Phone" value={phone || '—'} />
                <PreviewRow label="Ref" value={ref || '—'} />
              </View>

              <TouchableOpacity
                style={[styles.payBtn, (!phone || !amount) && styles.payBtnDisabled]}
                onPress={sendPayment}
                disabled={!phone || !amount}
              >
                <Text style={styles.payBtnText}>📱 Send M-Pesa Request</Text>
              </TouchableOpacity>

              <Text style={styles.hint}>
                A push notification will appear on the phone number above. Enter your M-Pesa PIN to complete the payment.
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PreviewRow({ label, value }) {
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  backText: { color: colors.white, fontSize: 17, fontWeight: '500', width: 60 },
  headerTitle: { flex: 1, color: colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center' },

  scroll: { backgroundColor: colors.background, padding: spacing.md, paddingBottom: spacing.xxl },

  groupBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  groupBadgeText: { ...typography.bodyBold, color: colors.primary },
  groupBadgeSub: { ...typography.caption, color: colors.primaryDark, marginTop: 2 },

  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    ...shadow.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusCardSuccess: { borderColor: colors.success, backgroundColor: colors.successLight },
  statusCardFailed: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
  statusCardError: { borderColor: colors.pending, backgroundColor: colors.pendingLight },
  statusEmoji: { fontSize: 40, marginBottom: spacing.sm },
  statusMsg: { ...typography.body, textAlign: 'center', color: colors.textSecondary, lineHeight: 22 },
  resetBtn: { marginTop: spacing.md, padding: spacing.sm },
  resetBtnText: { color: colors.primary, fontWeight: '700' },

  label: { ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    ...shadow.sm,
  },

  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.lg,
    ...shadow.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
  },
  previewTitle: { ...typography.label, color: colors.accent, marginBottom: spacing.sm },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  previewLabel: { ...typography.caption },
  previewValue: { ...typography.bodyBold, fontSize: 14 },

  payBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
    ...shadow.md,
  },
  payBtnDisabled: { backgroundColor: colors.textMuted },
  payBtnText: { color: colors.white, fontWeight: '700', fontSize: 16 },

  hint: { ...typography.caption, textAlign: 'center', color: colors.textMuted, marginTop: spacing.md, lineHeight: 18, paddingHorizontal: spacing.md },
});

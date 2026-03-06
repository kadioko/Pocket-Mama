import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, StatusBar, FlatList,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, typography, shadow } from '../theme';
import {
  loadGroups, saveGroups, memberById, formatCurrency,
  totalCollected, pendingCount, pickNextPayout,
} from '../data/store';

const STATUS_COLOR = {
  paid: colors.success,
  pending: colors.pending,
  failed: colors.danger,
};

export default function GroupDetailScreen({ route, navigation }) {
  const { groupId } = route.params;
  const [group, setGroup] = useState(null);

  const load = useCallback(async () => {
    const groups = await loadGroups();
    setGroup(groups.find((g) => g.id === groupId) || null);
  }, [groupId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!group) return null;

  const collected = totalCollected(group);
  const target = group.contributionAmount * group.members.length;
  const progress = target > 0 ? Math.min(collected / target, 1) : 0;
  const pending = pendingCount(group);
  const winner = memberById(group, group.currentPayoutMemberId);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {/* Custom header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{group.name}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Progress card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Cycle #{group.cycle} Progress</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <View style={styles.statRow}>
            <Stat label="Collected" value={formatCurrency(collected, group.currency)} color={colors.success} />
            <Stat label="Target" value={formatCurrency(target, group.currency)} />
            <Stat label="Pending" value={String(pending)} color={pending > 0 ? colors.danger : colors.success} />
          </View>
        </View>

        {/* Current payout winner */}
        {winner && (
          <View style={[styles.card, styles.winnerCard]}>
            <Text style={styles.winnerLabel}>🏆 Current Payout Winner</Text>
            <Text style={styles.winnerName}>{winner.avatar} {winner.name}</Text>
            <Text style={styles.winnerPhone}>{winner.phone}</Text>
            <TouchableOpacity
              style={styles.payoutBtn}
              onPress={() => navigation.navigate('Payout', { groupId: group.id })}
            >
              <Text style={styles.payoutBtnText}>🎲 Draw next winner</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Members */}
        <Text style={styles.sectionTitle}>Members ({group.members.length})</Text>
        <View style={styles.card}>
          {group.members.map((m, i) => {
            const mContribs = group.contributions.filter((c) => c.memberId === m.id);
            const mPaid = mContribs.filter((c) => c.status === 'paid').reduce((s, c) => s + c.amount, 0);
            return (
              <View key={m.id} style={[styles.memberRow, i > 0 && styles.borderTop]}>
                <Text style={styles.memberAvatar}>{m.avatar}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{m.name}</Text>
                  <Text style={styles.memberPhone}>{m.phone}</Text>
                </View>
                <Text style={styles.memberPaid}>{formatCurrency(mPaid, group.currency)}</Text>
              </View>
            );
          })}
          {group.members.length === 0 && (
            <Text style={styles.emptyText}>No members yet.</Text>
          )}
        </View>

        {/* Contributions */}
        <Text style={styles.sectionTitle}>Contributions</Text>
        <View style={styles.card}>
          {group.contributions.length === 0 ? (
            <Text style={styles.emptyText}>No contributions recorded yet.</Text>
          ) : (
            group.contributions.map((c, i) => {
              const m = memberById(group, c.memberId);
              return (
                <View key={c.id} style={[styles.contribRow, i > 0 && styles.borderTop]}>
                  <Text style={styles.contribAvatar}>{m?.avatar ?? '👤'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contribName}>{m?.name ?? 'Unknown'}</Text>
                    <Text style={styles.contribDate}>{c.date}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.contribAmount}>{formatCurrency(c.amount, group.currency)}</Text>
                    <View style={[styles.statusPill, { backgroundColor: STATUS_COLOR[c.status] + '22' }]}>
                      <Text style={[styles.statusText, { color: STATUS_COLOR[c.status] }]}>
                        {c.status}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Pay now button */}
        <TouchableOpacity
          style={styles.payNowBtn}
          onPress={() => navigation.navigate('Payment', { groupId: group.id })}
        >
          <Text style={styles.payNowText}>📱 Make M-Pesa Payment</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value, color }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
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
  backBtn: { width: 60 },
  backText: { color: colors.white, fontSize: 17, fontWeight: '500' },
  headerTitle: { flex: 1, color: colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  scroll: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xxl, backgroundColor: colors.background },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.sm,
  },
  sectionLabel: { ...typography.label, marginBottom: spacing.sm },
  sectionTitle: { ...typography.h3, marginBottom: spacing.sm, marginTop: spacing.xs },

  progressTrack: { height: 8, backgroundColor: colors.border, borderRadius: radius.full, overflow: 'hidden', marginBottom: spacing.md },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },

  statRow: { flexDirection: 'row' },
  statValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  statLabel: { ...typography.caption, marginTop: 2 },

  winnerCard: { borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.accentLight },
  winnerLabel: { ...typography.label, color: colors.accent, marginBottom: spacing.xs },
  winnerName: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
  winnerPhone: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.md },
  payoutBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  payoutBtnText: { color: colors.white, fontWeight: '700' },

  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.sm },
  memberAvatar: { fontSize: 28 },
  memberName: { ...typography.bodyBold },
  memberPhone: { ...typography.caption },
  memberPaid: { ...typography.bodyBold, color: colors.primary },

  contribRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.sm },
  contribAvatar: { fontSize: 22 },
  contribName: { ...typography.bodyBold, fontSize: 14 },
  contribDate: { ...typography.caption },
  contribAmount: { ...typography.bodyBold, fontSize: 14 },
  statusPill: { borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: 2, marginTop: 2 },
  statusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },

  borderTop: { borderTopWidth: 1, borderTopColor: colors.border },
  emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },

  payNowBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  payNowText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});

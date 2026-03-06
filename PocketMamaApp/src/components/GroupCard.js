import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, radius, shadow, typography } from '../theme';
import { totalCollected, pendingCount, formatCurrency } from '../data/store';

export default function GroupCard({ group, onPress }) {
  const collected = totalCollected(group);
  const pending = pendingCount(group);
  const target = group.contributionAmount * group.members.length;
  const progress = target > 0 ? Math.min(collected / target, 1) : 0;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.header}>
        <View style={styles.icon}>
          <Text style={styles.iconText}>💰</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name} numberOfLines={1}>{group.name}</Text>
          <Text style={styles.meta}>{group.members.length} members · {group.frequencyLabel}</Text>
        </View>
        {pending > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{pending}</Text>
          </View>
        )}
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
        <Text style={styles.progressLabel}>{Math.round(progress * 100)}%</Text>
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>Collected</Text>
          <Text style={styles.footerValue}>{formatCurrency(collected, group.currency)}</Text>
        </View>
        <View style={styles.divider} />
        <View>
          <Text style={styles.footerLabel}>Target</Text>
          <Text style={styles.footerValue}>{formatCurrency(target, group.currency)}</Text>
        </View>
        <View style={styles.divider} />
        <View>
          <Text style={styles.footerLabel}>Cycle</Text>
          <Text style={styles.footerValue}>#{group.cycle}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  iconText: { fontSize: 22 },
  headerText: { flex: 1 },
  name: { ...typography.bodyBold, fontSize: 16 },
  meta: { ...typography.caption, marginTop: 2 },
  badge: {
    backgroundColor: colors.danger,
    borderRadius: radius.full,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  progressLabel: { ...typography.caption, color: colors.primary, fontWeight: '700', minWidth: 32 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerLabel: { ...typography.caption, textAlign: 'center' },
  footerValue: { ...typography.bodyBold, fontSize: 13, textAlign: 'center', color: colors.primary },
  divider: { width: 1, height: 28, backgroundColor: colors.border, marginHorizontal: spacing.sm },
});

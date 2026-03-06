import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  StatusBar, Animated, Easing,
} from 'react-native';
import { colors, spacing, radius, typography, shadow } from '../theme';
import { loadGroups, saveGroups, pickNextPayout, memberById } from '../data/store';

export default function PayoutScreen({ route, navigation }) {
  const { groupId } = route.params;
  const [group, setGroup] = useState(null);
  const [winner, setWinner] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [displayMember, setDisplayMember] = useState(null);

  const spinAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadGroups().then((groups) => {
      const g = groups.find((g) => g.id === groupId);
      setGroup(g);
    });
  }, [groupId]);

  function roll() {
    if (!group || rolling) return;
    setRolling(true);
    setConfirmed(false);
    setWinner(null);

    const picked = pickNextPayout(group);

    // Animate through random members for suspense
    let count = 0;
    const shuffleInterval = setInterval(() => {
      const rand = group.members[Math.floor(Math.random() * group.members.length)];
      setDisplayMember(rand);
      count++;
      if (count >= 20) {
        clearInterval(shuffleInterval);
        setDisplayMember(picked);
        setWinner(picked);
        setRolling(false);

        // Pop animation
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1.3, duration: 200, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        ]).start();
      }
    }, 80);
  }

  async function confirmWinner() {
    if (!winner || !group) return;
    const groups = await loadGroups();
    const updated = groups.map((g) =>
      g.id === groupId ? { ...g, currentPayoutMemberId: winner.id, cycle: g.cycle + 1 } : g,
    );
    await saveGroups(updated);
    setConfirmed(true);
  }

  if (!group) return null;

  const currentWinner = memberById(group, group.currentPayoutMemberId);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payout Draw</Text>
        <View style={{ width: 60 }} />
      </View>

      <View style={styles.body}>
        <Text style={styles.groupName}>{group.name}</Text>
        <Text style={styles.subtitle}>Cycle #{group.cycle} · {group.members.length} members eligible</Text>

        {/* Spin wheel area */}
        <View style={styles.wheelArea}>
          {displayMember || currentWinner ? (
            <Animated.View style={[styles.memberBubble, { transform: [{ scale: scaleAnim }] }]}>
              <Text style={styles.bubbleAvatar}>
                {(displayMember || currentWinner)?.avatar}
              </Text>
              <Text style={styles.bubbleName}>
                {rolling ? (displayMember?.name ?? '…') : (winner?.name ?? currentWinner?.name ?? '—')}
              </Text>
              {!rolling && !winner && currentWinner && (
                <Text style={styles.bubbleTag}>Current winner</Text>
              )}
              {winner && !confirmed && <Text style={styles.bubbleTag}>🎉 Selected!</Text>}
              {confirmed && <Text style={[styles.bubbleTag, styles.confirmedTag]}>✅ Confirmed!</Text>}
            </Animated.View>
          ) : (
            <View style={styles.emptyBubble}>
              <Text style={styles.emptyBubbleText}>?</Text>
            </View>
          )}
        </View>

        {/* Members list */}
        <View style={styles.membersRow}>
          {group.members.map((m) => (
            <View
              key={m.id}
              style={[
                styles.memberChip,
                winner?.id === m.id && styles.memberChipWinner,
                displayMember?.id === m.id && rolling && styles.memberChipActive,
              ]}
            >
              <Text style={styles.chipAvatar}>{m.avatar}</Text>
              <Text style={styles.chipName} numberOfLines={1}>{m.name.split(' ')[0]}</Text>
            </View>
          ))}
        </View>

        {/* Action buttons */}
        {!confirmed && (
          <TouchableOpacity style={[styles.rollBtn, rolling && styles.rollBtnRolling]} onPress={roll} disabled={rolling}>
            <Text style={styles.rollBtnText}>{rolling ? '🎲 Drawing…' : '🎲 Draw Winner'}</Text>
          </TouchableOpacity>
        )}

        {winner && !confirmed && (
          <TouchableOpacity style={styles.confirmBtn} onPress={confirmWinner}>
            <Text style={styles.confirmBtnText}>✅ Confirm {winner.name} as winner</Text>
          </TouchableOpacity>
        )}

        {confirmed && (
          <View style={styles.confirmedBanner}>
            <Text style={styles.confirmedText}>Winner confirmed! Group cycle updated to #{group.cycle + 1}.</Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.doneLink}>← Back to group</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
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

  body: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    alignItems: 'center',
  },
  groupName: { ...typography.h3, marginTop: spacing.sm },
  subtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.xl },

  wheelArea: { marginBottom: spacing.xl },
  memberBubble: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.md,
  },
  bubbleAvatar: { fontSize: 52 },
  bubbleName: { color: colors.white, fontWeight: '700', fontSize: 14, marginTop: 4, textAlign: 'center', paddingHorizontal: 8 },
  bubbleTag: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 },
  confirmedTag: { color: '#A5D6A7' },
  emptyBubble: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBubbleText: { fontSize: 64, color: colors.textMuted },

  membersRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  memberChip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    minWidth: 64,
    borderWidth: 2,
    borderColor: 'transparent',
    ...shadow.sm,
  },
  memberChipWinner: { borderColor: colors.accent, backgroundColor: colors.accentLight },
  memberChipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipAvatar: { fontSize: 22 },
  chipName: { ...typography.caption, marginTop: 2, fontWeight: '600', maxWidth: 60, textAlign: 'center' },

  rollBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    ...shadow.md,
    marginBottom: spacing.md,
  },
  rollBtnRolling: { backgroundColor: colors.accent },
  rollBtnText: { color: colors.white, fontWeight: '700', fontSize: 18 },

  confirmBtn: {
    backgroundColor: colors.success,
    borderRadius: radius.full,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  confirmBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },

  confirmedBanner: { alignItems: 'center', gap: spacing.md },
  confirmedText: { ...typography.body, textAlign: 'center', color: colors.success, fontWeight: '600' },
  doneLink: { ...typography.body, color: colors.primary, fontWeight: '700' },
});

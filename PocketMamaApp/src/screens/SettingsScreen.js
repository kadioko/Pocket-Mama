import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, StatusBar, Alert, Switch,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, radius, typography, shadow } from '../theme';
import { loadSettings, saveSettings } from '../data/store';

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'sw', label: 'Kiswahili', flag: '🇹🇿' },
];

export default function SettingsScreen({ navigation }) {
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('en');
  const [saved, setSaved] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadSettings().then((s) => {
        setName(s.name || '');
        setLanguage(s.language || 'en');
      });
    }, []),
  );

  async function handleSave() {
    await saveSettings({ name: name.trim(), language });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function confirmReset() {
    Alert.alert(
      'Reset all data?',
      'This will delete all your groups and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            Alert.alert('Done', 'All data has been reset. Restart the app to see changes.');
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Section title="Profile">
          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            maxLength={40}
          />
        </Section>

        <Section title="Language">
          <View style={styles.langList}>
            {LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                style={[styles.langBtn, language === l.code && styles.langBtnActive]}
                onPress={() => setLanguage(l.code)}
              >
                <Text style={styles.langFlag}>{l.flag}</Text>
                <Text style={[styles.langLabel, language === l.code && styles.langLabelActive]}>
                  {l.label}
                </Text>
                {language === l.code && <Text style={styles.check}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </Section>

        <Section title="About">
          <InfoRow label="App" value="PocketMama" />
          <InfoRow label="Version" value="1.0.0" />
          <InfoRow label="Built for" value="Tanzania & Kenya" />
          <InfoRow label="Payment provider" value="M-Pesa (Safaricom / Vodacom)" />
        </Section>

        <Section title="Danger zone">
          <TouchableOpacity style={styles.dangerBtn} onPress={confirmReset}>
            <Text style={styles.dangerBtnText}>🗑 Reset all data</Text>
          </TouchableOpacity>
          <Text style={styles.dangerHint}>Deletes all groups, contributions, and settings.</Text>
        </Section>

        <TouchableOpacity
          style={[styles.saveBtn, saved && styles.saveBtnSuccess]}
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>{saved ? '✅ Saved!' : 'Save changes'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primary },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
  },
  headerTitle: { color: colors.white, fontSize: 22, fontWeight: '800' },

  scroll: { backgroundColor: colors.background, padding: spacing.md, paddingBottom: spacing.xxl },

  section: { marginBottom: spacing.lg },
  sectionTitle: { ...typography.label, marginBottom: spacing.sm, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionCard: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadow.sm },

  label: { ...typography.label, margin: spacing.md, marginBottom: spacing.xs },
  input: {
    margin: spacing.md,
    marginTop: 0,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
  },

  langList: { padding: spacing.sm, gap: spacing.sm },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: spacing.sm,
  },
  langBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  langFlag: { fontSize: 24 },
  langLabel: { flex: 1, ...typography.body },
  langLabelActive: { color: colors.primary, fontWeight: '700' },
  check: { color: colors.primary, fontWeight: '700', fontSize: 16 },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: { ...typography.body, color: colors.textSecondary },
  infoValue: { ...typography.bodyBold },

  dangerBtn: {
    margin: spacing.md,
    backgroundColor: colors.dangerLight,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  dangerBtnText: { color: colors.danger, fontWeight: '700' },
  dangerHint: { ...typography.caption, color: colors.textMuted, paddingHorizontal: spacing.md, paddingBottom: spacing.md, textAlign: 'center' },

  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  saveBtnSuccess: { backgroundColor: colors.success },
  saveBtnText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});

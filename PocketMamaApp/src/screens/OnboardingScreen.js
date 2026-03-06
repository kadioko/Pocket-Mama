import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { colors, spacing, radius, typography } from '../theme';
import { saveSettings, setOnboarded } from '../data/store';

const LANGUAGES = [
  { code: 'sw', label: 'Kiswahili', flag: '🇹🇿' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
];

const STEPS = ['welcome', 'name', 'language'];

export default function OnboardingScreen({ onDone }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('en');

  const current = STEPS[step];

  async function finish() {
    await saveSettings({ name: name.trim(), language });
    await setOnboarded();
    onDone();
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Progress dots */}
          <View style={styles.dots}>
            {STEPS.map((_, i) => (
              <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
            ))}
          </View>

          {current === 'welcome' && <WelcomeStep onNext={() => setStep(1)} />}
          {current === 'name' && (
            <NameStep name={name} onChange={setName} onNext={() => setStep(2)} />
          )}
          {current === 'language' && (
            <LanguageStep language={language} onChange={setLanguage} onFinish={finish} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function WelcomeStep({ onNext }) {
  return (
    <View style={styles.step}>
      <Text style={styles.emoji}>💳</Text>
      <Text style={styles.title}>Karibu PocketMama</Text>
      <Text style={styles.subtitle}>
        Your digital savings group — manage vikoba contributions, track payouts, and pay via M-Pesa.
      </Text>
      <View style={styles.features}>
        {[
          ['💰', 'Track contributions', 'Know who paid and who hasn\'t'],
          ['🎲', 'Payout randomizer', 'Fair, transparent draws'],
          ['📱', 'M-Pesa payments', 'Pay directly from the app'],
        ].map(([icon, title, desc]) => (
          <View key={title} style={styles.featureRow}>
            <Text style={styles.featureIcon}>{icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.featureTitle}>{title}</Text>
              <Text style={styles.featureDesc}>{desc}</Text>
            </View>
          </View>
        ))}
      </View>
      <TouchableOpacity style={styles.btn} onPress={onNext}>
        <Text style={styles.btnText}>Get Started →</Text>
      </TouchableOpacity>
    </View>
  );
}

function NameStep({ name, onChange, onNext }) {
  return (
    <View style={styles.step}>
      <Text style={styles.emoji}>👋</Text>
      <Text style={styles.title}>What's your name?</Text>
      <Text style={styles.subtitle}>We'll use this to personalise your experience.</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Amina"
        value={name}
        onChangeText={onChange}
        autoFocus
        maxLength={40}
        returnKeyType="next"
        onSubmitEditing={() => name.trim() && onNext()}
      />
      <TouchableOpacity
        style={[styles.btn, !name.trim() && styles.btnDisabled]}
        onPress={onNext}
        disabled={!name.trim()}
      >
        <Text style={styles.btnText}>Continue →</Text>
      </TouchableOpacity>
    </View>
  );
}

function LanguageStep({ language, onChange, onFinish }) {
  return (
    <View style={styles.step}>
      <Text style={styles.emoji}>🌍</Text>
      <Text style={styles.title}>Choose language</Text>
      <Text style={styles.subtitle}>Select your preferred language.</Text>
      <View style={styles.langList}>
        {LANGUAGES.map((l) => (
          <TouchableOpacity
            key={l.code}
            style={[styles.langBtn, language === l.code && styles.langBtnActive]}
            onPress={() => onChange(l.code)}
          >
            <Text style={styles.langFlag}>{l.flag}</Text>
            <Text style={[styles.langLabel, language === l.code && styles.langLabelActive]}>
              {l.label}
            </Text>
            {language === l.code && <Text style={styles.check}>✓</Text>}
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity style={styles.btn} onPress={onFinish}>
        <Text style={styles.btnText}>Start saving! 🎉</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: spacing.lg, paddingTop: spacing.xl },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.primary },
  step: { flex: 1, alignItems: 'center', paddingTop: spacing.lg },
  emoji: { fontSize: 64, marginBottom: spacing.lg },
  title: { ...typography.h2, textAlign: 'center', marginBottom: spacing.sm },
  subtitle: { ...typography.body, textAlign: 'center', color: colors.textSecondary, lineHeight: 22, marginBottom: spacing.xl, paddingHorizontal: spacing.md },
  features: { alignSelf: 'stretch', marginBottom: spacing.xl, gap: spacing.md },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  featureIcon: { fontSize: 24 },
  featureTitle: { ...typography.bodyBold },
  featureDesc: { ...typography.caption, marginTop: 2 },
  input: {
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    marginBottom: spacing.lg,
  },
  btn: {
    alignSelf: 'stretch',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  btnDisabled: { backgroundColor: colors.border },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  langList: { alignSelf: 'stretch', gap: spacing.sm, marginBottom: spacing.xl },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  langBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  langFlag: { fontSize: 28 },
  langLabel: { flex: 1, ...typography.bodyBold },
  langLabelActive: { color: colors.primary },
  check: { color: colors.primary, fontWeight: '700', fontSize: 16 },
});

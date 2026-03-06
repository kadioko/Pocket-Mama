import React, { useState, useEffect, Text } from 'react';
import { View, ActivityIndicator, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from './src/theme';
import { isOnboarded } from './src/data/store';

import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import GroupDetailScreen from './src/screens/GroupDetailScreen';
import AddGroupScreen from './src/screens/AddGroupScreen';
import PaymentScreen from './src/screens/PaymentScreen';
import PayoutScreen from './src/screens/PayoutScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabEmojiIcon({ emoji, focused }) {
  const { Text: RNText } = require('react-native');
  return <RNText style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{emoji}</RNText>;
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          borderTopColor: colors.border,
          paddingBottom: 4,
          height: 60,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Groups',
          tabBarIcon: ({ focused }) => <TabEmojiIcon emoji="💰" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ focused }) => <TabEmojiIcon emoji="⚙️" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen name="GroupDetail" component={GroupDetailScreen} />
      <Stack.Screen name="AddGroup" component={AddGroupScreen} options={{ presentation: 'modal' }} />
      <Stack.Screen name="Payment" component={PaymentScreen} options={{ presentation: 'modal' }} />
      <Stack.Screen name="Payout" component={PayoutScreen} options={{ presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    isOnboarded().then((done) => {
      setOnboarded(done);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary }}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator color={colors.white} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        {onboarded ? (
          <AppNavigator />
        ) : (
          <OnboardingScreen onDone={() => setOnboarded(true)} />
        )}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

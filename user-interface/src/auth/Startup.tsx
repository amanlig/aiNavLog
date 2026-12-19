import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompassIcon } from '../components/FeatureIcon';
import { usePreferences } from '../preferences/Preferences';
import { GoogleAccount, showStartupSignIn } from './GoogleAccount';

export function Startup({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState(showStartupSignIn);
  const [pending, setPending] = useState(false);
  const enter = useCallback(() => setPrompt(false), []);
  const { colors } = usePreferences();
  if (!prompt) return children;

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.brand}><CompassIcon /><Text style={styles.name}>aiNavLog</Text></View>
      <View style={[styles.panel, { backgroundColor: colors.panel }]}>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.ink }]}>Welcome aboard</Text>
        <GoogleAccount onPending={setPending} disabled={pending} onSignedIn={enter} />
        <Pressable accessibilityRole="button" disabled={pending} onPress={enter} style={styles.offline}>
          <Text style={{ color: colors.muted, fontSize: 16 }}>Continue offline</Text>
        </Pressable>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#153b5e' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 26 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { color: 'white', fontWeight: '700', fontSize: 30 },
  panel: { width: '100%', maxWidth: 420, padding: 26, borderRadius: 18, gap: 16 },
  heading: { fontSize: 26, fontWeight: '700', textAlign: 'center' },
  offline: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});

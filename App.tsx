import { useState } from 'react';
import { Alert, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import CaptureScreen from './components/CaptureScreen';
import BetaOverlay from './components/BetaOverlay';
import { analyzeWall, type BetaResult } from './lib/analyzeWall';

type Screen =
  | { kind: 'capture' }
  | { kind: 'result'; imageUri: string; result: BetaResult };

function getApiKey(): string {
  const fromEnv = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
  if (fromEnv) return fromEnv;
  const extra = (Constants.expoConfig?.extra ?? {}) as { anthropicApiKey?: string };
  return extra.anthropicApiKey ?? '';
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ kind: 'capture' });
  const [busy, setBusy] = useState(false);

  async function handleAnalyze(args: { imageUri: string; holdColor: string; grade?: string }) {
    const apiKey = getApiKey();
    if (!apiKey) {
      Alert.alert(
        'Set your API key',
        'Set EXPO_PUBLIC_ANTHROPIC_API_KEY in your environment, or app.json → expo.extra.anthropicApiKey, then restart Expo.'
      );
      return;
    }
    setBusy(true);
    try {
      const result = await analyzeWall({ ...args, apiKey });
      setScreen({ kind: 'result', imageUri: args.imageUri, result });
    } catch (e) {
      Alert.alert('Beta failed', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0b0b0d" />
      {screen.kind === 'capture' ? (
        <CaptureScreen onAnalyze={handleAnalyze} busy={busy} />
      ) : (
        <BetaOverlay
          imageUri={screen.imageUri}
          result={screen.result}
          onReset={() => setScreen({ kind: 'capture' })}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b0b0d' },
});

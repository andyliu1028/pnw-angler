import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { getStableNavigation, stableUrl } from './src/stableNavigation';

const source = { uri: stableUrl };
// Handle all navigation here so WebView does not open rejected URLs on its own.
const origins = ['*'];

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <StableScreen />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function StableScreen() {
  const [phase, setPhase] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [attempt, setAttempt] = useState(0);

  function openExternal(url: string) {
    void Linking.openURL(url).catch(() => undefined);
  }

  return (
    <View style={styles.screen}>
      <WebView
        key={attempt}
        source={source}
        originWhitelist={origins}
        incognito={false}
        cacheEnabled
        javaScriptCanOpenWindowsAutomatically={false}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        style={styles.screen}
        onShouldStartLoadWithRequest={request => {
          // iOS sends hasTargetFrame even though this WebView version omits it from its type.
          const { url, isTopFrame, hasTargetFrame, navigationType } = request as typeof request & { hasTargetFrame?: boolean };
          const action = getStableNavigation(url, {
            isTopFrame: isTopFrame || hasTargetFrame === false,
            userActivated: navigationType === 'click',
          });
          if (action === 'browser') openExternal(url);
          return action === 'webview';
        }}
        onLoadStart={() => setPhase('loading')}
        onLoad={() => setPhase(current => current === 'loading' ? 'ready' : current)}
        onError={() => setPhase('unavailable')}
        onHttpError={() => setPhase('unavailable')}
        onContentProcessDidTerminate={() => setPhase('unavailable')}
      />
      {phase !== 'ready' && (
        <View accessibilityLiveRegion="polite" style={styles.overlay}>
          {phase === 'loading' ? (
            <ActivityIndicator accessibilityLabel="Loading PNW Angler" color="#93e8dc" />
          ) : (
            <>
              <Text style={styles.heading}>PNW Angler couldn’t load</Text>
              <Text style={styles.message}>Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" style={styles.retry} onPress={() => {
                setPhase('loading');
                setAttempt(current => current + 1);
              }}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#0f172a', flex: 1 },
  screen: { backgroundColor: '#0f172a', flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    backgroundColor: '#0f172a',
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  heading: { color: '#fff', fontSize: 19, fontWeight: '700', textAlign: 'center' },
  message: { color: '#cbd5e1', fontSize: 15, textAlign: 'center' },
  retry: {
    alignItems: 'center', backgroundColor: '#0f766e', borderRadius: 10,
    justifyContent: 'center', minHeight: 44, paddingHorizontal: 18,
  },
  retryText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});

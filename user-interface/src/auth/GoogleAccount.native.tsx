import { requireOptionalNativeModule } from 'expo';
import Constants from 'expo-constants';
import { getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import { usePreferences } from '../preferences/Preferences';
import { pickAndroidAccount } from './androidGoogle';
import { restoreSession, type Session, verifyGoogle } from './google';

const key = 'ainavlog.google.v1';
const { webClientId, iosClientId } = Constants.expoConfig?.extra?.google ?? {};
const bridge = requireOptionalNativeModule<{ verifyGoogleSignature: Parameters<typeof verifyGoogle>[3] }>('AiNavLog');
const configured = webClientId && (Platform.OS !== 'ios' || iosClientId) && bridge?.verifyGoogleSignature;

export const showStartupSignIn = () => Boolean(configured);

type Props = { onPending: (pending: boolean) => void; disabled: boolean; onSignedIn?: () => void };

export function GoogleAccount(props: Props) {
  const { colors: c } = usePreferences();
  if (!configured) return <Text style={{ color: c.muted }}>Google sign-in is unavailable in this build.</Text>;
  return <Account {...props} />;
}

function Account({ onPending, disabled, onSignedIn }: Props) {
  // Delay loading the native SDK so Expo Go can still open Boat profile.
  const { GoogleOneTapSignIn: google, GoogleSignInButton, isSuccessResponse, isCancelledResponse } =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react-native-nitro-google-signin') as typeof import('react-native-nitro-google-signin');
  const { colors: c } = usePreferences();
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const [offerSheet, setOfferSheet] = useState(false);

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(key).then(raw => {
      if (!active) return;
      const saved = restoreSession(raw, webClientId);
      if (saved) {
        setSession(saved);
        onSignedIn?.();
      }
    }).catch(() => {
      if (active) setError('Could not read the saved account.');
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [onSignedIn]);

  useEffect(() => {
    if (!session) return;
    const expire = () => { if (Date.now() >= session.expires) setSession(null); };
    const timer = setTimeout(expire, Math.max(0, session.expires - Date.now()));
    const listener = AppState.addEventListener('change', expire);
    return () => { clearTimeout(timer); listener.remove(); };
  }, [session]);

  async function changeAccount(useSheet = false) {
    if (disabled || busy || pending.current) return;
    pending.current = true;
    onPending(true);
    setBusy(true);
    setError('');
    setOfferSheet(false);
    let stage: 'start' | 'verify' | 'save' = 'start';
    try {
      if (session) {
        await SecureStore.deleteItemAsync(key);
        setSession(null);
        try { await google.signOut(); }
        catch { setError('Signed out of aiNavLog. Google could not clear its account selection.'); }
        return;
      }
      const nonce = Array.from(await getRandomBytesAsync(32), b => b.toString(16).padStart(2, '0')).join('');
      google.configure({ webClientId, iosClientId, nonce });
      await google.checkPlayServices();
      let token: string;
      if (Platform.OS === 'android') {
        const result = await pickAndroidAccount(google, useSheet);
        if ('message' in result) {
          setError(result.message);
          setOfferSheet(result.offerSheet);
          return;
        }
        token = result.token;
      } else {
        const response = await google.presentExplicitSignIn();
        if (isCancelledResponse(response)) return;
        if (!isSuccessResponse(response)) throw Error('No account selected');
        token = response.data.idToken;
      }
      stage = 'verify';
      const account = await verifyGoogle(token, webClientId, nonce,
        (pem, message, signature) => bridge!.verifyGoogleSignature(pem, message, signature));
      stage = 'save';
      await SecureStore.setItemAsync(key, JSON.stringify(account), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      setSession(account);
      onSignedIn?.();
    } catch {
      if (stage !== 'start') await google.signOut().catch(() => {});
      if (session) setError('Could not sign out. Try again.');
      else if (stage === 'save') setError('Google verified your account, but the device could not save the session.');
      else if (stage === 'verify') setError('Could not verify your Google account. Check your connection and device time.');
      else setError(Platform.OS === 'android' ? 'Could not start Google sign-in. Check Google Play services.' : 'Could not start Google sign-in. Try again.');
    } finally {
      pending.current = false;
      onPending(false);
      setBusy(false);
    }
  }

  return <View style={{ gap: 10, borderTopWidth: 1, borderColor: c.line, paddingTop: 14 }}>
    {!onSignedIn && <Text style={{ color: c.ink, fontWeight: '600' }}>{session ? 'Signed in with Google' : 'Optional Google sign-in'}</Text>}
    {!!session && <Text selectable style={{ color: c.ink }}>{session.label}</Text>}
    <Text style={{ color: c.muted }}>Boat records stay on this device and remain available to anyone using the app.</Text>
    {busy ? <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>Please wait…</Text> :
      session ? <Pressable disabled={disabled} accessibilityRole="button" onPress={() => changeAccount()} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: c.accent, fontWeight: '600' }}>Sign out</Text>
      </Pressable> : <GoogleSignInButton size="standard" disabled={disabled} colorScheme="light" signInBehavior="none" onPress={() => changeAccount()} accessibilityLabel="Sign in with Google"
        style={{ maxWidth: '100%', alignSelf: 'center' }} />}
    {!!error && <Text accessibilityRole="alert" style={{ color: c.amber }}>{error}</Text>}
    {offerSheet && !session && !busy && <Pressable accessibilityRole="button" disabled={disabled}
      onPress={() => changeAccount(true)} style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ color: c.accent, fontWeight: '600' }}>Use Android account picker</Text>
    </Pressable>}
  </View>;
}

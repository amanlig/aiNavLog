import Constants from 'expo-constants';
import { Base64 } from 'js-base64';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { desktopConfig } from '../platform/desktop';
import { usePreferences } from '../preferences/Preferences';
import { type Session, verifyGoogleToken } from './google';

const client = Constants.expoConfig?.extra?.google?.webClientId;
// The Windows launcher opens the root URL. Preserve direct links to local records.
export const showStartupSignIn = () => Boolean(desktopConfig() && client && window.location.pathname === '/');

type Props = { onPending: (pending: boolean) => void; disabled: boolean; onSignedIn?: () => void };
// Keep only verified identity details in memory across profile openings.
let current: Session | null = null;

async function verifySignature(kid: string, message: string, signature: string) {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs', {
    signal: AbortSignal.timeout(15000), credentials: 'omit', redirect: 'error',
  });
  if (!response.ok) return false;
  const { keys } = await response.json();
  const jwk = keys.find((key: JsonWebKey & { kid: string }) =>
    key.kid === kid && key.kty === 'RSA' && key.use === 'sig' && key.alg === 'RS256');
  if (!jwk) return false;
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
  return crypto.subtle.verify(algorithm, key, new Uint8Array(Base64.toUint8Array(signature)), new TextEncoder().encode(message));
}

export function GoogleAccount(props: Props) {
  return desktopConfig() && client ? <DesktopAccount {...props} /> : null;
}

function DesktopAccount({ disabled, onPending, onSignedIn }: Props) {
  const { colors: c } = usePreferences();
  const [account, setAccount] = useState(() => current && current.expires > Date.now() ? current : null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!account) return;
    const timer = setTimeout(() => {
      current = null;
      setAccount(null);
    }, Math.max(0, account.expires - Date.now()));
    return () => clearTimeout(timer);
  }, [account]);

  const frame = useRef<HTMLIFrameElement>(null);
  const [nonce, setNonce] = useState(() => crypto.randomUUID());
  const origin = 'http://localhost:' + window.location.port;
  const params = new URLSearchParams({ client, nonce });
  useEffect(() => {
    if (disabled || account || pending) return;
    let consumed = false;
    async function receive(event: MessageEvent) {
      if (consumed || event.origin !== origin || !frame.current || event.source !== frame.current.contentWindow ||
          typeof event.data?.credential !== 'string') return;
      consumed = true;
      setPending(true);
      onPending(true);
      setError('');
      try {
        current = await verifyGoogleToken(event.data.credential, client, nonce, verifySignature);
        setAccount(current);
        onSignedIn?.();
      } catch {
        setNonce(crypto.randomUUID());
        setError('Could not verify your Google account. Check your connection and try again.');
      } finally {
        setPending(false);
        onPending(false);
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [account, disabled, nonce, onPending, onSignedIn, origin, pending]);

  function signOut() {
    current = null;
    setAccount(null);
    setNonce(crypto.randomUUID());
  }

  return <View style={{ gap: 10, borderTopWidth: 1, borderColor: c.line, paddingTop: 14 }}>
    {!onSignedIn && <Text style={{ color: c.ink, fontWeight: '600' }}>{account ? 'Signed in with Google' : 'Optional Google sign-in'}</Text>}
    {!!account && <Text selectable style={{ color: c.ink }}>{account.label}</Text>}
    <Text style={{ color: c.muted }}>Boat records stay on this device and remain available to anyone using the app.</Text>
    {account ? <Pressable disabled={disabled} accessibilityRole="button" onPress={signOut}
      style={{ backgroundColor: c.soft, borderRadius: 10, padding: 14, alignItems: 'center' }}>
      <Text style={{ color: c.accent, fontWeight: '600' }}>Sign out</Text>
    </Pressable> : pending ? <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>Verifying account…</Text> :
      <iframe key={nonce} ref={frame} title="Google sign-in" src={origin + '/google#' + params}
        allow="identity-credentials-get" hidden={disabled} style={{ border: 0, width: '100%', height: 46 }} />}
    {!!error && <Text accessibilityRole="alert" style={{ color: c.amber }}>{error}</Text>}
  </View>;
}

import type { OneTapResponse } from 'react-native-nitro-google-signin';

type Picker = {
  presentExplicitSignIn(): Promise<OneTapResponse>;
  createAccount(): Promise<OneTapResponse>;
};

// The SDK calls the all-accounts Credential Manager sheet "createAccount".
// Never reopen either chooser automatically after a cancellation.
export async function pickAndroidAccount(google: Picker, useSheet: boolean) {
  try {
    const response = useSheet ? await google.createAccount() : await google.presentExplicitSignIn();
    if (response.type === 'success' && response.data?.idToken) return { token: response.data.idToken };
    return androidPickerError(response.type, useSheet);
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    return androidPickerError(code, useSheet);
  }
}

function androidPickerError(code: unknown, useSheet: boolean) {
  if (code === 'DEVELOPER_ERROR') {
    return { message: 'Google rejected this app’s Android registration. Check the package and Play signing certificate.', offerSheet: false };
  }
  if (code === 'noSavedCredentialFound') {
    return { message: 'No eligible account was found. Check the Google accounts in Android Settings.', offerSheet: !useSheet };
  }
  if (code === 'cancelled' || code === 'SIGN_IN_CANCELLED') {
    return {
      message: useSheet ? 'No account was returned. If you selected one, check Google Play services and the app’s Android registration.'
        : 'Google sign-in closed without returning an account. If you selected one, try the Android account picker below.',
      offerSheet: !useSheet,
    };
  }
  return { message: 'Android could not complete account selection. Check that Google Play services is up to date.', offerSheet: !useSheet };
}

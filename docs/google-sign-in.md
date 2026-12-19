# Google sign-in for the aiNavLog prototype

Choose Continue with Google at startup or Continue offline. Boat profile also offers sign-in and sign-out. Configured mobile builds resume a valid saved session. Sign-in and sign-out take effect independently of saving boat preferences. Signing in requires internet access. It does not upload, claim, sync or restrict boat records. Everyone using this installation can still access the same local data. The standalone web export does not offer sign-in.

## Windows 0.1.20

Register `http://localhost:49378` under Authorized JavaScript origins on the same Web OAuth client. No redirect URI is required for this popup flow. The Edge app serves the main UI on 127.0.0.1 and embeds the Google button in an isolated localhost frame. Selecting it opens Google directly. Only the sign-in page is served on that hostname. The app checks the sending window and origin, verifies the signature with Web Crypto and Google's public keys, then applies the shared token checks. Identity stays in memory until expiry, reload, exit or sign-out. Closing Google leaves the welcome screen available. The button loads from Google when the welcome screen opens. Continue offline works even when it cannot load.

## Mobile OAuth configuration

1. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview?project=528769301349) using an account with access to the aiNavLog project. Complete branding with the app name, support email and contact email. Choose External for personal Google accounts. During testing add the intended accounts under [Audience](https://console.cloud.google.com/auth/audience?project=528769301349).
2. Under [Clients](https://console.cloud.google.com/auth/clients?project=528769301349), create a Web application client for the mobile ID token audience. Retain the Windows JavaScript origin above. Leave redirect URIs empty. Use only the public client ID. No client secret, service-account file or Firebase configuration is needed.
3. Create an iOS client with bundle ID `com.kodekomplete.com.ainavlog`. Expo derives the callback scheme from this ID.
4. Create an Android client with package `com.kodekomplete.com.ainavlog` and the SHA-1 of the app signing certificate in Play Console under App integrity → App signing. For a directly installed or debug build, register a separate client for each different signing certificate. Android client IDs are registered with Google only.
5. The public Web and iOS IDs in `user-interface/app.config.js` use project number `528769301349`. The earlier project displayed aiMoney consent. Verify that Google displays aiNavLog before accepting. The configuration rejects mismatched project prefixes and duplicate Web and iOS IDs. The release scripts disable dotenv. Rebuild after changing an embedded ID. Registering the existing Android package and signing certificate in Google Cloud alone needs no new build. Expo Go cannot run this flow.

See [Google client setup](https://support.google.com/cloud/answer/15549257), [Android certificates](https://developers.google.com/android/guides/client-auth) and [Expo Google authentication](https://docs.expo.dev/guides/google-authentication/).

## Verification and limits

The native picker receives a fresh nonce. The app checks the Google ID token signature against Google's HTTPS certificate endpoint using Android and Apple security APIs. It checks issuer, audience, nonce, time and subject before saving the subject, display label, audience and expiry in SecureStore. The SDK manages its own credential cache. The profile restores the local session offline until token expiry. There is no background refresh or online revocation check. A server must independently verify identity before granting server access. Local data ownership, recovery and authorization remain separate decisions.

Test on both signed mobile builds with existing equipment and service history. Cancel the picker, retry, verify the account label, close and reopen the app offline, and verify expiry and sign-out across restarts. Confirm that cancelling profile edits does not revert account changes and that boat data remains unchanged. Test a second account only with data suitable for sharing on the device.

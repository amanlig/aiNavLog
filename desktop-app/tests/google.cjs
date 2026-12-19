// Exercise the actual loopback origins, embedded Google button, signature checks and UI with a local test issuer.
const { chromium } = require('playwright');
const { generateKeyPairSync, sign } = require('node:crypto');
const assert = require('node:assert/strict');
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const encode = data => Buffer.from(JSON.stringify(data)).toString('base64url');
const key = { ...publicKey.export({ format: 'jwk' }), kid: 'test', alg: 'RS256', use: 'sig' };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext({ viewport: { width: 800, height: 640 } });
    let offline = false;
    await context.route('https://accounts.google.com/gsi/client', route => offline ? route.abort() : route.fulfill({
      contentType: 'text/javascript',
      body: `window.google={accounts:{id:{
        initialize:options=>window.options=options,
        renderButton:container=>{
          const button=document.createElement('button');
          button.textContent='Continue with Google';
          button.onclick=()=>{ if(window.token) window.options.callback({credential:window.token}); };
          container.append(button);
        }
      }}}`,
    }));
    await context.route('https://www.googleapis.com/oauth2/v3/certs', route => route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' }, json: { keys: [key] },
    }));
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const button = name => page.getByRole('button', { name });
    await page.goto(process.env.ENGINE_TEST_ORIGIN);
    const welcome = page.getByRole('heading', { name: 'Welcome aboard' });
    await welcome.waitFor();
    assert.equal(await button(/Boat profile/).count(), 0);
    const frame = page.frameLocator('iframe[title="Google sign-in"]');
    const google = frame.getByRole('button', { name: 'Continue with Google' });
    await google.waitFor();
    assert.equal(await button('Continue with Google').count(), 0);
    assert.equal(await google.evaluate(() => typeof window.__AINAVLOG_DESKTOP__), 'undefined');
    const root = await google.evaluate(() => location.origin);
    assert.equal((await context.request.get(root + '/')).status(), 403);
    await google.click(); // No callback if the user cancels.
    await welcome.waitFor();
    assert.equal(context.pages().length, 1);
    for (const valid of [false, true]) {
      const { client_id, nonce } = await google.evaluate(() => window.options);
      assert.equal(client_id, '528769301349-3ibvaq5b5hosb61pifeajub6rlnpl2gm.apps.googleusercontent.com');
      const iat = Math.floor(Date.now() / 1000);
      const claims = { iat, exp: iat + 3600, iss: 'accounts.google.com', sub: 'test', aud: client_id,
        nonce: valid ? nonce : 'wrong', email: 'boater@example.org' };
      const message = encode({ kid: key.kid, alg: key.alg }) + '.' + encode(claims);
      const credential = message + '.' + sign('sha256', Buffer.from(message), privateKey).toString('base64url');
      await google.evaluate((_, jwt) => { window.token = jwt; }, credential);
      await google.click();
      if (valid) {
        await page.getByText('Your boat at a glance').waitFor();
        await button(/Boat profile/).click();
        await page.getByText('boater@example.org').waitFor();
      } else {
        await page.getByText(/Could not verify/).waitFor();
        await welcome.waitFor();
      }
    }
    await button('Cancel').click();
    await button(/Boat profile/).click();
    await button('Sign out').click();
    await google.waitFor();
    assert.equal(await page.getByText('boater@example.org').count(), 0);
    await page.setViewportSize({width: 360, height: 480});
    offline = true;
    await page.reload();
    await welcome.waitFor();
    await frame.getByRole('button', {name: /Retry/}).waitFor();
    await button('Continue offline').click();
    offline = false;
    await button(/Boat profile/).click();
    await google.waitFor();
    console.log('Passed startup, offline access, single-click frame isolation, cancel, nonce rejection, verified Google fixture, profile reopen and sign-out');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

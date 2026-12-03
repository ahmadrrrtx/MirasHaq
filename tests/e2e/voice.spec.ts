import { test, expect, type Page } from '@playwright/test';

// Phase 2 acceptance (UI level): push-to-talk → transcript lands EDITABLE in the
// composer (never auto-send); permission-denied / offline / 413 / empty all show a
// human notice with a typing fallback. Real-audio → transcript is proven at API level
// (see test notes: gTTS Urdu + English samples posted to /api/transcribe).

test.setTimeout(60_000);

const VOICE_OK_STUB = `
(() => {
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  class FakeRecorder {
    constructor() { this.state = 'inactive'; this.ondataavailable = null; this.onstop = null; }
    static isTypeSupported() { return true; }
    start() { this.state = 'recording'; }
    stop() {
      this.state = 'inactive';
      const blob = new Blob([new Uint8Array(32)], { type: 'audio/webm' });
      if (this.ondataavailable) this.ondataavailable({ data: blob });
      if (this.onstop) this.onstop();
    }
  }
  window.MediaRecorder = FakeRecorder;
  void gum;
})();
`;

const GUM_DENIED_STUB = `
(() => {
  class FakeRecorder {
    constructor() { this.state = 'inactive'; }
    static isTypeSupported() { return true; }
    start() {}
    stop() {}
  }
  window.MediaRecorder = FakeRecorder;
  navigator.mediaDevices.getUserMedia = async () => {
    const e = new Error('Permission denied');
    e.name = 'NotAllowedError';
    throw e;
  };
})();
`;

async function gotoAgent(page: Page) {
  await page.goto('/agent');
  await expect(page.getByTestId('voice-mic')).toBeVisible();
}

test('push-to-talk transcript lands editable in composer — never auto-sent', async ({ page }) => {
  await page.addInitScript(VOICE_OK_STUB);
  let postedLang = '';
  await page.route('**/api/transcribe', async (route) => {
    // multipart body — pull the `lang` field out of the raw payload
    const buf = route.request().postDataBuffer();
    const m = buf ? /name="lang"\r\n\r\n([^\r\n]*)/.exec(buf.toString('utf8')) : null;
    postedLang = m?.[1] ?? '';
    await route.fulfill({ json: { text: 'میرا نام احمد ہے' } });
  });

  await gotoAgent(page);
  await expect(page.getByTestId('voice-lang')).toHaveValue('auto');

  // language hint selector → ur
  await page.getByTestId('voice-lang').selectOption('ur');

  await page.getByTestId('voice-mic').click();
  await expect(page.getByTestId('voice-timer')).toBeVisible(); // listening state + timer
  await page.getByTestId('voice-mic').click(); // stop → processing → transcribe

  const input = page.locator('#agent-input');
  await expect(input).toHaveValue('میرا نام احمد ہے');
  await expect(page.getByText('Transcript added')).toBeVisible();

  // never auto-send: composer still holds the text after a beat (send() would clear it)
  await page.waitForTimeout(700);
  await expect(input).toHaveValue('میرا نام احمد ہے');
  expect(postedLang).toBe('ur');

  // user confirms/edits by typing more, then sends normally
  await input.fill('میرا نام احمد ہے، دو بھائی');
  await expect(input).toHaveValue('میرا نام احمد ہے، دو بھائی');
});

test('mic permission denied → clear error + typing fallback', async ({ page }) => {
  await page.addInitScript(GUM_DENIED_STUB);
  await gotoAgent(page);

  await page.getByTestId('voice-mic').click();
  await expect(page.getByText('Mic permission blocked')).toBeVisible();
  await expect(page.getByText(/type instead/)).toBeVisible();

  // typing fallback works immediately
  const input = page.locator('#agent-input');
  await input.fill('main khud type kar leta hoon');
  await expect(input).toHaveValue('main khud type kar leta hoon');
});

test('airplane mode → clear offline message', async ({ page, context }) => {
  await page.addInitScript(VOICE_OK_STUB);
  await gotoAgent(page);
  await context.setOffline(true);

  await page.getByTestId('voice-mic').click();
  await expect(page.getByText(/You’re offline/)).toBeVisible();
  await expect(page.getByText(/Type instead/)).toBeVisible();
});

test('413 too-large → human message with typing fallback', async ({ page }) => {
  await page.addInitScript(VOICE_OK_STUB);
  await page.route('**/api/transcribe', (route) =>
    route.fulfill({ status: 413, json: { error: 'file_too_large' } })
  );
  await gotoAgent(page);

  await page.getByTestId('voice-mic').click();
  await expect(page.getByTestId('voice-timer')).toBeVisible();
  await page.getByTestId('voice-mic').click();
  await expect(page.getByText(/keep it under 60 seconds/)).toBeVisible();
  await expect(page.getByText(/type instead/)).toBeVisible();
});

test('empty transcript → "couldn’t hear anything" + typing fallback', async ({ page }) => {
  await page.addInitScript(VOICE_OK_STUB);
  await page.route('**/api/transcribe', (route) =>
    route.fulfill({ json: { text: '   ' } })
  );
  await gotoAgent(page);

  await page.getByTestId('voice-mic').click();
  await page.getByTestId('voice-mic').click();
  await expect(page.getByText(/Couldn’t hear anything/)).toBeVisible();
});

test('Web Speech kept only as feature-detected enhancement; recording timer counts', async ({ page }) => {
  await page.addInitScript(VOICE_OK_STUB);
  await gotoAgent(page);

  // enhancement button present only when SpeechRecognition exists (Chromium: yes)
  await expect(page.getByTestId('webspeech-mic')).toBeVisible();

  // listening timer appears and ticks up to 0:01
  await page.getByTestId('voice-mic').click();
  await expect(page.getByTestId('voice-timer')).toBeVisible();
  await expect(page.getByTestId('voice-timer')).toHaveText('0:01', { timeout: 4_000 });
  await page.getByTestId('voice-mic').click();
});

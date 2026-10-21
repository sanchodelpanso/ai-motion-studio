import { test, expect, type Page } from '@playwright/test';

async function fakeStream(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { streams: { url: string; onopen?: () => void; onmessage?: (event: { data: string }) => void; onerror?: () => void; closed: boolean }[]; EventSource: unknown };
    w.streams = [];
    w.EventSource = class {
      onopen?: () => void; onmessage?: (event: { data: string }) => void; onerror?: () => void;
      closed = false;
      constructor(public url: string) { w.streams.push(this); setTimeout(() => this.onopen?.(), 0); }
      close() { this.closed = true; }
    };
  });
}
async function emit(page: Page, payload: unknown) {
  await page.evaluate(payload => {
    const w = window as unknown as { streams: { onmessage?: (event: { data: string }) => void }[] };
    w.streams.at(-1)!.onmessage?.({ data: JSON.stringify(payload) });
  }, payload);
}
const run = { id: 'run-one', revision: 0, engine: 'mlx', model: 'test-model', source: 'POST /api/shots/build', board: 'arrays', started: Date.now(), updated: Date.now(), state: 'running', phase: 'thinking', input: 'Draw an array', thinking: 'Exposed provider text', output: '', logs: 'Tool event' };

test('global Dev displays incremental logs and terminal errors, and is usable on narrow screens', async ({ page }, info) => {
  await fakeStream(page);
  await page.route('**/api/dev/history/**', route => route.fulfill({ json: {
    ...run, id: 'old-run', historical: true, state: 'completed', phase: 'completed', model: 'old-model',
    input: 'Saved input', thinking: 'Saved thinking', output: 'Saved output', logs: 'Saved tools',
  } }));
  await page.goto('/dev.html');
  await expect(page.getByRole('status')).toHaveText('● Live');
  await emit(page, { runs: [run], ids: [run.id], jobs: [{ id: 'job', title: 'Drawing scenes', board: 'arrays', phase: 'drawing', started: Date.now() }], history: [{
    id: 'old-run', historyId: 'model:old.json', revision: 0, engine: 'ollama', model: 'old-model', source: 'Saved call', started: Date.now() - 60_000, updated: Date.now() - 50_000,
    finished: Date.now() - 50_000, state: 'completed', phase: 'completed', historical: true,
  }] });
  await expect(page.getByText('Drawing scenes', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Input' }).click();
  await expect(page.locator('#dev-log')).toHaveText('Draw an array');
  await page.getByRole('tab', { name: 'Thinking' }).click();
  await expect(page.locator('#dev-log')).toHaveText('Exposed provider text');
  await page.getByRole('tab', { name: 'Output' }).click();
  await emit(page, { runs: [{ ...run, revision: 1, phase: 'writing', output: 'Streaming answer' }], ids: [run.id], jobs: [] });
  await expect(page.locator('#dev-log')).toHaveText('Streaming answer');
  // A jobs-only update must not erase a call's retained log channels.
  await emit(page, { runs: [], ids: [run.id], jobs: [] });
  await expect(page.locator('#dev-log')).toHaveText('Streaming answer');
  await emit(page, { runs: [{ ...run, revision: 2, state: 'failed', phase: 'failed', error: 'Provider disconnected', output: 'Streaming answer' }], ids: [run.id], jobs: [] });
  await expect(page.getByRole('alert')).toHaveText('Provider disconnected');
  await page.getByRole('button', { name: /old-model/ }).click();
  await expect(page.locator('#dev-log')).toHaveText('Saved output');
  await page.getByRole('tab', { name: 'Input' }).click();
  await expect(page.locator('#dev-log')).toHaveText('Saved input');
  await page.screenshot({ path: info.outputPath('dev-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 760, height: 950 });
  await expect(page.locator('#dev-log')).toBeVisible();
  expect(await page.locator('.dev-console').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('storyboard monitor subscribes only to its board and closes when leaving; top navigation links to global Dev', async ({ page }) => {
  await fakeStream(page);
  await page.goto('/storyboard.html?board=arrays');
  await page.getByRole('tab', { name: 'Technical details', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Live' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { streams: { url: string }[] }).streams.at(-1)?.url)).toBe('/api/dev/events?board=arrays');
  await page.getByRole('tab', { name: '2D animatic', exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { streams: { closed: boolean }[] }).streams.at(-1)?.closed)).toBe(true);
  await page.getByRole('link', { name: 'Dev', exact: true }).click();
  await expect(page).toHaveURL(/dev\.html$/);
});

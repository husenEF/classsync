import {expect, test, type Page} from '@playwright/test';

/**
 * Opening a sync link, against the real build and the real service worker.
 *
 * The link carries santri names and attendance. These check the three places
 * it could be left behind that no unit test can see: the requests that reach
 * the web host, the browser's history, and the offline cache.
 */

const data = {
  app: 'ClassSync',
  version: '2.2',
  exportedAt: 0,
  absensi: [{tanggal: '2026-12-01', peserta: ['Siti Rahasia'], createdAt: 0}],
  schedules: [],
  students: [],
};
const code = encodeURIComponent(Buffer.from(JSON.stringify(data)).toString('base64'));

/** The app's own address and nothing more. On GitHub Actions the build lives under /<repo>/. */
const clean = (url: URL) => /^\/([^/]+\/)?$/.test(url.pathname) && !url.search && !url.hash;

/** Everything about the page's requests that the web host gets to read. */
function watchRequests(page: Page) {
  const seen: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    seen.push(url.pathname + url.search, request.headers().referer ?? '');
  });
  return seen;
}

const cachedAddresses = (page: Page) =>
  page.evaluate(async () => {
    const addresses: string[] = [];
    for (const name of await caches.keys()) {
      for (const request of await (await caches.open(name)).keys()) addresses.push(request.url);
    }
    return addresses;
  });

/** Open the app and wait until the service worker answers for it. */
async function install(page: Page) {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, {once: true}),
      );
    }
  });
}

test('a new link never reaches the web host', async ({page}) => {
  const seen = watchRequests(page);
  await page.goto(`/#sync=${code}`);

  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('1 sesi presensi');
  await expect(page).toHaveURL(clean);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.join('\n')).not.toContain(code);

  await dialog.getByRole('button', {name: 'Gabungkan data'}).click();
  await page.getByRole('button', {name: 'Riwayat', exact: true}).click();
  await expect(page.getByText('Siti Rahasia').first()).toBeVisible();
});

for (const [name, link] of [
  ['a new link', `/#sync=${code}`],
  ['a link from an earlier version', `/?sync=${code}`],
]) {
  test(`${name} leaves nothing in the history or the offline cache`, async ({page}) => {
    await install(page);
    // Through another page, so this is a real page load in both cases.
    await page.goto('about:blank');
    await page.goto(link);

    await expect(page.getByRole('alertdialog')).toContainText('1 sesi presensi');
    await expect(page).toHaveURL(clean);
    await page.waitForLoadState('networkidle');

    const addresses = await cachedAddresses(page);
    expect(addresses.length).toBeGreaterThan(0);
    expect(addresses.filter((a) => a.includes('sync=') || a.includes(code))).toEqual([]);

    await page.goBack();
    await page.goForward();
    await expect(page).toHaveURL(clean);
    await expect(page.getByRole('button', {name: 'Riwayat', exact: true})).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  });
}

test('an address cached by an earlier version is removed on update', async ({page}) => {
  await install(page);
  await page.evaluate(async (old) => {
    const [name] = await caches.keys();
    await (await caches.open(name)).put(old, new Response('old shell'));
    // The same worker installed afresh is what an update amounts to.
    await (await navigator.serviceWorker.ready).unregister();
  }, `/?sync=${code}`);
  expect((await cachedAddresses(page)).some((a) => a.includes('sync='))).toBe(true);

  await page.reload();
  await expect
    .poll(async () => (await cachedAddresses(page)).filter((a) => a.includes('sync=')))
    .toEqual([]);
});

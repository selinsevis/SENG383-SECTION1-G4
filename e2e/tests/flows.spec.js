const { test, expect } = require('@playwright/test');
async function login(page, email, password = 'Demo1234!') {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
}
async function logout(page) { await page.getByRole('button', { name: 'Log out', exact: true }).click(); await expect(page).toHaveURL(/\/login$/); }
const tab = (page, name) => page.getByRole('navigation', { name: 'Çocuk paneli' }).getByRole('button', { name, exact: true }).click();

test('M7 updates overall and per-area completion when the selected week changes', async ({ page, request }) => {
  const password = 'Demo1234!';
  const headersFor = async (email) => {
    const response = await request.post('/api/auth/login', { data: { email, password } });
    expect(response.ok()).toBeTruthy();
    const { token } = await response.json();
    return { Authorization: `Bearer ${token}` };
  };
  const parent = await headersFor('parent@demo.test');
  const child = await headersFor('child@demo.test');
  const fixtures = [
    { area: 'motor', dueDate: '2020-12-28', completed: true },
    { area: 'motor', dueDate: '2021-01-03', completed: false },
    { area: 'language', dueDate: '2020-12-30', completed: true },
    { area: 'language', dueDate: '2021-01-04', completed: false },
  ];
  for (const { area, dueDate, completed } of fixtures) {
    const response = await request.post('/api/children/1/tasks', {
      headers: parent,
      data: { title: `Statistics fixture ${dueDate}`, description: 'Synthetic task', area, dueDate },
    });
    expect(response.status()).toBe(201);
    const { id } = await response.json();
    if (completed) {
      const completion = await request.patch(`/api/tasks/${id}/complete`, { headers: child });
      expect(completion.ok()).toBeTruthy();
    }
  }

  await page.clock.setFixedTime(new Date(2021, 0, 1, 12));
  await login(page, 'parent@demo.test');
  const panel = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Haftalık istatistikler', exact: true }),
  });
  await expect(panel.locator('.stats-hero')).toContainText('%66.7');
  await expect(panel.getByRole('progressbar', { name: 'Motor' })).toHaveAttribute('value', '50');
  await expect(panel.getByRole('progressbar', { name: 'Dil' })).toHaveAttribute('value', '100');
  await page.getByLabel('Yıl', { exact: true }).selectOption('2021');
  await page.getByLabel('Hafta', { exact: true }).selectOption('1');
  await expect(panel.locator('.stats-hero')).toContainText('%0');
  await expect(panel.locator('.stats-hero')).toContainText('1 görevin 0 tanesi tamamlandı.');
  await expect(panel.getByRole('progressbar', { name: 'Dil' })).toHaveAttribute('value', '0');
});

test('login rejects wrong password and restores the correct role on reload', async ({ page }) => {
  await login(page, 'parent@demo.test', 'wrong');
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
  await login(page, 'parent@demo.test');
  await expect(page.getByRole('heading', { name: 'Parent dashboard', exact: true })).toBeVisible();
  await page.reload(); await expect(page).toHaveURL(/\/parent$/);
  await page.goto('/specialist'); await expect(page).toHaveURL(/\/parent$/);
});

test('Flow 1: parent links a specialist, unlink revokes the same specialist token', async ({ page, request }) => {
  const response = await request.post('http://localhost:3100/api/auth/login', { data: { email: 'psychologist@demo.test', password: 'Demo1234!' } });
  const { token } = await response.json();
  await login(page, 'parent@demo.test'); await tab(page, 'Uzman erişimi');
  await page.getByLabel('Specialist email', { exact: true }).fill('psychologist@demo.test');
  await page.getByLabel('Type', { exact: true }).selectOption('psychologist');
  await page.getByRole('button', { name: 'Link specialist', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'psychologist@demo.test' });
  await expect(row).toBeVisible();
  expect((await request.get('http://localhost:3100/api/children/1/tasks', { headers: { Authorization: `Bearer ${token}` } })).status()).toBe(200);
  await row.getByRole('button', { name: 'Unlink', exact: true }).click();
  await row.getByRole('button', { name: 'Yes, unlink', exact: true }).click();
  await expect(row).toHaveCount(0);
  expect((await request.get('http://localhost:3100/api/children/1/tasks', { headers: { Authorization: `Bearer ${token}` } })).status()).toBe(403);
});

test('Flow 2: specialist assigns a task, child completes it and specialist sees done', async ({ page }) => {
  await login(page, 'teacher@demo.test'); await tab(page, 'Takvim ve görevler');
  await page.getByLabel('Görev başlığı', { exact: true }).fill('E2E reading task');
  await page.getByLabel('Görev açıklaması', { exact: true }).fill('Synthetic reading exercise');
  await page.getByRole('button', { name: 'Assign task', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E reading task', exact: true })).toBeVisible();
  await logout(page); await login(page, 'child@demo.test');
  const row = page.locator('.task-row').filter({ hasText: 'E2E reading task' });
  await row.getByRole('button', { name: 'Mark as done', exact: true }).click();
  await expect(row.getByText('Tamamlandı', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Undone · Yapılmadı', exact: true }).click();
  await expect(row.getByText('Bekliyor', { exact: true })).toBeVisible();
  await page.reload();
  await expect(row.getByText('Bekliyor', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Mark as done', exact: true }).click();
  await expect(row.getByText('Tamamlandı', { exact: true })).toBeVisible();
  await logout(page); await login(page, 'teacher@demo.test'); await tab(page, 'Atadığım görevler');
  await expect(page.locator('.task-row').filter({ hasText: 'E2E reading task' }).getByText('done', { exact: true })).toBeVisible();
});

test('Flow 3: mock summary has sources, source details, feedback and saved history', async ({ page }) => {
  await login(page, 'parent@demo.test'); await tab(page, 'AI özeti');
  await page.getByRole('button', { name: 'Özet oluştur', exact: true }).click();
  await expect(page.getByText('AI-generated · mock · parent', { exact: true })).toBeVisible();
  await page.locator('.source-list button').first().click();
  await expect(page.getByLabel('Kaynak kayıt', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Yararlı', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Yararlı', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload(); await tab(page, 'AI özeti');
  await expect(page.getByText('AI-generated · mock · parent', { exact: true })).toBeVisible();
});

test('calendar, document upload/download and statistics are connected to the child', async ({ page, request }) => {
  await login(page, 'parent@demo.test'); await tab(page, 'Takvim ve görevler');
  await expect(page.locator('.workspace-toolbar').getByLabel('Yıl', { exact: true })).toHaveCount(0);
  await expect(page.locator('.calendar-day')).toHaveCount(42);
  await page.getByRole('button', { name: 'Sonraki ay', exact: true }).click();
  await page.getByRole('button', { name: 'Önceki ay', exact: true }).click();
  await page.getByLabel('Etkinlik başlığı', { exact: true }).fill('E2E weekly activity');
  await page.getByRole('button', { name: 'Etkinliği kaydet', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E weekly activity', exact: true })).toBeVisible();
  await expect(page.locator('.calendar-event').filter({ hasText: 'E2E weekly activity' })).toBeVisible();
  await tab(page, 'Belgeler');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jLz8AAAAASUVORK5CYII=', 'base64');
  await page.getByLabel('PDF veya resim', { exact: true }).setInputFiles({ name: 'synthetic.png', mimeType: 'image/png', buffer: png });
  const uploaded = page.waitForResponse((response) => response.request().method() === 'POST' &&
    new URL(response.url()).pathname === '/api/children/1/documents');
  await page.getByRole('button', { name: 'Belge yükle', exact: true }).click();
  const upload = await uploaded;
  expect(upload.status()).toBe(201);
  const { id, uploadedAt } = await upload.json();
  const documentRow = page.locator('.document-row').filter({ hasText: 'synthetic.png' });
  await expect(documentRow).toContainText('image/png');
  await expect(documentRow).toContainText('Ayşe Demo (Parent)');
  await expect(documentRow).toContainText(uploadedAt);
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Görüntüle', exact: true }).click();
  const preview = await popup;
  await expect(preview.locator('img')).toBeVisible();
  await preview.close();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'İndir', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('synthetic.png');
  await tab(page, 'Genel bakış'); await expect(page.getByRole('heading', { name: 'Haftalık istatistikler', exact: true })).toBeVisible();

  const loginResponse = await request.post('/api/auth/login', {
    data: { email: 'child@demo.test', password: 'Demo1234!' },
  });
  expect(loginResponse.ok()).toBeTruthy();
  const { token } = await loginResponse.json();
  for (const path of ['/api/children/1/documents', `/api/documents/${id}/view`, `/api/documents/${id}/download`]) {
    const response = await request.get(path, { headers: { Authorization: `Bearer ${token}` } });
    expect(response.status()).toBe(403);
  }
});

test('admin previews actual role permissions and mobile layout stays within viewport', async ({ page }) => {
  await login(page, 'admin@admin.com', 'admin');
  const bar = page.getByRole('complementary', { name: 'Admin rol testi' });
  await bar.getByRole('button', { name: 'Çocuk', exact: true }).click(); await expect(page).toHaveURL(/\/child$/);
  await expect(page.getByRole('button', { name: 'Belgeler', exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await bar.getByRole('button', { name: 'Admin', exact: true }).click(); await expect(page).toHaveURL(/\/admin$/);
});

test('M5 specialist writes an evaluation and parent reads it in the selected week', async ({ page }) => {
  await login(page, 'teacher@demo.test'); await tab(page, 'Değerlendirmeler');
  await page.getByLabel('Değerlendirme', { exact: true }).fill('E2E synthetic weekly observation');
  await page.getByRole('button', { name: 'Değerlendirmeyi kaydet', exact: true }).click();
  await expect(page.locator('.evaluation-content').filter({ hasText: 'E2E synthetic weekly observation' })).toBeVisible();
  await logout(page); await login(page, 'parent@demo.test'); await tab(page, 'Değerlendirmeler');
  await expect(page.locator('.evaluation-content').filter({ hasText: 'E2E synthetic weekly observation' })).toBeVisible();
  await expect(page.locator('textarea')).toHaveCount(0);
  await page.getByLabel('Yıl', { exact: true }).fill('2025');
  await expect(page.getByText('Bu hafta için henüz değerlendirme yok.', { exact: true })).toBeVisible();
});

test('M5 edited evaluation is marked "Düzenlendi" and stays hidden from the child', async ({ page, request }) => {
  await login(page, 'teacher@demo.test'); await tab(page, 'Değerlendirmeler');
  const field = page.getByLabel('Değerlendirme', { exact: true });
  const save = page.getByRole('button', { name: 'Değerlendirmeyi kaydet', exact: true });
  await field.fill('E2E M5 first observation'); await save.click();
  await expect(page.getByRole('heading', { name: 'Değerlendirmeni düzenle', exact: true })).toBeVisible();
  await field.fill('E2E M5 edited observation'); await save.click();
  const entry = page.locator('.evaluation-entry').filter({ hasText: 'E2E M5 edited observation' });
  await expect(entry).toContainText('Düzenlendi');
  await expect(page.locator('.evaluation-content').filter({ hasText: 'E2E M5 first observation' })).toHaveCount(0);

  await logout(page); await login(page, 'parent@demo.test'); await tab(page, 'Değerlendirmeler');
  await expect(page.locator('.evaluation-entry').filter({ hasText: 'E2E M5 edited observation' })).toContainText('Düzenlendi');

  await logout(page); await login(page, 'child@demo.test');
  await expect(page).toHaveURL(/\/child$/);
  await expect(page.getByRole('button', { name: 'Değerlendirmeler', exact: true })).toHaveCount(0);
  await expect(page.getByText('E2E M5 edited observation')).toHaveCount(0);
  const childLogin = await request.post('/api/auth/login', { data: { email: 'child@demo.test', password: 'Demo1234!' } });
  const { token } = await childLogin.json();
  const api = await request.get('/api/children/1/entries', { headers: { Authorization: `Bearer ${token}` } });
  expect(api.status()).toBe(403);
});

test('parent creates a child account and the child logs in to complete its assigned task', async ({ page }) => {
  await login(page, 'parent@demo.test');
  await page.locator('.add-child-disclosure > summary').click();
  await page.getByLabel('Çocuğun adı', { exact: true }).fill('Deniz');
  await page.getByLabel('Çocuğun soyadı', { exact: true }).fill('Demo');
  await page.getByLabel('Çocuğun e-postası', { exact: true }).fill('new-child@demo.test');
  await page.getByLabel('Çocuğun şifresi', { exact: true }).fill('ChildDemo123!');
  await page.getByRole('button', { name: 'Add child', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Deniz Demo ve giriş hesabı oluşturuldu.');
  await tab(page, 'Takvim ve görevler');
  await page.getByLabel('Görev başlığı', { exact: true }).fill('New child reading');
  await page.getByLabel('Görev açıklaması', { exact: true }).fill('Synthetic child account task');
  await page.getByRole('button', { name: 'Assign task', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'New child reading', exact: true })).toBeVisible();
  await logout(page);
  await login(page, 'new-child@demo.test', 'ChildDemo123!');
  await expect(page).toHaveURL(/\/child$/);
  const task = page.locator('.task-row').filter({ hasText: 'New child reading' });
  await task.getByRole('button', { name: 'Mark as done', exact: true }).click();
  await expect(task.getByText('Tamamlandı', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Belgeler', exact: true })).toHaveCount(0);
  await page.reload();
  await expect(task.getByText('Tamamlandı', { exact: true })).toBeVisible();
});

test('M3 lists the selected ISO week and opens the current week for the child', async ({ page, request }) => {
  await page.clock.setFixedTime(new Date(2021, 0, 1, 12));
  const response = await request.post('/api/auth/login', {
    data: { email: 'parent@demo.test', password: 'Demo1234!' },
  });
  expect(response.ok()).toBeTruthy();
  const { token } = await response.json();
  const events = [
    { title: 'Weekly schedule Monday', startsAt: '2020-12-28T09:00' },
    { title: 'Weekly schedule Friday', startsAt: '2021-01-01T10:00' },
    { title: 'Weekly schedule next week', startsAt: '2021-01-04T10:00' },
  ];
  for (const event of events) {
    const created = await request.post('/api/children/1/events', {
      headers: { Authorization: `Bearer ${token}` },
      data: event,
    });
    expect(created.status()).toBe(201);
  }

  await login(page, 'teacher@demo.test');
  await tab(page, 'Takvim ve görevler');
  await page.getByRole('button', { name: /^2021-01-01,/ }).click();
  await page.getByRole('button', { name: 'Haftalık', exact: true }).click();
  const title = (name) => page.getByRole('heading', { name, exact: true });
  await expect(page.getByLabel('Yıl', { exact: true })).toHaveValue('2020');
  await expect(page.getByLabel('Hafta', { exact: true })).toHaveValue('53');
  await expect(page.locator('.event-row h3')).toHaveText(events.slice(0, 2).map(({ title }) => title));
  await page.getByLabel('Yıl', { exact: true }).selectOption('2021');
  await page.getByLabel('Hafta', { exact: true }).selectOption('1');
  await expect(title(events[2].title)).toBeVisible();
  await expect(title(events[1].title)).toHaveCount(0);

  await logout(page);
  await login(page, 'child@demo.test');
  await expect(title('Bu haftaki etkinliklerim')).toBeVisible();
  await expect(page.locator('.event-row h3')).toHaveText(events.slice(0, 2).map(({ title }) => title));
});

import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const USER = process.env.KC_USER || 'maratkaz';
const PASS = process.env.KC_PASS || '123123';
const OUT = path.resolve('docs/screenshots');
const SLOW = 600;

await mkdir(OUT, { recursive: true });

const shots = [];
async function shot(page, name, label) {
  const file = path.join(OUT, `${name}.png`);
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(SLOW);
  // Hide any open notification/message popups
  await page.evaluate(() => {
    document.querySelectorAll('.ant-notification, .ant-message').forEach(n => n.remove());
  }).catch(() => {});
  await page.screenshot({ path: file, fullPage: true });
  shots.push({ name, label, file: `screenshots/${name}.png` });
  console.log('OK', name, '-', label);
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
const page = await ctx.newPage();

// 1. Auto redirect to Keycloak
await page.goto(`${BASE}/`);
await page.waitForURL(/\/realms\/ordix\/protocol\/openid-connect\/auth/, { timeout: 15000 });
await shot(page, '01-keycloak-login', 'Вход через Keycloak (SSO)');

await page.fill('#username', USER);
await page.fill('#password', PASS);
await Promise.all([
  page.waitForURL(u => !u.toString().includes('/realms/'), { timeout: 15000 }),
  page.click('#kc-login').catch(() => page.click('button[type=submit]')),
]);
await page.waitForLoadState('networkidle').catch(() => {});

// 2. Companies
await page.goto(`${BASE}/companies`, { waitUntil: 'networkidle' });
await shot(page, '03-companies', 'Список компаний');

// company details (click eye button on first row)
const eyeBtn = page.locator('table tbody tr').first().locator('button').nth(0);
if (await eyeBtn.count()) {
  await eyeBtn.click();
  await page.waitForLoadState('networkidle').catch(() => {});
  await shot(page, '04-company-details', 'Карточка компании');
  await page.goBack();
}

// company members
await page.goto(`${BASE}/companies`, { waitUntil: 'networkidle' });
const membersBtn = page.locator('table tbody tr').first().locator('button').nth(1);
if (await membersBtn.count()) {
  await membersBtn.click();
  await page.waitForLoadState('networkidle').catch(() => {});
  await shot(page, '05-company-members', 'Участники компании');
}

// 3. Projects
await page.goto(`${BASE}/projects`, { waitUntil: 'networkidle' });
await shot(page, '06-projects-empty', 'Список проектов');

// Create project if none
const noData = await page.locator('text=Нет данных').count();
if (noData > 0) {
  await page.click('button:has-text("Добавить проект")');
  await page.waitForTimeout(400);
  await shot(page, '07-project-create-modal', 'Модал создания проекта');
  await page.locator('.ant-modal input[placeholder*="азвани"]').first().fill('Demo Project');
  await page.locator('.ant-modal input[placeholder*="DSB"]').first().fill('DEMO');
  await page.locator('.ant-modal textarea').first().fill('Демонстрационный проект').catch(() => {});
  // Pick first company in select
  await page.locator('.ant-modal .ant-select').last().click();
  await page.waitForTimeout(300);
  await page.locator('.ant-select-item-option').first().click();
  await page.click('.ant-modal button.ant-btn-primary');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(800);
  await shot(page, '08-projects-with-data', 'Проекты после создания');
}

// Project details
await page.getByText('Demo Project', { exact: true }).first().click();
await page.waitForLoadState('networkidle').catch(() => {});
await page.waitForTimeout(5000); // wait for toast notifications to fade
await page.waitForLoadState('networkidle').catch(() => {});
await page.waitForTimeout(800);
await shot(page, '09-project-details', 'Доска задач проекта');
const url = page.url();
const code = url.split('/projects/')[1]?.split('/')[0];
if (code) {
    await page.goto(`${BASE}/projects/${code}/members`, { waitUntil: 'networkidle' });
    await shot(page, '10-project-members', 'Участники проекта');

    await page.goto(`${BASE}/projects/${code}/sprints`, { waitUntil: 'networkidle' });
    await shot(page, '11-sprints', 'Список спринтов');

    await page.goto(`${BASE}/projects/${code}/statistics`, { waitUntil: 'networkidle' });
    await shot(page, '12-statistics', 'Статистика проекта');
}

// Profile
await page.goto(`${BASE}/profile`, { waitUntil: 'networkidle' });
await shot(page, '13-profile', 'Профиль пользователя');

await browser.close();
await writeFile(path.join(OUT, 'manifest.json'), JSON.stringify(shots, null, 2));
console.log('DONE', shots.length, 'shots');

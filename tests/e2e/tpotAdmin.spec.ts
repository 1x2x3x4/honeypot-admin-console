import { execFileSync } from 'node:child_process'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

const apiBaseUrl = process.env.TPOT_API_BASE_URL || 'http://127.0.0.1:8002'
const adminUsername = 'e2e_ops_admin'
const adminPassword = 'StrongPass123'
const adminEmail = 'e2e-ops-admin@example.com'
const userStorageKey = 'sys-v3.0.2-user'

function collectBrowserErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

function ensureAdminAccount() {
  const script = `
import sys
from pathlib import Path

repo_root = Path(r"C:\\Users\\ASUS\\Desktop\\map-dashboard")
backend_dir = repo_root / "backend"
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from sqlalchemy import select

from app.core.database import SessionLocal
from app.models.user import AdminUser
from app.services.auth_service import ensure_auth_schema, hash_password

db = SessionLocal()
ensure_auth_schema(db)
user = db.scalar(select(AdminUser).where(AdminUser.username == "${adminUsername}"))
if user is None:
    user = AdminUser(
        username="${adminUsername}",
        email="${adminEmail}",
        password_hash=hash_password("${adminPassword}"),
        role="R_ADMIN",
        is_active=True,
    )
    db.add(user)
else:
    user.email = "${adminEmail}"
    user.password_hash = hash_password("${adminPassword}")
    user.role = "R_ADMIN"
    user.is_active = True
db.commit()
db.close()
`
  execFileSync('python', ['-c', script], {
    cwd: 'C:\\Users\\ASUS\\Desktop\\map-dashboard',
    stdio: 'pipe',
  })
}

async function loginAdmin(request: APIRequestContext) {
  ensureAdminAccount()

  const loginResponse = await request.post(`${apiBaseUrl}/api/auth/login`, {
    data: {
      userName: adminUsername,
      password: adminPassword,
    },
  })
  expect(loginResponse.ok()).toBe(true)
  const loginData = await loginResponse.json()
  const token = loginData.data.token as string
  const refreshToken = loginData.data.refreshToken as string

  const userInfoResponse = await request.get(`${apiBaseUrl}/api/user/info`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  expect(userInfoResponse.ok()).toBe(true)
  const userInfoPayload = await userInfoResponse.json()

  return {
    token,
    refreshToken,
    userInfo: userInfoPayload.data,
  }
}

async function seedAdminSession(
  page: Page,
  session: Awaited<ReturnType<typeof loginAdmin>>,
) {
  await page.addInitScript(
    ({ key, payload }) => {
      localStorage.setItem(key, JSON.stringify(payload))
    },
    {
      key: userStorageKey,
      payload: {
        language: 'zh',
        isLogin: true,
        isLock: false,
        lockPassword: '',
        info: session.userInfo,
        searchHistory: [],
        accessToken: session.token,
        refreshToken: session.refreshToken,
      },
    },
  )
}

test.beforeEach(async ({ page, request }) => {
  const session = await loginAdmin(request)
  await page.route('**/api/**', async (route) => {
    const headers = {
      ...route.request().headers(),
      Authorization: `Bearer ${session.token}`,
    }
    await route.continue({ headers })
  })
  await seedAdminSession(page, session)
})

test('Admin and MySQL-backed attack logs load without browser errors', async ({
  page,
  request,
}) => {
  const session = await loginAdmin(request)
  const browserErrors = collectBrowserErrors(page)
  const apiResponse = await request.get(
    `${apiBaseUrl}/api/admin/security/attack-logs?page=1&page_size=20&range=24h`,
    {
      headers: {
        Authorization: `Bearer ${session.token}`,
      },
    },
  )
  expect(apiResponse.ok()).toBe(true)
  const apiData = await apiResponse.json()
  expect(apiData.total).toBeGreaterThan(0)
  expect(apiData.items.length).toBeGreaterThan(0)

  const pageResponse = page.waitForResponse((response) =>
    response.url().includes('/api/admin/security/attack-logs'),
  )
  await page.goto('/#/security/attack-logs')
  await expect(page.locator('.attack-log-page')).toBeVisible()
  expect((await pageResponse).ok()).toBe(true)
  await expect(page.getByText(apiData.items[0].src_ip, { exact: true }).first()).toBeVisible()

  expect(browserErrors).toEqual([])
})

test('notification center opens and reports the real Redis WebSocket transport', async ({
  page,
}) => {
  const browserErrors = collectBrowserErrors(page)
  await page.goto('/#/security/overview')
  await expect(page.locator('.notice-button')).toBeVisible()

  await page.locator('.notice-button').click()
  const panel = page.locator('.art-notification-panel')
  await expect(panel).toBeVisible()
  await expect(panel).toContainText('安全运营')
  await expect(panel).toContainText('Redis', { timeout: 30_000 })

  expect(browserErrors).toEqual([])
})

test('ops overview and collector detail keep separate responsibilities', async ({
  page,
}) => {
  const browserErrors = collectBrowserErrors(page)

  await page.goto('/#/ops/system-info')
  const systemInfo = page.locator('.system-info-page')
  await expect(systemInfo).toBeVisible()
  await expect(systemInfo.locator('.page-title')).toContainText('系统运维总览')
  await expect(systemInfo).toContainText('主机资源概览')
  await expect(systemInfo).not.toContainText('运行状态解释')

  await page.goto('/#/ops/collector-status')
  const collector = page.locator('.collector-page')
  await expect(collector).toBeVisible()
  await expect(collector.locator('.page-title')).toContainText('采集链路详情')
  await expect(collector).toContainText('运行状态解释')
  await expect(collector).toContainText('传输方式：redis')
  await expect(collector.locator('.metric-grid')).toHaveCount(0)

  expect(browserErrors).toEqual([])
})

test('AI assistant opens from the header and returns live security operations analysis', async ({
  page,
}) => {
  const browserErrors = collectBrowserErrors(page)
  await page.goto('/#/security/overview')
  await page.locator('.chat-button').click()

  await expect(page.getByText('安全运营 AI 助手', { exact: true })).toBeVisible()
  const responsePromise = page.waitForResponse((response) =>
    response.url().includes('/api/admin/assistant/chat'),
  )
  await page.getByRole('button', { name: '总结最近24小时攻击' }).first().click()

  const response = await responsePromise
  expect(response.ok()).toBe(true)
  const payload = await response.json()
  expect(payload.intent).toBe('attacks')
  await expect(page.getByText(payload.answer, { exact: true })).toBeVisible()
  const storedMessages = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('tpot-ai-assistant') || '[]'),
  )
  expect(storedMessages.at(-1)?.content).toBe(payload.answer)

  expect(browserErrors).toEqual([])
})

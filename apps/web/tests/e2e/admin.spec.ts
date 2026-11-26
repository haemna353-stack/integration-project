import { test, expect } from '@playwright/test';

test.describe('Admin Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@example.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/admin\/dashboard/);
  });

  test('admin login accesses admin dashboard', async ({ page }) => {
    await expect(page.locator('[data-testid="admin-dashboard"]')).toBeVisible();
  });

  test('dashboard shows KPIs', async ({ page }) => {
    await expect(page.locator('[data-testid="kpi-total-users"]')).toBeVisible();
    await expect(page.locator('[data-testid="kpi-total-orders"]')).toBeVisible();
    await expect(page.locator('[data-testid="kpi-total-revenue"]')).toBeVisible();
    await expect(page.locator('[data-testid="kpi-conversion-rate"]')).toBeVisible();
  });

  test('products CRUD: list products', async ({ page }) => {
    await page.goto('/admin/products');
    await expect(page.locator('[data-testid="products-table"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-row"]').first()).toBeVisible();
  });

  test('products CRUD: create product', async ({ page }) => {
    await page.goto('/admin/products');
    await page.click('[data-testid="create-product"]');
    await page.fill('[data-testid="product-name"]', 'Test Product');
    await page.fill('[data-testid="product-price"]', '99.99');
    await page.fill('[data-testid="product-description"]', 'Test description');
    await page.selectOption('[data-testid="product-category"]', 'electronics');
    await page.fill('[data-testid="product-stock"]', '100');
    await page.click('[data-testid="save-product"]');
    await expect(page.locator('text=Product created')).toBeVisible();
  });

  test('orders management: view orders', async ({ page }) => {
    await page.goto('/admin/orders');
    await expect(page.locator('[data-testid="orders-table"]')).toBeVisible();
  });

  test('users management: view users', async ({ page }) => {
    await page.goto('/admin/users');
    await expect(page.locator('[data-testid="users-table"]')).toBeVisible();
  });

  test('analytics page loads charts', async ({ page }) => {
    await page.goto('/admin/analytics');
    await expect(page.locator('[data-testid="analytics-charts"]')).toBeVisible();
    await expect(page.locator('[data-testid="ai-metrics"]')).toBeVisible();
  });
});

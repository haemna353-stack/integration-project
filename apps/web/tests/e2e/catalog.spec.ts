import { test, expect } from '@playwright/test';

test.describe('Catalog', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
    await page.goto('/client/catalog');
  });

  test('load catalog page displays products', async ({ page }) => {
    await expect(page.locator('[data-testid="product-grid"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible();
  });

  test('search products filters results', async ({ page }) => {
    await page.fill('[data-testid="search-input"]', 'laptop');
    await page.press('[data-testid="search-input"]', 'Enter');
    await expect(page.locator('[data-testid="product-card"]')).toContainText(/laptop/i);
  });

  test('category filter filters results', async ({ page }) => {
    await page.selectOption('[data-testid="category-select"]', 'electronics');
    await expect(page.locator('[data-testid="product-card"]')).toContainText(/electronics/i);
  });

  test('price range filter filters results', async ({ page }) => {
    await page.fill('[data-testid="min-price"]', '10');
    await page.fill('[data-testid="max-price"]', '100');
    await page.click('[data-testid="apply-filters"]');
    const prices = await page.locator('[data-testid="product-price"]').allTextContents();
    for (const price of prices) {
      const value = parseFloat(price.replace(/[^0-9.]/g, ''));
      expect(value).toBeGreaterThanOrEqual(10);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  test('sort options change order', async ({ page }) => {
    await page.selectOption('[data-testid="sort-select"]', 'price-asc');
    const prices = await page.locator('[data-testid="product-price"]').allTextContents();
    const values = prices.map(p => parseFloat(p.replace(/[^0-9.]/g, '')));
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThanOrEqual(values[i - 1]);
    }
  });

  test('pagination loads next page', async ({ page }) => {
    await page.click('[data-testid="next-page"]');
    await expect(page.locator('[data-testid="product-card"]').first()).toBeVisible();
  });

  test('clear filters resets to all products', async ({ page }) => {
    await page.fill('[data-testid="search-input"]', 'laptop');
    await page.press('[data-testid="search-input"]', 'Enter');
    await page.click('[data-testid="clear-filters"]');
    await expect(page.locator('[data-testid="search-input"]')).toHaveValue('');
  });
});

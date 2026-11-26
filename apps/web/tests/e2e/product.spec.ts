import { test, expect } from '@playwright/test';

test.describe('Product Detail', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
    await page.goto('/client/catalog');
    await page.click('[data-testid="product-card"] >> nth=0');
  });

  test('load product page displays product info', async ({ page }) => {
    await expect(page.locator('[data-testid="product-name"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-price"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-description"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-image"]')).toBeVisible();
  });

  test('similar products carousel displays recommendations', async ({ page }) => {
    await expect(page.locator('[data-testid="similar-products"]')).toBeVisible();
    await expect(page.locator('[data-testid="similar-product-card"]').first()).toBeVisible();
  });

  test('add to cart from product page updates cart count', async ({ page }) => {
    const initialCount = await page.locator('[data-testid="cart-count"]').textContent();
    await page.click('[data-testid="add-to-cart"]');
    const newCount = await page.locator('[data-testid="cart-count"]').textContent();
    expect(parseInt(newCount || '0')).toBeGreaterThan(parseInt(initialCount || '0'));
  });
});

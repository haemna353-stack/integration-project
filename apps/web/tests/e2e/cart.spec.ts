import { test, expect } from '@playwright/test';

test.describe('Cart', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
    await page.goto('/client/cart');
  });

  test('add item to cart appears in cart', async ({ page }) => {
    await page.goto('/client/catalog');
    await page.click('[data-testid="add-to-cart"] >> nth=0');
    await page.goto('/client/cart');
    await expect(page.locator('[data-testid="cart-item"]').first()).toBeVisible();
  });

  test('update quantity updates total', async ({ page }) => {
    // Ensure we have items in cart
    await page.goto('/client/catalog');
    await page.click('[data-testid="add-to-cart"] >> nth=0');
    await page.goto('/client/cart');
    
    const initialTotal = await page.locator('[data-testid="cart-total"]').textContent();
    await page.click('[data-testid="increase-qty"] >> nth=0');
    const newTotal = await page.locator('[data-testid="cart-total"]').textContent();
    expect(parseFloat(newTotal?.replace(/[^0-9.]/g, '') || '0')).toBeGreaterThan(parseFloat(initialTotal?.replace(/[^0-9.]/g, '') || '0'));
  });

  test('remove item removes from cart', async ({ page }) => {
    await page.goto('/client/catalog');
    await page.click('[data-testid="add-to-cart"] >> nth=0');
    await page.goto('/client/cart');
    await page.click('[data-testid="remove-item"] >> nth=0');
    await expect(page.locator('[data-testid="empty-cart"]')).toBeVisible();
  });

  test('empty cart shows empty state', async ({ page }) => {
    await page.goto('/client/cart');
    // If cart has items, remove them
    const removeButtons = page.locator('[data-testid="remove-item"]');
    const count = await removeButtons.count();
    for (let i = 0; i < count; i++) {
      await removeButtons.first().click();
    }
    await expect(page.locator('[data-testid="empty-cart"]')).toBeVisible();
  });
});

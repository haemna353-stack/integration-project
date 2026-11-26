import { test, expect } from '@playwright/test';

test.describe('Checkout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
    // Add item to cart first
    await page.goto('/client/catalog');
    await page.click('[data-testid="add-to-cart"] >> nth=0');
  });

  test('checkout with items shows order summary', async ({ page }) => {
    await page.goto('/client/checkout');
    await expect(page.locator('[data-testid="order-summary"]')).toBeVisible();
    await expect(page.locator('[data-testid="checkout-item"]').first()).toBeVisible();
  });

  test('fill shipping info proceeds to payment', async ({ page }) => {
    await page.goto('/client/checkout');
    await page.fill('[data-testid="shipping-name"]', 'Test User');
    await page.fill('[data-testid="shipping-email"]', 'test@example.com');
    await page.fill('[data-testid="shipping-address"]', '123 Test St');
    await page.fill('[data-testid="shipping-city"]', 'Test City');
    await page.fill('[data-testid="shipping-zip"]', '12345');
    await page.fill('[data-testid="shipping-country"]', 'US');
    await page.click('[data-testid="continue-to-payment"]');
    await expect(page.locator('[data-testid="payment-form"]')).toBeVisible();
  });

  test('simulated payment creates order', async ({ page }) => {
    await page.goto('/client/checkout');
    // Fill shipping
    await page.fill('[data-testid="shipping-name"]', 'Test User');
    await page.fill('[data-testid="shipping-email"]', 'test@example.com');
    await page.fill('[data-testid="shipping-address"]', '123 Test St');
    await page.fill('[data-testid="shipping-city"]', 'Test City');
    await page.fill('[data-testid="shipping-zip"]', '12345');
    await page.fill('[data-testid="shipping-country"]', 'US');
    await page.click('[data-testid="continue-to-payment"]');
    // Simulated payment
    await page.fill('[data-testid="card-number"]', '4242424242424242');
    await page.fill('[data-testid="card-expiry"]', '12/25');
    await page.fill('[data-testid="card-cvc"]', '123');
    await page.click('[data-testid="pay-button"]');
    // Order confirmation
    await expect(page.locator('[data-testid="order-confirmation"]')).toBeVisible();
    await expect(page.locator('[data-testid="order-id"]')).toBeVisible();
  });

  test('empty cart checkout redirects to catalog', async ({ page }) => {
    // Clear cart first
    await page.goto('/client/cart');
    const removeButtons = page.locator('[data-testid="remove-item"]');
    const count = await removeButtons.count();
    for (let i = 0; i < count; i++) {
      await removeButtons.first().click();
    }
    await page.goto('/client/checkout');
    await expect(page).toHaveURL(/\/client\/catalog/);
  });
});

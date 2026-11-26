import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('login with valid credentials redirects to client dashboard', async ({ page }) => {
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
  });

  test('login with invalid credentials shows error', async ({ page }) => {
    await page.fill('input[name="email"]', 'wrong@example.com');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Invalid credentials')).toBeVisible();
  });

  test('register new user redirects to dashboard', async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[name="email"]', `newuser${Date.now()}@example.com`);
    await page.fill('input[name="password"]', 'password123');
    await page.fill('input[name="confirmPassword"]', 'password123');
    await page.fill('input[name="fullName"]', 'Test User');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
  });

  test('logout redirects to login', async ({ page }) => {
    // First login
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
    
    // Then logout
    await page.click('button:has-text("Logout")');
    await expect(page).toHaveURL(/\/login/);
  });

  test('protected route access without auth redirects to login', async ({ page }) => {
    await page.goto('/client/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('auth route access while logged in redirects to dashboard', async ({ page }) => {
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/client\/dashboard/);
    
    await page.goto('/login');
    await expect(page).toHaveURL(/\/client\/dashboard/);
  });
});

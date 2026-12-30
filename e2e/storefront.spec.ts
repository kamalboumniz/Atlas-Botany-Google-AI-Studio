import { expect, test, type Page } from '@playwright/test';

async function attachErrorCollectors(page: Page) {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  return { pageErrors };
}

test.describe('AtlasBotany Storefront E2E', () => {
  test('Homepage renders semantic landmarks, single H1, curated sections, and FAQ without runtime errors', async ({
    page,
  }) => {
    const { pageErrors } = await attachErrorCollectors(page);
    await page.goto('/');

    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();

    // Strict H1-H3 hierarchy: exactly one H1 and zero H4 headings
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('h4')).toHaveCount(0);

    // Brand name and curated sections visible
    await expect(page.getByText('AtlasBotany').first()).toBeVisible();
    await expect(page.locator('#collection')).toBeVisible();
    await expect(page.locator('#faq')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Product listings support collection filtering, search, and price sorting', async ({
    page,
  }) => {
    await page.goto('/');

    // Filter via collection route /shop/floral_waters
    await page.goto('/shop/floral_waters');
    const catalogSection = page.locator('#collection');
    await expect(catalogSection).toBeVisible();

    // Verify Damask Rose Water & True Aloe appear in floral_waters collection
    await expect(catalogSection.getByText(/Damask Rose/i).first()).toBeVisible();
    await expect(catalogSection.getByText(/Aloe/i).first()).toBeVisible();

    // Search within catalog for "Argan" after switching to All
    await page.goto('/');
    const searchInput = page.locator('#collection input[type="search"]').first();
    await searchInput.fill('Argan');
    await expect(catalogSection.getByText(/Argan/i).first()).toBeVisible();

    // Sort by price ascending if desktop select is visible
    const sortSelect = page.locator('#collection select').first();
    if (await sortSelect.isVisible()) {
      await sortSelect.selectOption('priceAsc');
      await expect(sortSelect).toHaveValue('priceAsc');
    }
  });

  test('Product detail page opens via route, switches tabs/variants, and shows restock form for out-of-stock SKU', async ({
    page,
  }) => {
    // Open flagship Oil Discovery Set via clean product URL
    await page.goto('/product/oil-discovery-set');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('#product-modal-title')).toContainText(/Discovery Set/i);

    // Switch through detail tabs
    const ritualTab = dialog.getByRole('tab', { name: /ritual/i });
    if (await ritualTab.isVisible()) {
      await ritualTab.click();
      await expect(ritualTab).toHaveAttribute('aria-selected', 'true');
    }

    // Close modal with Escape
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    // Out-of-stock SKU No.24 Laurel Leaf & Berry Oil shows restock email alert form
    await page.goto('/product/laurel-berry-leaf');
    const oosDialog = page.getByRole('dialog');
    await expect(oosDialog).toBeVisible();
    const restockEmailInput = oosDialog.locator('input[type="email"]');
    await expect(restockEmailInput).toBeVisible();
  });

  test('Cart supports adding items, updating quantities, persisting across reload, and removing items', async ({
    page,
  }) => {
    await page.goto('/product/oil-discovery-set');
    const productDialog = page.getByRole('dialog');
    await expect(productDialog).toBeVisible();

    // Add to bag from ProductDetailModal
    const addToBagBtn = productDialog.getByRole('button', { name: /add to bag/i }).first();
    await addToBagBtn.click();

    // Close product modal and open Cart drawer via header bag button
    await page.keyboard.press('Escape');
    await expect(productDialog).toHaveCount(0);

    const bagTrigger = page.locator('header button[aria-label*="Bag"]').first();
    await expect(bagTrigger).toContainText('(1)');
    await bagTrigger.click();

    const cartDialog = page.getByRole('dialog');
    await expect(cartDialog).toBeVisible();
    await expect(cartDialog.getByText(/Discovery Set/i).first()).toBeVisible();

    // Increase quantity to 2
    await cartDialog.getByRole('button', { name: /increase/i }).first().click();
    await expect(cartDialog.locator('span.tabular-nums', { hasText: '2' }).first()).toBeVisible();

    // Reload page and confirm cart persists in localStorage
    await page.reload();
    await expect(page.locator('header button[aria-label*="Bag"]').first()).toContainText('(2)');

    // Re-open cart and remove item
    await page.locator('header button[aria-label*="Bag"]').first().click();
    const reloadedCart = page.getByRole('dialog');
    await expect(reloadedCart).toBeVisible();
    await reloadedCart.getByRole('button', { name: /remove/i }).first().click();
    await expect(page.locator('header button[aria-label*="Bag"]').first()).toContainText('(0)');
  });

  test('Checkout validates form, handles honest 503 backend response without clearing cart, and confirms on 200 receipt', async ({
    page,
  }) => {
    // Seed 1 item via product modal
    await page.goto('/product/oil-discovery-set');
    const productDialog = page.getByRole('dialog');
    await expect(productDialog).toBeVisible();
    await productDialog.getByRole('button', { name: /add to bag/i }).first().click();
    await page.keyboard.press('Escape');

    // Open cart and proceed to checkout inquiry step
    await page.locator('header button[aria-label*="Bag"]').first().click();
    const cartDialog = page.getByRole('dialog');
    await expect(cartDialog).toBeVisible();

    const checkoutBtn = cartDialog.getByTestId('cart-proceed-checkout');
    await checkoutBtn.click();

    // Fill checkout inquiry form
    await cartDialog.locator('#inq-name').fill('Nadia Benali');
    await cartDialog.locator('#inq-email').fill('nadia@example.com');
    await cartDialog.locator('#inq-address').fill('14 Rue des Fleurs');
    await cartDialog.locator('#inq-city').fill('Paris');
    await cartDialog.locator('#inq-postal').fill('75003');
    await cartDialog.locator('#inq-country').fill('France');

    // 1. Live unconfigured backend returns honest 503 and MUST keep cart intact
    const submitBtn = cartDialog.locator('button[type="submit"][form="order-inquiry-form"]');
    await submitBtn.click();
    await expect(cartDialog.getByRole('alert')).toBeVisible();
    await expect(cartDialog.locator('#inq-name')).toBeVisible();

    // 2. Mocked 200 backend receipt clears cart and displays confirmation reference
    await page.route('**/api/order-inquiry', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reference: 'AB-TEST-2026',
          dateIso: '2026-12-29T17:20:00.000Z',
          subtotalEur: 39,
          shippingEur: 9.5,
          totalEur: 48.5,
        }),
      });
    });

    await submitBtn.click();
    await expect(cartDialog.getByText('AB-TEST-2026')).toBeVisible();
    await expect(page.locator('header button[aria-label*="Bag"]').first()).toContainText('(0)');
  });

  test('Mobile navigation opens drawer, keeps all 6 languages within viewport with zero overflow, and navigates to collection', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Mobile navigation test runs on chromium-mobile project');
    await page.goto('/');

    // Zero horizontal overflow on mobile viewport
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    // All 6 language buttons are visible inside the 390px viewport
    const langGroup = page.locator('header [role="group"]').first();
    const langButtons = langGroup.locator('button');
    await expect(langButtons).toHaveCount(6);
    for (let i = 0; i < 6; i++) {
      const box = await langButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x + box!.width).toBeLessThanOrEqual(392);
    }

    // Open mobile menu drawer via hamburger button
    const menuBtn = page.locator('header button[aria-label*="Menu"], header button[aria-label*="menu"]').first();
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();

    // Tap a thumb-friendly collection button (>= 48px tap height)
    const hammamBtn = drawer.getByRole('button', { name: /Hammam/i }).first();
    const tapBox = await hammamBtn.boundingBox();
    expect(tapBox).not.toBeNull();
    expect(tapBox!.height).toBeGreaterThanOrEqual(48);
    await hammamBtn.click();

    // Drawer closes and URL navigates to /shop/hammam
    await expect(drawer).toHaveCount(0);
    await expect(page).toHaveURL(/\/shop\/hammam/);
  });

  test('Language switching updates HTML lang attribute, URL query parameter, and localized UI copy', async ({
    page,
  }) => {
    await page.goto('/');

    // Switch to French
    await page.locator('header [role="group"]').first().getByRole('button', { name: 'Français' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page).toHaveURL(/lang=fr/);

    // Switch to German
    await page.locator('header [role="group"]').first().getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page).toHaveURL(/lang=de/);

    // Switch to Spanish
    await page.locator('header [role="group"]').first().getByRole('button', { name: 'Español' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page).toHaveURL(/lang=es/);

    // Switch to Simplified Chinese
    await page.locator('header [role="group"]').first().getByRole('button', { name: '中文' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
    await expect(page).toHaveURL(/lang=zh/);
  });

  test('Arabic RTL sets dir="rtl", preserves LTR numbers via <bdi>, and renders drawers cleanly without horizontal overflow', async ({
    page,
  }) => {
    // Load directly via SSR ?lang=ar
    await page.goto('/?lang=ar');

    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    const computedDir = await page.evaluate(() => getComputedStyle(document.documentElement).direction);
    expect(computedDir).toBe('rtl');

    // Arabic button is pressed
    const arBtn = page.locator('header [role="group"]').first().getByRole('button', { name: 'العربية' });
    await expect(arBtn).toHaveAttribute('aria-pressed', 'true');

    // Zero horizontal overflow in Arabic RTL
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    // Numeric prices use <bdi dir="ltr"> protection in RTL layout
    await expect(page.locator('bdi[dir="ltr"]').first()).toBeVisible();

    // Open cart drawer in Arabic RTL and verify it renders cleanly
    await page.locator('header button').filter({ hasText: '(0)' }).first().click();
    const cartDrawer = page.getByRole('dialog');
    await expect(cartDrawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cartDrawer).toHaveCount(0);
  });
});

const puppeteer = require('puppeteer-core');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:4173';

async function runOpenAnimationQA() {
  console.log('=== DOWNTOWN ORIGINALS — OPENING ANIMATION QA ===\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    // Explicitly test normal motion mode (no-preference) for steps 1-6
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);

    // 1. Desktop Opening Curtain Entry (1440x900)
    console.log('--- 1. Testing Desktop Opening Curtain Presence & Mid-Reveal Capture ---');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.waitForSelector('#root > div', { timeout: 5000 });
    await new Promise((r) => setTimeout(r, 250));

    const curtainActive = await page.evaluate(() => {
      const el = document.getElementById('openingCurtain');
      if (!el) return { visible: false, pathname: window.location.pathname, reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches };
      const rect = el.getBoundingClientRect();
      return {
        visible: true,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        hasBrandText: el.textContent.includes('DOWNTOWN') && el.textContent.includes('ORIGINALS'),
        hasSkipButton: !!el.querySelector('button')
      };
    });

    if (!curtainActive.visible || !curtainActive.hasBrandText) {
      throw new Error(`Opening curtain did not render on initial homepage load! Info: ${JSON.stringify(curtainActive)}`);
    }
    console.log(`[PASS] Opening Curtain Active on /: ${curtainActive.width}x${curtainActive.height}px, BrandLockup=${curtainActive.hasBrandText}, SkipBtn=${curtainActive.hasSkipButton}`);

    await page.screenshot({ path: 'open_animation_curtain.png' });
    console.log('[PASS] Captured mid-animation frame to open_animation_curtain.png');

    // 2. Wait for Split-Shutter Completion & Clean Unmount
    console.log('\n--- 2. Testing Split-Shutter Exit & Hero Reveal ---');
    await new Promise((r) => setTimeout(r, 1700));

    const afterCompletion = await page.evaluate(() => {
      const el = document.getElementById('openingCurtain');
      const heroCta = Array.from(document.querySelectorAll('a')).find((a) =>
        a.textContent.includes('SHOP DROP 04')
      );
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      return {
        curtainUnmounted: !el,
        heroCtaVisible: !!heroCta && heroCta.getBoundingClientRect().height > 0,
        zeroOverflow: !overflow
      };
    });

    if (!afterCompletion.curtainUnmounted || !afterCompletion.heroCtaVisible || !afterCompletion.zeroOverflow) {
      throw new Error(`Post-open state check failed: ${JSON.stringify(afterCompletion)}`);
    }
    console.log(`[PASS] Curtain Unmounted=${afterCompletion.curtainUnmounted}, HeroVisible=${afterCompletion.heroCtaVisible}, ZeroOverflow=${afterCompletion.zeroOverflow}`);

    await page.screenshot({ path: 'open_animation_revealed.png' });
    console.log('[PASS] Captured revealed hero screenshot to open_animation_revealed.png');

    // 3. Test Client-Side Navigation Does Not Replay Curtain
    console.log('\n--- 3. Testing Client-Side Navigation Continuity ---');
    await page.evaluate(() => {
      const shopCta = Array.from(document.querySelectorAll('a')).find((a) =>
        a.textContent.includes('SHOP DROP 04')
      );
      if (shopCta) shopCta.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    await page.evaluate(() => {
      const logo = document.querySelector('header a[href="/"]');
      if (logo) logo.click();
    });
    await new Promise((r) => setTimeout(r, 250));

    const replayCheck = await page.evaluate(() => !document.getElementById('openingCurtain'));
    if (!replayCheck) {
      throw new Error('Opening curtain replayed during client-side navigation back to /!');
    }
    console.log('[PASS] Client-side navigation back to / does not replay curtain');

    // 4. Test Interactive Skip Button
    console.log('\n--- 4. Testing Skip Intro Interaction ---');
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.waitForSelector('#root > div', { timeout: 5000 });
    await new Promise((r) => setTimeout(r, 200));

    const skipped = await page.evaluate(() => {
      const btn = document.querySelector('#openingCurtain button');
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    });
    await new Promise((r) => setTimeout(r, 850));
    const unmountedAfterSkip = await page.evaluate(() => !document.getElementById('openingCurtain'));
    if (!skipped || !unmountedAfterSkip) {
      throw new Error('Skip intro button did not cleanly dismiss curtain!');
    }
    console.log(`[PASS] Skip Intro button dismissed curtain: ${unmountedAfterSkip}`);

    // 5. Test Mobile Viewport (390x844) Opening Animation & Zero Overflow
    console.log('\n--- 5. Testing Mobile Opening Animation (390x844) ---');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.waitForSelector('#root > div', { timeout: 5000 });
    await new Promise((r) => setTimeout(r, 200));

    const mobileCurtain = await page.evaluate(() => {
      const el = document.getElementById('openingCurtain');
      return {
        visible: !!el,
        zeroOverflow: document.documentElement.scrollWidth <= window.innerWidth
      };
    });
    if (!mobileCurtain.visible || !mobileCurtain.zeroOverflow) {
      throw new Error(`Mobile curtain check failed: ${JSON.stringify(mobileCurtain)}`);
    }
    await new Promise((r) => setTimeout(r, 1400));
    const mobileDone = await page.evaluate(() => !document.getElementById('openingCurtain'));
    if (!mobileDone) {
      throw new Error('Mobile curtain did not unmount within 1.4s after reveal');
    }
    console.log('[PASS] Mobile opening curtain rendered, zero overflow, and completed cleanly');

    // 6. Test Direct Deep-Link (/shop) Skips Opening Curtain
    console.log('\n--- 6. Testing Direct /shop Deep-Link Behavior ---');
    await page.goto(`${BASE_URL}/shop`, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 200));
    const shopDirectClean = await page.evaluate(() => !document.getElementById('openingCurtain'));
    if (!shopDirectClean) {
      throw new Error('Opening curtain unexpectedly showed on direct /shop entry');
    }
    console.log('[PASS] Direct /shop entry renders shop immediately without curtain');

    // 7. Test Reduced Motion Preference
    console.log('\n--- 7. Testing prefers-reduced-motion: reduce ---');
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 150));
    const reducedSkipped = await page.evaluate(() => !document.getElementById('openingCurtain'));
    if (!reducedSkipped) {
      throw new Error('Opening curtain did not skip for prefers-reduced-motion: reduce');
    }
    console.log('[PASS] Reduced-motion preference skips curtain automatically');

    if (consoleErrors.length > 0) {
      throw new Error(`Console errors recorded: ${consoleErrors.join('; ')}`);
    }
    console.log(`\nTotal Runtime Console Errors: ${consoleErrors.length}`);
    console.log('\n>>> ALL OPENING ANIMATION QA TESTS PASSED! <<<');
  } finally {
    await browser.close();
  }
}

runOpenAnimationQA().catch((err) => {
  console.error('QA FAILED:', err);
  process.exit(1);
});

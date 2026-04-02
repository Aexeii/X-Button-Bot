const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
require("dotenv").config();

const CONFIG = {
  websiteUrl: process.env.WEBSITE_URL || "https://example.com",
  dashboardUrlContains: process.env.DASHBOARD_URL_CONTAINS || "/dashboard",
  discordLoginButtonSelector:
    process.env.DISCORD_LOGIN_BUTTON_SELECTOR || 'text="Login with Discord"',
  buttonSelector: process.env.BUTTON_SELECTOR || "#target-button",
  intervalHours: Number(process.env.INTERVAL_HOURS || "24"),
  postLoginTimeoutMs: Number(process.env.POST_LOGIN_TIMEOUT_MS || "90000"),
  pageLoadTimeoutMs: Number(process.env.PAGE_LOAD_TIMEOUT_MS || "60000"),
  actionDelayMs: Number(process.env.ACTION_DELAY_MS || "3000"),
  storageStatePath: process.env.STORAGE_STATE_PATH || "./data/storage-state.json",
  stateFilePath: process.env.STATE_FILE_PATH || "./data/run-state.json",
  logFilePath: process.env.LOG_FILE_PATH || "./logs/bot.log",
  headless: (process.env.HEADLESS || "true").toLowerCase() === "true",
  discordEmail: process.env.DISCORD_EMAIL || "",
  discordPassword: process.env.DISCORD_PASSWORD || "",
  discordEmailSelector: process.env.DISCORD_EMAIL_SELECTOR || 'input[name="email"]',
  discordPasswordSelector:
    process.env.DISCORD_PASSWORD_SELECTOR || 'input[name="password"]',
  discordSubmitSelector:
    process.env.DISCORD_SUBMIT_SELECTOR || 'button[type="submit"]',
  captchaSelector:
    process.env.CAPTCHA_SELECTOR || 'iframe[title*="captcha"], .g-recaptcha, .h-captcha',
};

function ensureParentDir(filePath) {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

function log(message, level = "INFO") {
  const line = `[${new Date().toISOString()}] [${level}] ${message}`;
  console.log(line);
  ensureParentDir(CONFIG.logFilePath);
  fs.appendFileSync(CONFIG.logFilePath, `${line}\n`, "utf8");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function readJson(filePath, fallbackValue) {
  try {
    if (!fs.existsSync(filePath)) {
      return fallbackValue;
    }

    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    log(`Failed reading ${filePath}: ${error.message}`, "WARN");
    return fallbackValue;
  }
}

function writeJson(filePath, value) {
  ensureParentDir(filePath);
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), "utf8");
}

function alreadyClickedToday() {
  const state = readJson(CONFIG.stateFilePath, {});
  return state.lastSuccessfulClickDate === getTodayKey();
}

function markClickedToday() {
  const state = readJson(CONFIG.stateFilePath, {});
  state.lastSuccessfulClickDate = getTodayKey();
  state.lastSuccessfulClickAt = new Date().toISOString();
  writeJson(CONFIG.stateFilePath, state);
}

async function waitForPageReady(page) {
  await page.waitForLoadState("domcontentloaded", {
    timeout: CONFIG.pageLoadTimeoutMs,
  });
  await page.waitForLoadState("networkidle", {
    timeout: CONFIG.pageLoadTimeoutMs,
  });
}

async function detectCaptcha(page) {
  try {
    return (await page.locator(CONFIG.captchaSelector).count()) > 0;
  } catch {
    return false;
  }
}

async function isLoggedIn(page) {
  if (page.url().includes(CONFIG.dashboardUrlContains)) {
    return true;
  }

  try {
    await page.waitForURL(
      (url) => url.toString().includes(CONFIG.dashboardUrlContains),
      { timeout: 5000 }
    );
    return true;
  } catch {
    return false;
  }
}

async function performDiscordLogin(page) {
  log("Starting login flow");
  await page.goto(CONFIG.websiteUrl, { waitUntil: "domcontentloaded" });
  await waitForPageReady(page);

  if (await isLoggedIn(page)) {
    log("Existing session is still valid");
    return;
  }

  await page.locator(CONFIG.discordLoginButtonSelector).first().click({
    timeout: 15000,
  });

  await page.waitForLoadState("domcontentloaded", {
    timeout: CONFIG.postLoginTimeoutMs,
  });

  if (page.url().includes("discord.com")) {
    if (!CONFIG.discordEmail || !CONFIG.discordPassword) {
      throw new Error(
        "Discord credentials are not configured. Set DISCORD_EMAIL and DISCORD_PASSWORD or log in once manually with HEADLESS=false."
      );
    }

    await page.locator(CONFIG.discordEmailSelector).fill(CONFIG.discordEmail, {
      timeout: 15000,
    });
    await page
      .locator(CONFIG.discordPasswordSelector)
      .fill(CONFIG.discordPassword, { timeout: 15000 });
    await page.locator(CONFIG.discordSubmitSelector).click({ timeout: 15000 });
  }

  if (await detectCaptcha(page)) {
    throw new Error(
      "CAPTCHA detected during login. Automation should stop here and require manual completion."
    );
  }

  try {
    const authorizeButton = page
      .locator('button:has-text("Authorize"), button:has-text("Continue")')
      .first();
    if (await authorizeButton.isVisible({ timeout: 5000 })) {
      await authorizeButton.click();
    }
  } catch {
    // Authorization prompt is not always shown.
  }

  await page.waitForURL(
    (url) => url.toString().includes(CONFIG.dashboardUrlContains),
    { timeout: CONFIG.postLoginTimeoutMs }
  );

  await waitForPageReady(page);
  log("Login flow completed successfully");
}

async function clickTargetButton(page) {
  log(`Locating target button with selector: ${CONFIG.buttonSelector}`);
  const target = page.locator(CONFIG.buttonSelector).first();
  await target.waitFor({ state: "visible", timeout: 20000 });
  await target.click({ timeout: 15000 });
  await sleep(CONFIG.actionDelayMs);
  log("Target button clicked");
}

async function runOnce() {
  if (alreadyClickedToday()) {
    log("Skipping run because the button was already clicked today");
    return;
  }

  let browser;
  try {
    const hasStoredSession = fs.existsSync(CONFIG.storageStatePath);
    browser = await chromium.launch({ headless: CONFIG.headless });
    const context = await browser.newContext(
      hasStoredSession ? { storageState: CONFIG.storageStatePath } : {}
    );
    const page = await context.newPage();

    await performDiscordLogin(page);
    await context.storageState({ path: CONFIG.storageStatePath });
    log(`Session state saved to ${CONFIG.storageStatePath}`);

    await clickTargetButton(page);
    markClickedToday();
    await context.storageState({ path: CONFIG.storageStatePath });
  } catch (error) {
    log(`Run failed: ${error.stack || error.message}`, "ERROR");
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function schedulerLoop() {
  const intervalMs = Math.max(CONFIG.intervalHours, 1) * 60 * 60 * 1000;
  log(`Scheduler started with ${CONFIG.intervalHours} hour interval`);

  while (true) {
    await runOnce();
    log(`Sleeping for ${CONFIG.intervalHours} hour(s)`);
    await sleep(intervalMs);
  }
}

schedulerLoop().catch((error) => {
  log(`Fatal process error: ${error.stack || error.message}`, "ERROR");
  process.exit(1);
});

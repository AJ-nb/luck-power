const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buildDemoData } = require("./demo-fixture.cjs");

const repoRoot = path.resolve(__dirname, "../../../..");
const packageRoot = path.resolve(__dirname, "..");
const extensionPath = path.join(repoRoot, ".output", "chrome-mv3");
const screenshotDir = path.join(packageRoot, "screenshots");
const imagePath = path.join(packageRoot, "assets", "demo-product-ui.jpg");
const { chromium } = process.env.CODEX_NODE_MODULES
  ? require(path.join(process.env.CODEX_NODE_MODULES, "playwright"))
  : require("playwright");

function imageDataUrl(filePath) {
  const mime = path.extname(filePath).toLowerCase() === ".png" ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(filePath).toString("base64")}`;
}

async function seedSession(page, demo, mode) {
  const values = {
    visualLensSelection: demo.source,
    visualLensReferences: [],
    visualLensLastOverview: mode === "source" ? null : demo.overviewResult,
    visualLensLastResult: mode === "result" ? demo.result : null
  };
  await page.evaluate(async ({ values }) => {
    await chrome.storage.session.remove([
      "visualLensSelection",
      "visualLensReferences",
      "visualLensLastOverview",
      "visualLensLastResult"
    ]);
    const next = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null));
    await chrome.storage.session.set(next);
    await chrome.storage.local.set({
      visualLensSettings: {
        settingsVersion: 4,
        apiKey: "",
        rememberApiKey: false,
        apiBaseUrl: "",
        analysisModel: "gpt-5.6-sol",
        imageModel: "gpt-image-2",
        analysisFlow: "overview-first",
        analysisMode: "fast",
        imageQuality: "medium",
        autoAnalyze: false,
        outputLanguage: "zh-CN",
        themeMode: "manual",
        themeId: "cinnabar-celadon"
      }
    });
  }, { values });
}

async function seedArchive(page, record) {
  await page.evaluate(async ({ record }) => {
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase("visual-lens-design-archive");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => resolve();
    });
    await new Promise((resolve, reject) => {
      const request = indexedDB.open("visual-lens-design-archive", 2);
      request.onupgradeneeded = () => {
        const database = request.result;
        const analyses = database.createObjectStore("analyses", { keyPath: "id" });
        for (const index of ["generatedAt", "updatedAt", "favorite", "sha256", "title", "model"]) {
          analyses.createIndex(index, index);
        }
        const prompts = database.createObjectStore("promptVersions", { keyPath: "id" });
        for (const index of ["sha256", "createdAt", "label"]) prompts.createIndex(index, index);
      };
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction("analyses", "readwrite");
        transaction.objectStore("analyses").put(record);
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () => reject(transaction.error);
      };
      request.onerror = () => reject(request.error);
    });
  }, { record });
}

async function viewportShot(page, fileName, locator) {
  if (locator) {
    await locator.scrollIntoViewIfNeeded();
    await page.waitForTimeout(180);
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  await page.screenshot({
    path: path.join(screenshotDir, fileName),
    animations: "disabled"
  });
}

async function elementShot(locator, fileName) {
  const page = locator.page();
  await locator.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    for (const element of document.querySelectorAll(".status-bar, .interaction-feedback")) {
      element.dataset.captureVisibility = element.style.visibility;
      element.style.visibility = "hidden";
    }
  });
  try {
    await locator.screenshot({
      path: path.join(screenshotDir, fileName),
      animations: "disabled"
    });
  } finally {
    await page.evaluate(() => {
      for (const element of document.querySelectorAll(".status-bar, .interaction-feedback")) {
        element.style.visibility = element.dataset.captureVisibility || "";
        delete element.dataset.captureVisibility;
      }
    });
  }
}

async function setDetails(locator, open) {
  if ((await locator.getAttribute("open")) !== null !== open) {
    await locator.locator(":scope > summary").click();
  }
}

async function main() {
  fs.mkdirSync(screenshotDir, { recursive: true });
  if (!fs.existsSync(path.join(extensionPath, "manifest.json"))) {
    throw new Error(`Missing built extension at ${extensionPath}. Run npm run build first.`);
  }
  const demo = buildDemoData(repoRoot, imageDataUrl(imagePath));
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "yantai-xhs-v063-"));
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    || path.join(process.env.LOCALAPPDATA || "", "ms-playwright", "chromium-1237", "chrome-win64", "chrome.exe");

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: true,
    executablePath,
    viewport: { width: 520, height: 980 },
    deviceScaleFactor: 2,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`
    ]
  });

  try {
    let worker = context.serviceWorkers()[0];
    if (!worker) worker = await context.waitForEvent("serviceworker", { timeout: 20_000 });
    const extensionId = new URL(worker.url()).host;
    const page = await context.newPage();
    await page.route("http://localhost:41595/**", async (route) => {
      const url = new URL(route.request().url());
      let data;
      if (url.pathname === "/api/application/info") {
        data = { version: "4.0.0", buildVersion: "20260401" };
      } else if (url.pathname === "/api/library/info") {
        data = { name: "本地设计图库", path: "[发布截图已隐藏]" };
      } else if (url.pathname === "/api/folder/list") {
        data = [
          { id: "research", name: "设计研究", children: [{ id: "lighting", name: "灯具与小家电", children: [] }] },
          { id: "cmf", name: "CMF 标本", children: [] }
        ];
      } else if (url.pathname === "/api/item/list") {
        const offset = Number(url.searchParams.get("offset") || 0);
        const count = offset < 3 ? 200 : offset === 3 ? 122 : 0;
        data = Array.from({ length: count }, (_, index) => ({ id: `demo-${offset}-${index}`, name: `演示条目 ${offset * 200 + index + 1}` }));
      } else {
        return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ status: "error", data: null }) });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify({ status: "success", data })
      });
    });

    await page.goto(`chrome-extension://${extensionId}/sidepanel.html`, { waitUntil: "domcontentloaded" });

    await seedSession(page, demo, "source");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".source-band img").waitFor();
    await viewportShot(page, "01-home.png");

    await seedSession(page, demo, "overview");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".overview-preview").waitFor();
    await elementShot(page.locator(".overview-preview"), "02-overview-panel.png");
    await viewportShot(page, "02-overview-page.png", page.locator(".overview-preview-heading"));

    await seedSession(page, demo, "result");
    await seedArchive(page, demo.archiveRecord);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".design-intelligence-shell").waitFor();
    const learning = page.locator(".intelligence-subsection").filter({ has: page.getByText("设计学习简报", { exact: true }) });
    if (await learning.count()) await setDetails(learning.first(), false);
    await elementShot(page.locator(".design-language-list"), "03-design-language.png");
    await elementShot(page.locator(".design-techniques"), "03-design-techniques.png");
    await elementShot(page.locator(".direction-list"), "03-design-directions.png");
    await viewportShot(page, "03-design-page.png", page.locator(".design-intelligence-heading"));

    const cmfShell = page.locator(".cmf-section-shell");
    await setDetails(cmfShell, true);
    await elementShot(page.locator(".cmf-section"), "04-cmf-panel.png");
    await viewportShot(page, "04-cmf-page.png", page.locator(".cmf-summary"));

    const completeEvidence = page.locator(".evidence-boundary-shell").last();
    await setDetails(completeEvidence, true);
    await elementShot(completeEvidence.locator(".evidence-boundary"), "05-evidence.png");

    await page.getByRole("button", { name: "JSON", exact: true }).click();
    await page.locator(".json-view").waitFor();
    await viewportShot(page, "06-json.png", page.locator(".json-actions"));

    await page.getByRole("button", { name: "设计工作台" }).click();
    await page.locator(".design-toolbox").waitFor();
    await page.getByRole("button", { name: "材料", exact: true }).click();
    await elementShot(page.locator(".annotation-stage"), "07-material-regions.png");
    await viewportShot(page, "07-workbench.png", page.locator(".toolbox-heading"));
    await page.getByRole("button", { name: "SVG", exact: true }).click();
    await elementShot(page.locator(".svg-sheet"), "07-svg.png");

    await page.getByRole("button", { name: "设计档案" }).click();
    await page.locator(".archive-record").waitFor();
    await viewportShot(page, "08-archive.png");
    await page.getByRole("button", { name: "连接本机 Eagle" }).click();
    await page.getByText("本地设计图库", { exact: false }).first().waitFor({ timeout: 10_000 });
    await viewportShot(page, "08-eagle-page.png", page.locator(".eagle-bridge"));
    await elementShot(page.locator(".eagle-bridge"), "08-eagle-panel.png");

    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.locator(".settings-workspace").waitFor();
    await viewportShot(page, "09-settings.png");

    const manifest = await page.evaluate(() => chrome.runtime.getManifest());
    fs.writeFileSync(path.join(screenshotDir, "capture-metadata.json"), JSON.stringify({
      capturedAt: new Date().toISOString(),
      extensionName: manifest.name,
      extensionVersion: manifest.version,
      viewport: { width: 520, height: 980, deviceScaleFactor: 2 },
      sample: "AI-generated product image; manually authored evidence-ranked demo analysis; no API call",
      eagle: "Controlled read-only local API response for UI demonstration; no Eagle item was written"
    }, null, 2));
  } finally {
    await context.close();
    const resolvedTemp = path.resolve(userDataDir);
    if (resolvedTemp.startsWith(path.resolve(os.tmpdir()) + path.sep)) fs.rmSync(resolvedTemp, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

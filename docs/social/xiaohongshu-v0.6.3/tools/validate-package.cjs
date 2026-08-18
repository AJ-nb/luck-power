const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const packageRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(packageRoot, "../../..");
const expectedCards = [
  "01-cover.png",
  "02-problem.png",
  "03-why.png",
  "04-overview.png",
  "05-design-language.png",
  "06-cmf.png",
  "07-workbench.png",
  "08-eagle.png",
  "09-evidence.png",
  "10-install.png"
];
const errors = [];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function pngDimensions(filePath) {
  const buffer = fs.readFileSync(filePath);
  assert(buffer.subarray(1, 4).toString("ascii") === "PNG", `${filePath} is not a PNG`);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), bytes: buffer.length };
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  });
}

const cardDir = path.join(packageRoot, "cards");
const actualCards = fs.readdirSync(cardDir).filter((name) => name.endsWith(".png")).sort();
assert(JSON.stringify(actualCards) === JSON.stringify(expectedCards), `Unexpected card set: ${actualCards.join(", ")}`);
for (const card of expectedCards) {
  const metadata = pngDimensions(path.join(cardDir, card));
  assert(metadata.width === 1080 && metadata.height === 1440, `${card} is ${metadata.width}x${metadata.height}`);
  assert(metadata.bytes > 50_000, `${card} is unexpectedly small`);
}

const overview = pngDimensions(path.join(packageRoot, "overview.png"));
assert(overview.width === 1920 && overview.height === 1080, `overview.png is ${overview.width}x${overview.height}`);

const captureMetadata = JSON.parse(fs.readFileSync(path.join(packageRoot, "screenshots", "capture-metadata.json"), "utf8"));
assert(captureMetadata.extensionName === "砚台", "Captured extension name is not 砚台");
assert(captureMetadata.extensionVersion === "0.6.3", "Captured extension version is not 0.6.3");
assert(/no API call/i.test(captureMetadata.sample), "Capture metadata does not disclose the manual demo analysis");
assert(/no Eagle item was written/i.test(captureMetadata.eagle), "Capture metadata does not disclose the read-only Eagle demo");

const post = fs.readFileSync(path.join(packageRoot, "post.md"), "utf8");
for (const required of [
  "我做了一个帮设计师“读图”的 AI 插件",
  "AJ-nb/luck-power",
  "Chrome 122+",
  "完整解压",
  "兼容的 API Key 和 Base URL",
  "#设计师工具 #产品设计 #工业设计 #设计灵感 #AI设计 #CMF #Chrome插件 #开源项目"
]) assert(post.includes(required), `post.md is missing: ${required}`);

const renderSource = fs.readFileSync(path.join(__dirname, "render-cards.cjs"), "utf8");
for (const required of ["AI 生成示例图", "演示数据 · 未调用 API", "未向现有图库写入条目", "开源测试版"]) {
  assert(renderSource.includes(required), `Card source is missing disclosure: ${required}`);
}
assert(!/Logo 设计器|logo-geometry-studio|formline-logo/i.test(renderSource), "Logo Studio appears in card source");

const assetHashes = {
  "assets/demo-product-ai.png": "b22423eb6180d38e6f26267293dd18589d0a744e822ccd18a5ed6b48153430d6",
  "assets/demo-product-ui.jpg": "c6e63a9ce67c8d74416669c6ef8d30429c754c8733a4a5552de1e90804afd114"
};
for (const [relativePath, expectedHash] of Object.entries(assetHashes)) {
  assert(sha256(path.join(packageRoot, relativePath)) === expectedHash, `${relativePath} SHA-256 mismatch`);
}

const textExtensions = new Set([".md", ".cjs", ".json"]);
const forbidden = [
  [/[A-Za-z]:[\\/]Users[\\/][^\\/\s]+/i, "absolute user profile path"],
  [/[A-Za-z]:[\\/]文件[\\/]/i, "private workspace path"],
  [/sk-[A-Za-z0-9_-]{12,}/, "API key-like value"],
  [/api\.biyuan\.ai/i, "private/default API provider URL"],
  [/apiToken["']?\s*:\s*["'][0-9a-f-]{20,}["']/i, "local Eagle API token"]
];
for (const filePath of walk(packageRoot).filter((file) => textExtensions.has(path.extname(file)))) {
  const source = fs.readFileSync(filePath, "utf8");
  for (const [pattern, label] of forbidden) {
    assert(!pattern.test(source), `${path.relative(packageRoot, filePath)} contains ${label}`);
  }
}

const config = fs.readFileSync(path.join(repoRoot, "wxt.config.ts"), "utf8");
assert(/version:\s*"0\.6\.3"/.test(config), "Repository version is no longer 0.6.3");

if (errors.length) {
  console.error(JSON.stringify({ ok: false, errors }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({
    ok: true,
    cards: expectedCards.length,
    cardSize: "1080x1440",
    overviewSize: "1920x1080",
    extension: `${captureMetadata.extensionName} v${captureMetadata.extensionVersion}`,
    disclosures: ["AI-generated sample", "manual demo data", "read-only Eagle UI demo"],
    secretsFound: 0
  }, null, 2));
}

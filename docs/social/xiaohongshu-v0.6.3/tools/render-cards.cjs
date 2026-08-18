const fs = require("node:fs");
const path = require("node:path");

const packageRoot = path.resolve(__dirname, "..");
const cardDir = path.join(packageRoot, "cards");
const assetDir = path.join(packageRoot, "assets");
const screenshotDir = path.join(packageRoot, "screenshots");
const { chromium } = process.env.CODEX_NODE_MODULES
  ? require(path.join(process.env.CODEX_NODE_MODULES, "playwright"))
  : require("playwright");

const files = {
  logo: path.resolve(packageRoot, "../../..", "public", "brand", "yantai-logo.png"),
  product: path.join(assetDir, "demo-product-ui.jpg"),
  home: path.join(screenshotDir, "01-home.png"),
  overview: path.join(screenshotDir, "02-overview-panel.png"),
  overviewPage: path.join(screenshotDir, "02-overview-page.png"),
  designPage: path.join(screenshotDir, "03-design-page.png"),
  language: path.join(screenshotDir, "03-design-language.png"),
  techniques: path.join(screenshotDir, "03-design-techniques.png"),
  directions: path.join(screenshotDir, "03-design-directions.png"),
  cmf: path.join(screenshotDir, "04-cmf-page.png"),
  evidence: path.join(screenshotDir, "05-evidence.png"),
  json: path.join(screenshotDir, "06-json.png"),
  workbench: path.join(screenshotDir, "07-workbench.png"),
  regions: path.join(screenshotDir, "07-material-regions.png"),
  svg: path.join(screenshotDir, "07-svg.png"),
  archive: path.join(screenshotDir, "08-archive.png"),
  eagle: path.join(screenshotDir, "08-eagle-page.png"),
  settings: path.join(screenshotDir, "09-settings.png")
};

function dataUrl(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const mime = extension === ".jpg" || extension === ".jpeg" ? "image/jpeg" : "image/png";
  return `data:${mime};base64,${fs.readFileSync(filePath).toString("base64")}`;
}

const images = Object.fromEntries(Object.entries(files).map(([key, value]) => [key, dataUrl(value)]));

const styles = `
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1080px; height: 1440px; overflow: hidden; }
  body { font-family: "Microsoft YaHei UI", "PingFang SC", "Noto Sans CJK SC", sans-serif; color: #172126; }
  .card { position: relative; width: 1080px; height: 1440px; overflow: hidden; padding: 64px 70px 62px; background-color: #f7f4eb; background-image: linear-gradient(rgba(31,105,110,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(31,105,110,.07) 1px, transparent 1px); background-size: 30px 30px; }
  .card::before { position: absolute; inset: 18px; pointer-events: none; border: 1px solid rgba(31,65,68,.24); content: ""; }
  .topline { min-height: 60px; display: flex; align-items: center; gap: 16px; padding-bottom: 18px; border-bottom: 2px solid #1f696e; }
  .topline img { width: 52px; height: 52px; object-fit: contain; border-radius: 6px; }
  .topline strong { font-size: 28px; font-weight: 800; }
  .topline span { margin-left: auto; color: #b83227; font: 700 22px/1.2 Consolas, monospace; }
  .eyebrow { margin-top: 42px; color: #b83227; font-size: 22px; font-weight: 800; }
  h1, h2, h3, p { margin: 0; }
  h1 { margin-top: 20px; max-width: 940px; font-size: 70px; line-height: 1.12; font-weight: 900; }
  h2 { margin-top: 18px; font-size: 56px; line-height: 1.16; font-weight: 900; }
  .dek { margin-top: 24px; max-width: 900px; color: #506168; font-size: 27px; line-height: 1.65; }
  .screen { overflow: hidden; border: 2px solid #1f696e; border-radius: 6px; background: #fff; box-shadow: 0 20px 55px rgba(23,33,38,.15); }
  .screen img { width: 100%; height: 100%; display: block; object-fit: cover; object-position: top center; }
  .screen-label { position: absolute; z-index: 3; top: 14px; left: 14px; padding: 9px 12px; color: #fff; background: #172126; font-size: 17px; font-weight: 750; }
  .note { color: #66767c; font-size: 18px; line-height: 1.5; }
  .fact-pill { display: inline-flex; align-items: center; min-height: 38px; padding: 5px 11px; color: #1f696e; border: 1px solid #1f696e; background: #fff; font-size: 18px; font-weight: 750; }
  .ai-label { position: absolute; z-index: 4; right: 16px; bottom: 16px; padding: 9px 12px; color: #fff; background: rgba(23,33,38,.88); font-size: 17px; font-weight: 750; }
  .footer { position: absolute; left: 70px; right: 70px; bottom: 43px; display: flex; align-items: center; gap: 14px; padding-top: 16px; border-top: 1px solid rgba(31,65,68,.35); color: #5b696e; font-size: 17px; }
  .footer b { color: #b83227; }
  .footer span:last-child { margin-left: auto; font-family: Consolas, monospace; }
  .accent-rule { width: 78px; height: 8px; margin-top: 28px; background: #b83227; }
  .index { color: #1f696e; font: 800 20px/1 Consolas, monospace; }
  .cover { padding-top: 54px; }
  .cover .topline { border-bottom: 0; }
  .cover-title { position: relative; z-index: 3; width: 760px; margin-top: 38px; }
  .cover-title .brand { display: block; color: #b83227; font-size: 30px; font-weight: 900; }
  .cover-title h1 { margin-top: 12px; font-size: 78px; line-height: 1.06; }
  .cover-title p { margin-top: 24px; color: #3f5358; font-size: 24px; }
  .cover-art { position: absolute; left: 70px; right: 70px; top: 540px; bottom: 118px; }
  .cover-product { position: absolute; top: 0; right: 0; width: 600px; height: 780px; overflow: hidden; border: 2px solid #1f696e; background: #d9d5cf; }
  .cover-product img { width: 100%; height: 100%; display: block; object-fit: cover; }
  .cover-ui { position: absolute; z-index: 2; left: 0; bottom: 34px; width: 500px; height: 610px; transform: rotate(-1.8deg); }
  .cover-ui img { object-position: top; }
  .seal { position: absolute; z-index: 5; right: 32px; top: 32px; width: 104px; height: 104px; display: grid; place-items: center; color: #b83227; border: 4px double #b83227; background: #f7f4eb; font-size: 24px; font-weight: 900; line-height: 1.1; text-align: center; }
  .quote { margin-top: 74px; max-width: 900px; font-size: 62px; line-height: 1.35; font-weight: 900; }
  .quote mark { color: #b83227; background: transparent; }
  .problem-path { display: grid; grid-template-columns: 1fr 74px 1fr; align-items: center; gap: 12px; margin-top: 60px; }
  .problem-path article { min-height: 165px; padding: 28px; border-top: 5px solid #8b9699; background: rgba(255,255,255,.82); }
  .problem-path article:last-child { border-color: #1f696e; }
  .problem-path strong { display: block; font-size: 29px; }
  .problem-path p { margin-top: 14px; color: #5a686d; font-size: 22px; line-height: 1.5; }
  .problem-path > span { color: #b83227; font-size: 45px; text-align: center; }
  .problem-image { position: absolute; left: 70px; right: 70px; bottom: 104px; height: 420px; overflow: hidden; border: 2px solid #1f696e; }
  .problem-image img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 54%; }
  .journey { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 48px; border-block: 2px solid #1f696e; background: rgba(255,255,255,.72); }
  .journey article { min-height: 172px; padding: 22px 18px; border-right: 1px solid rgba(31,105,110,.35); }
  .journey article:last-child { border-right: 0; }
  .journey b { display: block; color: #b83227; font: 800 22px/1 Consolas, monospace; }
  .journey strong { display: block; margin-top: 20px; font-size: 25px; }
  .journey small { display: block; margin-top: 10px; color: #5a686d; font-size: 18px; line-height: 1.45; }
  .journey-screen { position: absolute; left: 130px; right: 130px; bottom: 112px; height: 650px; }
  .journey-screen img { object-position: top; }
  .overview-layout { display: grid; grid-template-columns: 310px 1fr; gap: 30px; margin-top: 46px; }
  .overview-points { display: grid; align-content: start; gap: 16px; }
  .overview-points article { padding: 16px 0 18px; border-bottom: 1px solid #1f696e; }
  .overview-points strong { display: block; color: #b83227; font-size: 22px; }
  .overview-points p { margin-top: 8px; font-size: 20px; line-height: 1.45; }
  .overview-screen { position: relative; height: 850px; }
  .overview-screen img { object-fit: cover; object-position: top; }
  .design-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin-top: 42px; }
  .design-shot { position: relative; min-height: 265px; padding: 16px; background: #fff; border: 2px solid #1f696e; }
  .design-shot.wide { grid-column: 1 / -1; min-height: 420px; }
  .design-shot > span { display: inline-block; margin-bottom: 12px; color: #b83227; font-size: 18px; font-weight: 800; }
  .design-shot img { width: 100%; height: 210px; display: block; object-fit: cover; object-position: top; }
  .design-shot.wide img { height: 355px; }
  .design-rule { margin-top: 28px; padding: 20px 26px; color: #fff; background: #1f696e; font-size: 24px; line-height: 1.45; }
  .cmf-swatches { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 36px; overflow: hidden; border: 2px solid #1f696e; }
  .cmf-swatches article { min-height: 132px; padding: 17px; color: #172126; }
  .cmf-swatches article:nth-child(1) { background: #f2d1a0; }
  .cmf-swatches article:nth-child(2) { background: #9b9690; }
  .cmf-swatches article:nth-child(3) { color: #fff; background: #2d2e30; }
  .cmf-swatches strong { display: block; font: 800 22px/1.2 Consolas, monospace; }
  .cmf-swatches small { display: block; margin-top: 12px; font-size: 17px; line-height: 1.35; }
  .cmf-screen { position: absolute; left: 70px; right: 70px; top: 630px; bottom: 104px; }
  .cmf-screen img { object-position: top; }
  .workbench-layout { display: grid; grid-template-columns: 570px 1fr; gap: 28px; margin-top: 40px; }
  .workbench-screen { position: relative; height: 820px; }
  .workbench-screen img { object-position: top; }
  .feature-list { display: grid; align-content: start; gap: 12px; }
  .feature-list article { min-height: 100px; padding: 15px 16px; background: rgba(255,255,255,.82); border-left: 5px solid #1f696e; }
  .feature-list b { color: #b83227; font: 800 17px/1 Consolas, monospace; }
  .feature-list strong { display: block; margin-top: 8px; font-size: 21px; }
  .feature-list small { display: block; margin-top: 5px; color: #66767c; font-size: 16px; line-height: 1.35; }
  .eagle-layout { display: grid; grid-template-columns: 280px 1fr; gap: 28px; margin-top: 40px; }
  .eagle-copy { display: grid; align-content: start; gap: 18px; }
  .eagle-copy article { padding-bottom: 18px; border-bottom: 1px solid #1f696e; }
  .eagle-copy strong { color: #b83227; font-size: 20px; }
  .eagle-copy p { margin-top: 8px; font-size: 19px; line-height: 1.4; }
  .eagle-screen { position: relative; height: 870px; }
  .eagle-screen img { object-position: top; }
  .demo-warning { margin-top: 18px; padding: 12px 14px; color: #7a5311; border: 1px solid #c89f36; background: #fff7da; font-size: 16px; line-height: 1.45; }
  .boundary { display: grid; grid-template-columns: repeat(3,1fr); gap: 0; margin-top: 54px; border: 2px solid #1f696e; background: #fff; }
  .boundary article { min-height: 290px; padding: 28px; border-right: 1px solid #1f696e; }
  .boundary article:last-child { border-right: 0; }
  .boundary b { display: inline-block; padding: 8px 12px; font-size: 22px; }
  .boundary article:nth-child(1) b { color: #175f32; background: #e7f5eb; }
  .boundary article:nth-child(2) b { color: #155d91; background: #e7f2fb; }
  .boundary article:nth-child(3) b { color: #805d13; background: #fff2cc; }
  .boundary ul { margin: 22px 0 0; padding-left: 23px; }
  .boundary li { margin: 10px 0; font-size: 19px; line-height: 1.4; }
  .evidence-shot { position: absolute; left: 70px; right: 70px; top: 805px; height: 286px; overflow: hidden; border: 2px solid #1f696e; background: #fff; }
  .evidence-shot img { width: 100%; height: 100%; object-fit: contain; object-position: center; }
  .install-box { margin-top: 45px; padding: 34px; border: 2px solid #1f696e; background: rgba(255,255,255,.86); }
  .repo { display: flex; align-items: center; gap: 18px; padding: 22px 24px; color: #fff; background: #172126; }
  .repo img { width: 58px; height: 58px; border-radius: 5px; }
  .repo span { display: grid; gap: 4px; }
  .repo small { color: #b7c3c5; font-size: 18px; }
  .repo strong { font: 800 31px/1.2 Consolas, monospace; }
  .install-steps { display: grid; grid-template-columns: 1fr 1fr; gap: 0; margin-top: 28px; border: 1px solid #1f696e; }
  .install-steps article { min-height: 142px; padding: 22px; border-right: 1px solid #1f696e; border-bottom: 1px solid #1f696e; }
  .install-steps article:nth-child(2n) { border-right: 0; }
  .install-steps article:nth-last-child(-n+2) { border-bottom: 0; }
  .install-steps b { color: #b83227; font: 800 19px/1 Consolas, monospace; }
  .install-steps strong { display: block; margin-top: 14px; font-size: 23px; }
  .install-steps p { margin-top: 7px; color: #647379; font-size: 17px; line-height: 1.4; }
  .requirements { display: grid; gap: 12px; margin-top: 28px; }
  .requirements p { padding-left: 20px; color: #394a50; font-size: 20px; line-height: 1.4; border-left: 5px solid #b83227; }
  .requirements b { color: #172126; }
`;

function frame(number, label, content, className = "") {
  return `<main class="card ${className}">
    <header class="topline"><img src="${images.logo}" alt=""><strong>砚台</strong><span>${String(number).padStart(2, "0")} / 10</span></header>
    ${content}
    <footer class="footer"><b>开源测试版</b><span>${label}</span><span>v0.6.3</span></footer>
  </main>`;
}

const cards = [
  {
    file: "01-cover.png",
    html: `<main class="card cover">
      <header class="topline"><img src="${images.logo}" alt=""><strong>砚台 / YANTAI</strong><span>OPEN BETA · v0.6.3</span></header>
      <section class="cover-title"><span class="brand">AI 设计读图插件</span><h1>把「好看」拆成<br>可学习的设计逻辑</h1><p>真实界面 · 证据分级 · 本地设计档案</p></section>
      <section class="cover-art">
        <figure class="cover-product"><img src="${images.product}" alt=""><span class="ai-label">AI 生成示例图</span></figure>
        <figure class="screen cover-ui"><span class="screen-label">真实 v0.6.3 界面</span><img src="${images.home}" alt=""></figure>
        <span class="seal">砚<br>台</span>
      </section>
      <footer class="footer"><b>开源测试版</b><span>我做了一个帮设计师“读图”的 AI 插件</span><span>01 / 10</span></footer>
    </main>`
  },
  {
    file: "02-problem.png",
    html: frame(2, "问题起点", `
      <p class="eyebrow">问题起点</p>
      <p class="quote">以前收藏一张好图，<br>最后往往只剩一句<br><mark>“挺好看”</mark>。</p>
      <section class="problem-path">
        <article><strong>收藏</strong><p>图越来越多，判断依据和学习线索慢慢丢失。</p></article><span>→</span>
        <article><strong>读图</strong><p>留下造型、CMF、手法与证据边界，再进入设计。</p></article>
      </section>
      <figure class="problem-image"><img src="${images.product}" alt=""><span class="ai-label">AI 生成示例图</span></figure>
    `)
  },
  {
    file: "03-why.png",
    html: frame(3, "为什么做砚台", `
      <p class="eyebrow">为什么做砚台</p><h2>把“发现好图”变成<br>一条设计学习路径</h2>
      <p class="dek">不是让模型替你下结论，而是把观察、判断、深入和归档串起来。</p>
      <section class="journey">
        <article><b>01</b><strong>网页选图</strong><small>右键、上传或 URL</small></article>
        <article><b>02</b><strong>概览判断</strong><small>先决定是否值得深挖</small></article>
        <article><b>03</b><strong>完整分析</strong><small>结构、设计语言与 CMF</small></article>
        <article><b>04</b><strong>归档复用</strong><small>档案、提示词与 Eagle</small></article>
      </section>
      <figure class="screen journey-screen"><span class="screen-label">选择后再生成 · 不自动消耗 API</span><img src="${images.home}" alt=""></figure>
    `)
  },
  {
    file: "04-overview.png",
    html: frame(4, "先看概览", `
      <p class="eyebrow">先看概览</p><h2>先判断值不值得继续</h2>
      <p class="dek">概览先给出学习价值、设计 DNA、CMF 快照和最大信息缺口；完整 JSON 由你按需触发。</p>
      <section class="overview-layout">
        <div class="overview-points">
          <article><strong>学习价值</strong><p>这张图能教我什么？</p></article>
          <article><strong>设计 DNA</strong><p>哪种机制最值得迁移？</p></article>
          <article><strong>CMF 快照</strong><p>颜色实测与材料候选分开。</p></article>
          <article><strong>信息缺口</strong><p>什么仍然不能从单图确认？</p></article>
          <span class="fact-pill">演示数据 · 未调用 API</span>
        </div>
        <figure class="screen overview-screen"><span class="screen-label">真实概览界面</span><img src="${images.overview}" alt=""></figure>
      </section>
    `)
  },
  {
    file: "05-design-language.png",
    html: frame(5, "不只给风格标签", `
      <p class="eyebrow">不只给风格标签</p><h2>“极简”不是结论，<br>可见机制才是</h2>
      <p class="dek">砚台把设计语言、实现手法、图像依据、迁移规则和误用风险放在一起。</p>
      <section class="design-grid">
        <article class="design-shot"><span>设计语言</span><img src="${images.language}" alt=""></article>
        <article class="design-shot"><span>迁移建议</span><img src="${images.directions}" alt=""></article>
        <article class="design-shot wide"><span>设计手法 + 证据 + 风险</span><img src="${images.techniques}" alt=""></article>
      </section>
      <p class="design-rule">造型结构 → 比例关系 → 边缘转折 → 设计语言 → 可迁移手法</p>
    `)
  },
  {
    file: "06-cmf.png",
    html: frame(6, "CMF 不是猜材料名", `
      <p class="eyebrow">CMF 不是猜材料名</p><h2>颜色能测，材料只能列候选</h2>
      <p class="dek">RGB、CMYK 来自图像像素；Pantone 只做视觉近似。材料、表面与耐久判断始终保留置信度和未知项。</p>
      <section class="cmf-swatches">
        <article><strong>#F2D1A0</strong><small>RGB 242,209,160<br>CMYK* 0,14,34,5</small></article>
        <article><strong>#9B9690</strong><small>RGB 155,150,144<br>视觉候选：Cool Gray 7 C</small></article>
        <article><strong>#2D2E30</strong><small>RGB 45,46,48<br>Pantone 需实体色样验证</small></article>
      </section>
      <figure class="screen cmf-screen"><span class="screen-label">真实 CMF 分析界面</span><img src="${images.cmf}" alt=""></figure>
    `)
  },
  {
    file: "07-workbench.png",
    html: frame(7, "分析后继续工作", `
      <p class="eyebrow">分析后继续工作</p><h2>结果不是终点，<br>而是下一步素材</h2>
      <p class="dek">本地处理优先；AI 编辑与三视图才调用外部模型。</p>
      <section class="workbench-layout">
        <figure class="screen workbench-screen"><span class="screen-label">真实材料区域界面</span><img src="${images.workbench}" alt=""></figure>
        <div class="feature-list">
          <article><b>01</b><strong>主体裁切</strong><small>保留返回原图</small></article>
          <article><b>02</b><strong>材料区域</strong><small>相对坐标可恢复</small></article>
          <article><b>03</b><strong>OCR</strong><small>简中 + 英文，本地处理</small></article>
          <article><b>04</b><strong>主体分区</strong><small>模型估计，不冒充真边界</small></article>
          <article><b>05</b><strong>分层 SVG</strong><small>原图、标注、文本与遮罩</small></article>
          <article><b>06</b><strong>提示词 / JSON</strong><small>按需复制、下载与版本管理</small></article>
        </div>
      </section>
    `)
  },
  {
    file: "08-eagle.png",
    html: frame(8, "进入设计资料库", `
      <p class="eyebrow">进入设计资料库</p><h2>读完，不该停在聊天窗口</h2>
      <p class="dek">档案选中后预览 Eagle 标签映射；设计手法、语言、CMF 和证据边界写入结构化注释。</p>
      <section class="eagle-layout">
        <div class="eagle-copy">
          <article><strong>单击</strong><p>选择档案，继续归档。</p></article>
          <article><strong>双击</strong><p>返回完整分析界面。</p></article>
          <article><strong>来源网站</strong><p>存在原始网页时写入 Eagle；本示例图没有公开来源。</p></article>
          <article><strong>候选标签</strong><p>默认不勾选，需设计师确认。</p></article>
          <p class="demo-warning">Eagle 数量与连接状态为只读界面演示；未向现有图库写入条目。</p>
        </div>
        <figure class="screen eagle-screen"><span class="screen-label">真实 Eagle 映射界面</span><img src="${images.eagle}" alt=""></figure>
      </section>
    `)
  },
  {
    file: "09-evidence.png",
    html: frame(9, "保留不确定", `
      <p class="eyebrow">保留“不确定”</p><h2>单张图片不能证明<br>材料、工艺或原创性</h2>
      <p class="dek">最重要的输出之一，不是“答案”，而是明确告诉你：哪里只是一种推断。</p>
      <section class="boundary">
        <article><b>可见</b><ul><li>三段式圆柱结构</li><li>暖白发光罩</li><li>银灰环与炭黑底座</li><li>正面旋钮</li></ul></article>
        <article><b>推断</b><ul><li>材料与表面候选</li><li>扩散与编码器结构</li><li>设计语言与手法</li><li>可能的使用意图</li></ul></article>
        <article><b>未知</b><ul><li>真实材料牌号</li><li>内部结构与安全</li><li>耐久与制造可行性</li><li>来源与作者影响</li></ul></article>
      </section>
      <figure class="evidence-shot"><span class="screen-label">真实证据边界组件</span><img src="${images.evidence}" alt=""></figure>
      <p class="note" style="position:absolute;left:70px;right:70px;top:1130px;">可见 ≠ 事实全貌；推断 ≠ 物理证明；未知项需要实物、图纸、测试或来源核验。</p>
    `)
  },
  {
    file: "10-install.png",
    html: frame(10, "开源测试版与获取方式", `
      <p class="eyebrow">开源测试版</p><h2>砚台 v0.6.3</h2>
      <p class="dek">目前通过 GitHub Releases 分发，不是 Chrome 商店正式产品。</p>
      <section class="install-box">
        <div class="repo"><img src="${images.logo}" alt=""><span><small>GitHub 搜索</small><strong>AJ-nb/luck-power</strong></span></div>
        <div class="install-steps">
          <article><b>01</b><strong>下载 v0.6.3</strong><p>进入 Releases 获取压缩包。</p></article>
          <article><b>02</b><strong>完整解压</strong><p>不要直接从压缩包加载。</p></article>
          <article><b>03</b><strong>扩展程序</strong><p>开启开发者模式，加载已解压扩展。</p></article>
          <article><b>04</b><strong>选择正确目录</strong><p>加载包含 manifest.json 的文件夹。</p></article>
        </div>
        <div class="requirements">
          <p><b>环境：</b>Chrome 122+</p>
          <p><b>模型：</b>自行填写兼容的 API Key 与 Base URL</p>
          <p><b>费用：</b>代码开源；第三方模型服务可能产生费用</p>
          <p><b>隐私：</b>先确认目标域名授权，再发送远程图片</p>
        </div>
      </section>
      <p class="design-rule">这不是“替你设计”，而是把一张图变成可核验、可迁移、可归档的学习材料。</p>
    `)
  }
];

async function assertCardFits(page, file) {
  const result = await page.evaluate(() => {
    const card = document.querySelector(".card");
    const cardRect = card.getBoundingClientRect();
    const offenders = [];
    for (const element of card.querySelectorAll("h1,h2,h3,p,strong,small,article,figure,section")) {
      const rect = element.getBoundingClientRect();
      if (rect.right > cardRect.right + 1 || rect.bottom > cardRect.bottom + 1 || rect.left < cardRect.left - 1 || rect.top < cardRect.top - 1) {
        offenders.push(`${element.tagName}.${element.className || ""}`);
      }
    }
    return { scrollWidth: card.scrollWidth, scrollHeight: card.scrollHeight, offenders: offenders.slice(0, 12) };
  });
  if (result.scrollWidth > 1080 || result.scrollHeight > 1440 || result.offenders.length) {
    throw new Error(`${file} overflows: ${JSON.stringify(result)}`);
  }
}

async function main() {
  fs.mkdirSync(cardDir, { recursive: true });
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    || path.join(process.env.LOCALAPPDATA || "", "ms-playwright", "chromium-1237", "chrome-win64", "chrome.exe");
  const browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1440 }, deviceScaleFactor: 1 });
  try {
    for (const card of cards) {
      await page.setContent(`<style>${styles}</style>${card.html}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await assertCardFits(page, card.file);
      await page.screenshot({ path: path.join(cardDir, card.file), animations: "disabled" });
    }

    const thumbs = cards.map((card, index) => `
      <figure><img src="${dataUrl(path.join(cardDir, card.file))}" alt=""><figcaption>${String(index + 1).padStart(2, "0")} · ${card.file.replace(/^\d+-|\.png$/g, "")}</figcaption></figure>
    `).join("");
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.setContent(`<style>
      * { box-sizing:border-box; } html,body{margin:0;width:1920px;height:1080px;overflow:hidden;font-family:"Microsoft YaHei UI",sans-serif;background:#ece9df;color:#172126;}
      main{width:1920px;height:1080px;padding:42px 48px;background-image:linear-gradient(rgba(31,105,110,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(31,105,110,.07) 1px,transparent 1px);background-size:24px 24px;}
      header{height:78px;display:flex;align-items:center;gap:16px;border-bottom:2px solid #1f696e;} header img{width:52px;height:52px;border-radius:5px;} header strong{font-size:30px;} header span{margin-left:auto;color:#b83227;font:700 20px Consolas,monospace;}
      section{display:grid;grid-template-columns:repeat(5,1fr);gap:18px;margin-top:24px;} figure{margin:0;min-width:0;} figure>img{width:100%;height:390px;display:block;object-fit:cover;object-position:top;border:1px solid #1f696e;box-shadow:0 8px 22px rgba(23,33,38,.12);} figcaption{margin-top:7px;font-size:14px;font-weight:700;color:#526267;}
    </style><main><header><img src="${images.logo}" alt=""><strong>砚台 v0.6.3 · 小红书发布包总览</strong><span>10 CARDS / 1080 × 1440</span></header><section>${thumbs}</section></main>`, { waitUntil: "load" });
    await page.screenshot({ path: path.join(packageRoot, "overview.png"), animations: "disabled" });
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

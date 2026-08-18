# 砚台 v0.6.3 小红书发布包

标题：**《我做了一个帮设计师“读图”的 AI 插件》**

定位：开源测试版。所有扩展界面来自公开 `v0.6.3` 构建，不包含 Logo 设计器。

## 交付内容

- `cards/01-cover.png` 至 `cards/10-install.png`：10 张 `1080 × 1440` 发布卡
- `overview.png`：10 张卡的 `1920 × 1080` 总览
- `post.md`：标题、正文、置顶评论与固定标签
- `faq.md`：常见评论回复
- `prompts.md`：备用图片生成提示词
- `design-philosophy.md`：“砚迹标本”视觉规范
- `sources.md`：版本、图片、截图、演示数据和哈希记录
- `tools/`：演示数据、真实界面截图与卡片的可复现脚本

## 证据声明

- 产品图是 **AI 生成示例图**，不是现有品牌或实物摄影。
- 卡片中的扩展界面是真实 `v0.6.3` UI。
- 分析文字是依据画面可见信息人工整理的演示数据，**未调用 API**，不能用于证明模型准确率。
- Eagle 数量和连接状态来自受控只读响应，仅用于展示真实映射界面；没有向现有图库写入条目。

## 复现

在仓库根目录先构建公开版本：

```powershell
npm ci
npm run build
```

使用包含 Playwright 的 Node 运行时：

```powershell
$env:CODEX_NODE_MODULES = "<node_modules path>"
node docs/social/xiaohongshu-v0.6.3/tools/capture-extension.cjs
node docs/social/xiaohongshu-v0.6.3/tools/render-cards.cjs
```

脚本会验证卡片不存在 DOM 越界，并输出确定尺寸的 PNG。

## 发布前检查

- 保持 10 张卡顺序不变。
- 不删除“AI 生成示例图”“未调用 API”和 Eagle 演示说明。
- 不在正文或评论中粘贴 API Key、私人 Base URL、本机路径或 Eagle 图库名称。
- 发布入口指向 `AJ-nb/luck-power` 的 `v0.6.3` Release。
- 不将本项目描述成 Chrome 商店正式产品。

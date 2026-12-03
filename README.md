# 电键 · 加密摩斯通讯台

## 部署（Cloudflare Worker，不是 Pages）
1. 把本文件夹（public/、src/、wrangler.toml、package.json）推到一个新的 GitHub 仓库。
2. Cloudflare 控制台 → Workers & Pages → 创建 → Workers → 导入 Git 仓库，选这个仓库，部署命令保持默认 `npx wrangler deploy`。
3. 部署好后在该 Worker 的「设置 → 域和路由」添加自定义域，例如 morse.你的域名（workers.dev 在国内常被屏蔽）。
4. 手机和电脑都打开这个自定义域名即可。

## 结构
- public/index.html  网页
- src/worker.js      中转服务器（Durable Object，只按号码转发；内容两端 AES 加密，服务器看不到明文）

# 旅途小账本 · 网页端 + 后端

> 旅行花费记账的 Web 版本：上传 / 粘贴截图即可识别金额，多币种自动换算，多人费用汇总与结算建议，macOS 下还能与系统「备忘录」双向同步。

[![License: MIT](https://img.shields.io/badge/License-MIT-1E4D42.svg)](LICENSE)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF.svg)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18-087EA4.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38BDF8.svg)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4-000000.svg)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6.svg)](https://www.typescriptlang.org/)

<p align="center">
  <img src="docs/assets/web-detail.jpg" alt="网页端界面" width="860" />
</p>

这是「旅途小账本」的桌面网页端与本地后端服务。主力产品是微信小程序版本，小程序源码见 [WuShacho/travel-cost-miniapp](https://github.com/WuShacho/travel-cost-miniapp)；项目介绍页见 [wushacho.github.io/travel-cost](https://wushacho.github.io/travel-cost/)。

## 功能亮点

- **多旅程管理**：按旅程分账本，自动统计每个旅程的花费笔数、总花费与同行人数。
- **截图 OCR 识账**：上传、拖拽或直接 `Cmd/Ctrl + V` 粘贴支付截图，后端用 Tesseract.js（`chi_sim` + `eng`）识别文字，前端解析金额、币种与消费描述；支持一次上传多张图片。
- **多币种换算**：支持 30+ 币种，后端从 [frankfurter.dev](https://frankfurter.dev/) 获取汇率（失败时回退 [open.er-api.com](https://open.er-api.com/)），带 1 小时内存缓存。
- **个人 / 共用分开算**：每笔支出可标记「个人」或「共用」，记录付款人；汇总面板给出总花费、个人花费、共用花费、人均花费与每个人的分摊明细。
- **结算建议**：基于余额的贪心匹配生成最少转账笔数的结算方案（谁转给谁、转多少）。
- **Mac 备忘录同步（仅 macOS）**：通过 AppleScript 读取本机「备忘录」，解析其中的花费记录导入账本，也可以把当前账本写回「备忘录」；非 macOS 环境相关接口不可用，其余功能正常。
- **本地优先**：网页端数据保存在浏览器 `localStorage`，无需登录、无需数据库。

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 前端 `client/` | Vite 5 + React 18 + TypeScript + Tailwind CSS 3 + Phosphor Icons |
| 后端 `server/` | Express 4 + TypeScript + Multer + Tesseract.js 5 |
| OCR | Tesseract.js（`chi_sim` + `eng`，首次识别自动下载语言包） |
| 汇率 | frankfurter.dev 主源 + open.er-api.com 备用源 |
| 备忘录同步 | macOS `osascript` / AppleScript + HTML 解析 |

### 目录结构

```
.
├── client/                     # 网页端（Vite + React + Tailwind）
│   ├── src/
│   │   ├── App.tsx             # 旅程列表 ↔ 旅程详情
│   │   ├── components/         # UploadPanel / ExpenseList / SummaryPanel / SyncModal / ImportModal ...
│   │   ├── hooks/useExpenses.ts# 状态、本地存储、OCR/汇率/备忘录调用
│   │   ├── types/              # Expense / Task / Summary / Settlement 类型
│   │   └── utils/              # 金额格式化、备忘录文本生成
│   └── vite.config.ts          # /api 代理到 localhost:3001
├── server/                     # 后端（Express + TypeScript）
│   └── src/
│       ├── index.ts            # 入口，默认端口 3001
│       ├── routes/
│       │   ├── ocr.ts          # POST /api/ocr 图片 OCR（最多 10 张，单张 5MB）
│       │   ├── rates.ts        # GET /api/rates、/api/rates/currencies
│       │   └── notes.ts        # GET/POST /api/notes 备忘录读写（macOS）
│       └── utils/              # ocr.ts(金额解析) / exchangeRate.ts / appleScript.ts / notesReader.ts
└── docs/                       # GitHub Pages 介绍页（单文件 HTML + 静态资源）
```

## 本地运行

前置：Node.js 18+（开发时使用 Node 24 验证）。

```bash
# 1. 安装依赖
npm run install:all        # 等价于分别在 client/ 与 server/ 执行 npm install

# 2. 启动后端（http://localhost:3001）
npm run dev:server

# 3. 另开一个终端启动前端（http://localhost:5173，/api 自动代理到 3001）
npm run dev:client
```

也可以直接 `npm install && npm run dev` 用 `concurrently` 同时启动前后端。

### 构建验证

```bash
npm run build              # server: tsc；client: tsc -b && vite build
```

前端产物在 `client/dist/`，后端产物在 `server/dist/`（`npm start --prefix server` 启动）。

### 接口一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查 |
| `POST` | `/api/ocr` | 表单字段 `images`（最多 10 张图片）→ 返回每张图的识别明细与原始文本 |
| `GET` | `/api/rates?from=JPY&to=CNY` | 查询汇率 |
| `GET` | `/api/rates/currencies` | 支持的货币列表 |
| `GET` | `/api/notes`、`/api/notes/folders`、`/api/notes/:id` | 列出备忘录 / 文件夹 / 解析单篇备忘录中的花费（仅 macOS） |
| `POST` | `/api/notes` | 把当前账本写入备忘录（仅 macOS） |

### 说明与限制

- 本项目**不需要任何 API Key 或环境变量**；汇率接口为公开免费接口，OCR 使用本地 Tesseract.js。
- 首次调用 OCR 时 Tesseract.js 会联网下载 `chi_sim` / `eng` 语言包并缓存；离线环境需自行准备语言包。
- 备忘录同步依赖 macOS 的「备忘录」App 与 `osascript` 自动化权限（首次使用时系统会弹窗请求授权）；在 Windows / Linux 上该模块会报错，但不影响记账、OCR、汇率与结算功能。

## 相关仓库

- [WuShacho/travel-cost-miniapp](https://github.com/WuShacho/travel-cost-miniapp) —— 旅途小账本微信小程序（Taro + React + 云开发，含云函数与测试）

## 贡献与反馈

- Bug 反馈与功能建议：欢迎提 [Issue](https://github.com/WuShacho/travel-cost/issues) / Pull Request。
- 提交前请确认 `npm run build` 通过；涉及金额解析、汇率或结算逻辑的改动请附上可复现的样例数据。

## License

[MIT](LICENSE) © 2026 旅途小账本 contributors

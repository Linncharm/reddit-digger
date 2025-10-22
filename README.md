# Reddit 调研工具

一个基于 TypeScript + React + Vite 构建的 Reddit 数据调研工具，可以快速抓取指定 subreddit 的热门帖子，并导出为 CSV 格式用于分析。

## 功能特性

- 🎯 **精准筛选**：按照热度(hot)或最高赞(top)筛选帖子
- 📊 **数据导出**：一键导出为 CSV 格式，包含完整的帖子信息
- 💬 **评论抓取**：自动获取每个帖子的最高赞评论（可配置数量）
- 🖼️ **图片提取**：自动提取帖子和评论中的图片链接
- ⏰ **时间筛选**：支持按时间范围筛选（最近一个月/一年，并进一步筛选最近半年）
- 🔧 **可扩展**：良好的代码封装，便于后续功能扩展

## 导出数据包含

每条记录包含以下字段：
- 帖子标题、内容、图片
- Vote（点赞）数量
- 评论数量
- 前 N 条最高赞评论（作者、内容、点赞数、图片）
- 帖子链接和发布时间

## 获取 Reddit API 密钥

在使用本工具之前，你需要先获取 Reddit API 的访问凭证。请按以下步骤操作：

### 步骤 1：登录 Reddit

访问 [Reddit](https://www.reddit.com) 并登录你的账号（如果没有账号，需要先注册一个）。

### 步骤 2：创建应用

1. 访问 [Reddit Apps 页面](https://www.reddit.com/prefs/apps)
2. 滚动到页面底部，点击 **"create another app..."** 或 **"are you a developer? create an app..."**
3. 填写应用信息：
   - **name**：给你的应用起个名字，例如 `Reddit Research Tool`
   - **App type**：选择 **"script"**（重要！）
   - **description**：可以留空或填写描述
   - **about url**：可以留空
   - **redirect uri**：填写 `http://localhost:3000`（虽然我们不会用到，但这是必填项）
4. 点击 **"create app"** 按钮

### 步骤 3：获取凭证

创建成功后，你会看到应用的详细信息：

```
personal use script
[这里是一串字符] ← 这是你的 Client ID
```

```
secret
[这里是另一串字符] ← 这是你的 Client Secret
```

### 步骤 4：配置环境变量

1. 在项目根目录下，复制 `.env.example` 文件并重命名为 `.env`：
   ```bash
   cp .env.example .env
   ```

2. 编辑 `.env` 文件，填入你的凭证：
   ```env
   VITE_REDDIT_CLIENT_ID=你的Client_ID
   VITE_REDDIT_CLIENT_SECRET=你的Client_Secret
   VITE_REDDIT_USER_AGENT=reddit-research-tool/1.0.0
   ```

⚠️ **注意**：`.env` 文件已被添加到 `.gitignore`，不会被提交到 git 仓库，请妥善保管你的密钥。

## 安装和运行

### 前置要求

- Node.js >= 18
- pnpm（推荐）或 npm

### 安装依赖

```bash
# 使用 pnpm（推荐）
pnpm install

# 或使用 npm
npm install
```

### 配置环境变量

按照上面"获取 Reddit API 密钥"的步骤配置 `.env` 文件。

### 启动开发服务器

```bash
# 使用 pnpm
pnpm dev

# 或使用 npm
npm run dev
```

然后在浏览器中访问 `http://localhost:3000`

### 构建生产版本

```bash
# 使用 pnpm
pnpm build

# 或使用 npm
npm run build
```

## 使用说明

1. **输入 Subreddit 名称**：例如 `Fengshui`（不需要包含 `r/` 前缀）
2. **选择排序方式**：
   - Hot（热门）：当前热门的帖子
   - Top（最高赞）：历史最高赞的帖子
3. **选择时间范围**：最近一个月或最近一年（会进一步筛选最近半年的帖子）
4. **设置帖子数量**：要获取的帖子数量上限（1-500）
5. **设置评论数量**：每个帖子要获取的最高赞评论数（1-10）
6. **点击"开始抓取并导出"**：等待处理完成后，CSV 文件会自动下载

## 项目结构

```
reddit-research-tool/
├── src/
│   ├── api/
│   │   └── redditClient.ts      # Reddit API 封装
│   ├── types/
│   │   └── reddit.ts            # TypeScript 类型定义
│   ├── utils/
│   │   └── csvExport.ts         # CSV 导出工具
│   ├── App.tsx                  # 主应用组件
│   ├── App.css                  # 样式文件
│   ├── main.tsx                 # 入口文件
│   └── vite-env.d.ts           # Vite 环境类型
├── package.json                 # 项目配置
├── tsconfig.json               # TypeScript 配置
├── vite.config.ts              # Vite 配置
├── .env.example                # 环境变量示例
└── README.md                   # 本文件
```

## API 封装说明

`src/api/redditClient.ts` 提供了完整的 Reddit API 封装，主要方法包括：

- `getPosts(options)`: 获取帖子列表
- `getComments(subreddit, postId, limit)`: 获取帖子评论
- `extractPostImages(post)`: 提取帖子中的图片
- `extractCommentImages(comment)`: 提取评论中的图片
- `filterPostsByTime(posts, months)`: 按时间筛选帖子

这个封装设计为可复用的模块，方便后续开发其他基于 Reddit 的功能。

## 技术栈

- **React 18**: UI 框架
- **TypeScript**: 类型安全
- **Vite**: 构建工具
- **Axios**: HTTP 请求
- **Reddit API**: 数据源

## 注意事项

1. **API 限流**：Reddit API 有请求频率限制，本工具已内置延迟机制（每个帖子间隔 500ms）
2. **数据准确性**：Reddit API 返回的数据可能与网页端显示略有差异
3. **图片链接**：导出的图片链接为直链，部分链接可能需要 Reddit 登录才能访问
4. **半年筛选**：工具会自动筛选最近半年内的帖子，即使你选择了"最近一年"

## 常见问题

### Q: 提示"无法获取 Reddit API 访问令牌"
A: 请检查 `.env` 文件中的 `VITE_REDDIT_CLIENT_ID` 和 `VITE_REDDIT_CLIENT_SECRET` 是否正确配置。

### Q: 获取的帖子数量少于预期
A: 可能是因为：
1. 该 subreddit 帖子总数较少
2. 时间筛选（最近半年）过滤了部分帖子
3. Reddit API 的限制

### Q: 某些帖子没有图片
A: 并非所有帖子都包含图片，只有包含图片的帖子才会在导出的 CSV 中显示图片链接。

## License

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！

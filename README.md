# Reddit 调研工具

一个基于 **Python + PRAW** 后端和 **TypeScript + React** 前端的 Reddit 数据调研工具，可以快速抓取指定 subreddit 的热门帖子，并导出为 CSV 格式用于分析。

## 功能特性

- 🎯 **精准筛选**：按照热度(hot)或最高赞(top)筛选帖子
- 📊 **数据导出**：一键导出为 CSV 格式，包含完整的帖子信息
- 💬 **评论抓取**：自动获取每个帖子的最高赞评论（可配置数量）
- 🖼️ **图片提取**：自动提取帖子和评论中的图片链接
- ⏰ **时间筛选**：支持按时间范围筛选（小时/天/周/月/年/所有时间）
- 🔧 **可扩展**：良好的代码封装，便于后续功能扩展
- 🐍 **使用 PRAW**：采用 Reddit 官方推荐的 Python 库，数据更准确可靠

## 导出数据包含

每条记录包含以下字段：
- 帖子标题、内容、图片
- Vote（点赞）数量
- 评论数量
- 前 N 条最高赞评论（作者、内容、点赞数、图片）
- 帖子链接和发布时间

## 技术架构

- **后端**: Python 3.x + PRAW + Flask
- **前端**: React 18 + TypeScript + Vite
- **数据源**: Reddit API (通过 PRAW 访问)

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

### 步骤 4：配置后端环境变量

1. 进入 `backend` 目录，复制 `.env.example` 文件并重命名为 `.env`：
   ```bash
   cd backend
   cp .env.example .env
   ```

2. 编辑 `.env` 文件，填入你的凭证：
   ```env
   REDDIT_CLIENT_ID=你的Client_ID
   REDDIT_CLIENT_SECRET=你的Client_Secret
   REDDIT_USER_AGENT=reddit-research-tool:v1.0.0 (by /u/你的Reddit用户名)
   ```

⚠️ **注意**：`.env` 文件已被添加到 `.gitignore`，不会被提交到 git 仓库，请妥善保管你的密钥。

## 安装和运行

### 前置要求

- **Python**: >= 3.8
- **Node.js**: >= 18
- **pnpm**: 推荐使用 pnpm（也可以使用 npm）

### 1. 安装后端依赖

```bash
cd backend
pip install -r requirements.txt
```

或使用虚拟环境（推荐）：

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 2. 配置后端环境变量

按照上面"获取 Reddit API 密钥"的步骤配置 `backend/.env` 文件。

### 3. 启动后端服务

```bash
cd backend
python app.py
```

后端服务将在 `http://localhost:5000` 启动。

### 4. 安装前端依赖

在新的终端窗口：

```bash
# 回到项目根目录
pnpm install

# 或使用 npm
npm install
```

### 5. 启动前端开发服务器

```bash
pnpm dev

# 或使用 npm
npm run dev
```

然后在浏览器中访问 `http://localhost:3000`

## 使用说明

1. **确保后端服务已启动**（运行 `python backend/app.py`）
2. **输入 Subreddit 名称**：例如 `Fengshui`（不需要包含 `r/` 前缀）
3. **选择排序方式**：
   - Hot（当前热门）：当前正在热门的帖子
   - Top（历史最高赞）：按历史点赞数排序
4. **选择时间范围**：仅在 Top 排序时生效（小时/天/周/月/年/所有时间）
5. **设置帖子数量**：要获取的帖子数量上限（1-500）
6. **设置评论数量**：每个帖子要获取的最高赞评论数（1-10）
7. **点击"开始抓取并导出"**：等待处理完成后，CSV 文件会自动下载

## 项目结构

```
reddit-research-tool/
├── backend/                     # Python 后端
│   ├── app.py                  # Flask 应用主文件
│   ├── reddit_client.py        # PRAW Reddit API 封装
│   ├── requirements.txt        # Python 依赖
│   ├── .env.example           # 环境变量示例
│   └── .env                   # 环境变量配置（需自行创建）
├── src/                        # React 前端
│   ├── api/
│   │   └── backendClient.ts   # 后端 API 客户端
│   ├── App.tsx                # 主应用组件
│   ├── App.css                # 样式文件
│   ├── main.tsx               # 入口文件
│   └── vite-env.d.ts          # Vite 环境类型
├── package.json               # 前端项目配置
├── tsconfig.json              # TypeScript 配置
├── vite.config.ts             # Vite 配置
└── README.md                  # 本文件
```

## API 接口说明

### 后端 API

#### GET /api/health
健康检查接口

**响应**:
```json
{
  "status": "ok"
}
```

#### POST /api/posts
获取帖子数据

**请求体**:
```json
{
  "subreddit": "Fengshui",
  "sort_by": "hot",
  "time_filter": "month",
  "post_limit": 100,
  "comment_limit": 5
}
```

**响应**:
```json
{
  "success": true,
  "data": [...],
  "count": 100
}
```

#### POST /api/export-csv
导出 CSV 格式数据

**请求体**: 与 `/api/posts` 相同

**响应**:
```json
{
  "success": true,
  "csv_content": "...",
  "filename": "reddit_Fengshui_20250101_120000.csv"
}
```

## PRAW vs 直接调用 Reddit API

本项目采用 PRAW（Python Reddit API Wrapper）而非直接调用 Reddit API，原因如下：

1. **更准确的数据**：PRAW 是 Reddit 官方推荐的 Python 库，数据更可靠
2. **自动处理分页**：PRAW 自动处理 API 分页逻辑
3. **更好的错误处理**：内置重试和错误处理机制
4. **简化的认证流程**：PRAW 自动管理 OAuth 令牌
5. **社区支持**：大量文档和社区支持

## 常见问题

### Q: 提示"后端服务未启动"
A: 请确保已在 `backend` 目录运行 `python app.py` 启动后端服务。

### Q: 提示"无法获取 Reddit API 访问令牌"
A: 请检查 `backend/.env` 文件中的 `REDDIT_CLIENT_ID` 和 `REDDIT_CLIENT_SECRET` 是否正确配置。

### Q: 获取的帖子数量少于预期
A: 可能是因为：
1. 该 subreddit 帖子总数较少
2. Reddit API 的限制
3. 部分帖子被删除或隐藏

### Q: 某些帖子没有图片
A: 并非所有帖子都包含图片，只有包含图片的帖子才会在导出的 CSV 中显示图片链接。

### Q: 数据和网页上看到的不一致
A: PRAW 获取的是实时数据，Reddit 的点赞数会实时变化。如果仍有较大差异，请检查：
1. 排序方式是否选择正确（hot vs top）
2. 时间范围是否设置正确
3. 是否有缓存影响

## 开发说明

### 构建生产版本

前端：
```bash
pnpm build
# 或
npm run build
```

后端：
```bash
# 推荐使用 gunicorn 部署
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### 扩展功能

本项目架构清晰，便于扩展：

1. **添加新的数据字段**：在 `backend/reddit_client.py` 的 `_extract_post_data` 方法中添加
2. **添加新的过滤条件**：在 `backend/app.py` 中添加新的 API 端点
3. **修改导出格式**：在 `backend/app.py` 的 `generate_csv` 方法中修改

## License

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！

## 参考资源

- [PRAW 官方文档](https://praw.readthedocs.io/)
- [Reddit API 文档](https://www.reddit.com/dev/api/)
- [Flask 文档](https://flask.palletsprojects.com/)

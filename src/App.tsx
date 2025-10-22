import { useState } from 'react';
import { createBackendClient } from '@/api/backendClient';
import type { FetchPostsRequest } from '@/api/backendClient';
import './App.css';

function App() {
  const [subreddit, setSubreddit] = useState('Fengshui');
  const [postLimit, setPostLimit] = useState(100);
  const [timeFilter, setTimeFilter] = useState<'month' | 'year' | 'all'>('year');
  const [sortBy, setSortBy] = useState<'hot' | 'top'>('hot');
  const [topCommentsCount, setTopCommentsCount] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const handleFetch = async () => {
    setIsLoading(true);
    setProgress('正在连接后端服务...');
    setError('');

    try {
      const client = createBackendClient();

      // 检查后端服务是否可用
      const isHealthy = await client.healthCheck();
      if (!isHealthy) {
        throw new Error('后端服务未启动，请先运行 Python 后端服务');
      }

      setProgress('正在获取数据...');

      // 构建请求参数
      const request: FetchPostsRequest = {
        subreddit,
        sort_by: sortBy,
        time_filter: timeFilter,
        post_limit: postLimit,
        comment_limit: topCommentsCount,
      };

      // 调用后端 API 导出 CSV
      const result = await client.exportCSV(request);

      if (!result.success) {
        throw new Error(result.error || '导出失败');
      }

      setProgress(`成功获取 ${result.csv_content.split('\n').length - 1} 条数据，正在下载...`);

      // 下载 CSV 文件
      downloadCSV(result.csv_content, result.filename);

      setProgress(`✓ 成功导出数据到 ${result.filename}`);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '未知错误';
      setError(errorMessage);
      setProgress('');
      console.error('Export failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadCSV = (content: string, filename: string) => {
    // 添加 BOM 以支持中文
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });

    // 创建下载链接
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Reddit 调研工具</h1>
        <p>提取 subreddit 热门帖子并导出为 CSV</p>
      </header>

      <div className="container">
        <div className="form-section">
          <h2>配置选项</h2>

          <div className="form-group">
            <label htmlFor="subreddit">Subreddit 名称</label>
            <input
              id="subreddit"
              type="text"
              value={subreddit}
              onChange={(e) => setSubreddit(e.target.value)}
              placeholder="例如: Fengshui"
              disabled={isLoading}
            />
            <small>不需要包含 "r/" 前缀</small>
          </div>

          <div className="form-group">
            <label htmlFor="sortBy">排序方式</label>
            <select
              id="sortBy"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'hot' | 'top')}
              disabled={isLoading}
            >
              <option value="hot">Hot（当前热门）</option>
              <option value="top">Top（历史最高赞）</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="timeFilter">时间范围</label>
            <select
              id="timeFilter"
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as 'month' | 'year' | 'all')}
              disabled={isLoading}
            >
              <option value="month">最近一个月</option>
              <option value="year">最近一年</option>
              <option value="all">所有时间</option>
            </select>
            <small>仅在排序方式为 "Top" 时生效</small>
          </div>

          <div className="form-group">
            <label htmlFor="postLimit">帖子数量上限</label>
            <input
              id="postLimit"
              type="number"
              value={postLimit}
              onChange={(e) => setPostLimit(Number(e.target.value))}
              min={1}
              max={500}
              disabled={isLoading}
            />
            <small>最多获取多少个帖子（1-500）</small>
          </div>

          <div className="form-group">
            <label htmlFor="commentsCount">每个帖子的评论数</label>
            <input
              id="commentsCount"
              type="number"
              value={topCommentsCount}
              onChange={(e) => setTopCommentsCount(Number(e.target.value))}
              min={1}
              max={10}
              disabled={isLoading}
            />
            <small>获取每个帖子的前几条最高赞评论（1-10）</small>
          </div>

          <button
            className="fetch-button"
            onClick={handleFetch}
            disabled={isLoading || !subreddit}
          >
            {isLoading ? '处理中...' : '开始抓取并导出'}
          </button>
        </div>

        {progress && (
          <div className="progress-section">
            <h3>进度</h3>
            <p>{progress}</p>
          </div>
        )}

        {error && (
          <div className="error-section">
            <h3>错误</h3>
            <p>{error}</p>
            <small>
              如果提示后端服务未启动，请确保已运行：
              <br />
              <code>cd backend && python app.py</code>
              <br />
              <br />
              如果提示 API 密钥错误，请检查 backend/.env 文件配置。
              <br />
              参考 README.md 获取 Reddit API 密钥的详细步骤。
            </small>
          </div>
        )}

        <div className="info-section">
          <h3>使用说明</h3>
          <ol>
            <li>确保 Python 后端服务已启动（在 backend 目录运行 <code>python app.py</code>）</li>
            <li>输入要调研的 Subreddit 名称（如 Fengshui）</li>
            <li>选择排序方式和时间范围</li>
            <li>设置要获取的帖子数量和评论数量</li>
            <li>点击"开始抓取并导出"按钮</li>
            <li>等待处理完成后，CSV 文件会自动下载</li>
          </ol>

          <h3>导出数据包含</h3>
          <ul>
            <li>帖子标题、内容、图片</li>
            <li>Vote（点赞）数量</li>
            <li>评论数量</li>
            <li>前 N 条最高赞评论（包括作者、内容、点赞数、图片）</li>
            <li>帖子链接和发布时间</li>
          </ul>

          <h3>技术栈</h3>
          <ul>
            <li><strong>后端</strong>: Python + PRAW (官方推荐的 Reddit API 库) + Flask</li>
            <li><strong>前端</strong>: React + TypeScript + Vite</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;

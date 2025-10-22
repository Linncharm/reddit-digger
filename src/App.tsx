import { useState } from 'react';
import { createRedditClient } from '@/api/redditClient';
import type { ExportData, FetchOptions, ExportOptions } from '@/types/reddit';
import { exportToCSV, formatDate } from '@/utils/csvExport';
import './App.css';

function App() {
  const [subreddit, setSubreddit] = useState('Fengshui');
  const [postLimit, setPostLimit] = useState(100);
  const [timeFilter, setTimeFilter] = useState<'month' | 'year'>('month');
  const [sortBy, setSortBy] = useState<'hot' | 'top'>('hot');
  const [topCommentsCount, setTopCommentsCount] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const exportOptions: ExportOptions = {
    includeTitle: true,
    includeContent: true,
    includeImages: true,
    includeVotes: true,
    includeComments: true,
    topCommentsCount,
  };

  const handleFetch = async () => {
    setIsLoading(true);
    setProgress('正在初始化...');
    setError('');

    try {
      // 创建 Reddit 客户端
      const client = createRedditClient();

      setProgress('正在获取帖子列表...');

      // 获取帖子
      const fetchOptions: FetchOptions = {
        subreddit,
        limit: postLimit,
        timeFilter: timeFilter === 'month' ? 'month' : 'year',
        sortBy,
      };

      const posts = await client.getPosts(fetchOptions);

      // 根据时间过滤（最近半年）
      const filteredPosts = client.filterPostsByTime(posts, 6);

      // 按 score 排序
      const sortedPosts = filteredPosts.sort((a, b) => b.score - a.score);

      // 取前 N 个
      const topPosts = sortedPosts.slice(0, postLimit);

      setProgress(`找到 ${topPosts.length} 个帖子，正在获取评论...`);

      // 获取每个帖子的评论
      const exportData: ExportData[] = [];

      for (let i = 0; i < topPosts.length; i++) {
        const post = topPosts[i];
        setProgress(`处理帖子 ${i + 1}/${topPosts.length}: ${post.title.slice(0, 50)}...`);

        // 获取评论
        const comments = await client.getComments(
          subreddit,
          post.id,
          topCommentsCount
        );

        // 提取帖子图片
        const postImages = client.extractPostImages(post);

        // 处理评论数据
        const topComments = comments.map((comment) => ({
          author: comment.author,
          content: comment.body,
          score: comment.score,
          images: client.extractCommentImages(comment),
        }));

        exportData.push({
          title: post.title,
          content: post.selftext || '',
          images: postImages,
          voteCount: post.score,
          commentCount: post.num_comments,
          topComments,
          postUrl: `https://reddit.com${post.permalink}`,
          createdAt: formatDate(post.created_utc),
        });

        // 添加延迟避免请求过快
        if (i < topPosts.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      setProgress('正在生成 CSV 文件...');

      // 导出 CSV
      const filename = `reddit_${subreddit}_${new Date().toISOString().split('T')[0]}.csv`;
      exportToCSV(exportData, filename);

      setProgress(`✓ 成功导出 ${exportData.length} 条数据到 ${filename}`);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '未知错误';
      setError(errorMessage);
      setProgress('');
      console.error('Export failed:', err);
    } finally {
      setIsLoading(false);
    }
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
              <option value="hot">Hot（热门）</option>
              <option value="top">Top（最高赞）</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="timeFilter">时间范围</label>
            <select
              id="timeFilter"
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as 'month' | 'year')}
              disabled={isLoading}
            >
              <option value="month">最近一个月</option>
              <option value="year">最近一年</option>
            </select>
            <small>注意：会进一步筛选最近半年内的帖子</small>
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
              如果提示 API 密钥错误，请检查 .env 文件配置。
              <br />
              参考 README.md 获取 Reddit API 密钥的详细步骤。
            </small>
          </div>
        )}

        <div className="info-section">
          <h3>使用说明</h3>
          <ol>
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
        </div>
      </div>
    </div>
  );
}

export default App;

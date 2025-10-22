import axios, { AxiosInstance } from 'axios';
import type {
  RedditApiResponse,
  RedditCommentsResponse,
  RedditPost,
  RedditComment,
  FetchOptions,
} from '@/types/reddit';

/**
 * Reddit API 客户端封装类
 * 负责处理所有与 Reddit API 的交互
 */
export class RedditClient {
  private axiosInstance: AxiosInstance;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(
    private clientId: string,
    private clientSecret: string,
    private userAgent: string
  ) {
    this.axiosInstance = axios.create({
      baseURL: 'https://oauth.reddit.com',
      headers: {
        'User-Agent': userAgent,
      },
    });
  }

  /**
   * 获取 OAuth 访问令牌
   * Reddit API 需要先获取 access token 才能访问数据
   */
  private async getAccessToken(): Promise<string> {
    // 如果 token 还有效，直接返回
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      const auth = btoa(`${this.clientId}:${this.clientSecret}`);
      const response = await axios.post(
        'https://www.reddit.com/api/v1/access_token',
        'grant_type=client_credentials',
        {
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': this.userAgent,
          },
        }
      );

      this.accessToken = response.data.access_token;
      // 设置过期时间（提前5分钟刷新）
      this.tokenExpiry = Date.now() + (response.data.expires_in - 300) * 1000;

      // 更新 axios 实例的 token
      this.axiosInstance.defaults.headers.common[
        'Authorization'
      ] = `Bearer ${this.accessToken}`;

      return this.accessToken;
    } catch (error) {
      console.error('Failed to get access token:', error);
      throw new Error('无法获取 Reddit API 访问令牌，请检查你的 Client ID 和 Secret');
    }
  }

  /**
   * 获取 subreddit 的帖子列表
   */
  async getPosts(options: FetchOptions): Promise<RedditPost[]> {
    await this.getAccessToken();

    const { subreddit, limit, sortBy, timeFilter } = options;
    const posts: RedditPost[] = [];
    let after: string | null = null;

    try {
      // Reddit API 每次最多返回 100 条，需要分页获取
      while (posts.length < limit) {
        const params: Record<string, string | number> = {
          limit: Math.min(100, limit - posts.length),
          raw_json: 1,
        };

        if (after) {
          params.after = after;
        }

        if (sortBy === 'top' && timeFilter) {
          params.t = timeFilter;
        }

        const response = await this.axiosInstance.get<RedditApiResponse>(
          `/r/${subreddit}/${sortBy}`,
          { params }
        );

        const fetchedPosts = response.data.data.children.map(
          (child) => child.data
        );

        if (fetchedPosts.length === 0) {
          break; // 没有更多帖子了
        }

        posts.push(...fetchedPosts);
        after = response.data.data.after;

        if (!after) {
          break; // 已经到最后一页
        }
      }

      // 返回指定数量的帖子
      return posts.slice(0, limit);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      throw new Error(`无法获取 r/${subreddit} 的帖子列表`);
    }
  }

  /**
   * 获取帖子的评论
   * @param subreddit - subreddit 名称
   * @param postId - 帖子 ID
   * @param limit - 获取前几条评论
   */
  async getComments(
    subreddit: string,
    postId: string,
    limit: number = 5
  ): Promise<RedditComment[]> {
    await this.getAccessToken();

    try {
      const response = await this.axiosInstance.get<
        [RedditApiResponse, RedditCommentsResponse]
      >(`/r/${subreddit}/comments/${postId}`, {
        params: {
          limit,
          sort: 'top', // 按 top 排序获取最高赞评论
          raw_json: 1,
        },
      });

      // Reddit API 返回一个数组，第二个元素是评论数据
      const commentsData = response.data[1];
      const comments = commentsData.data.children
        .filter((child) => child.kind === 't1') // t1 是评论类型
        .map((child) => child.data)
        .slice(0, limit);

      return comments;
    } catch (error) {
      console.error(`Failed to fetch comments for post ${postId}:`, error);
      return []; // 获取评论失败时返回空数组，不影响主流程
    }
  }

  /**
   * 从帖子中提取图片 URL
   */
  extractPostImages(post: RedditPost): string[] {
    const images: string[] = [];

    // 1. 检查 preview 字段
    if (post.preview?.images?.[0]?.source?.url) {
      const url = post.preview.images[0].source.url;
      // Reddit 图片 URL 中的 &amp; 需要解码
      images.push(url.replace(/&amp;/g, '&'));
    }

    // 2. 检查 thumbnail
    if (
      post.thumbnail &&
      post.thumbnail.startsWith('http') &&
      !post.thumbnail.includes('thumbs.redditmedia.com')
    ) {
      images.push(post.thumbnail);
    }

    // 3. 检查 URL 是否是图片链接
    if (post.url && /\.(jpg|jpeg|png|gif|webp)$/i.test(post.url)) {
      images.push(post.url);
    }

    return [...new Set(images)]; // 去重
  }

  /**
   * 从评论中提取图片 URL
   */
  extractCommentImages(comment: RedditComment): string[] {
    const images: string[] = [];

    if (comment.media_metadata) {
      Object.values(comment.media_metadata).forEach((media) => {
        if (media.s?.u) {
          images.push(media.s.u.replace(/&amp;/g, '&'));
        }
      });
    }

    return images;
  }

  /**
   * 根据时间过滤器筛选帖子（最近半年等）
   */
  filterPostsByTime(posts: RedditPost[], months: number = 6): RedditPost[] {
    const now = Date.now() / 1000; // Reddit 使用秒级时间戳
    const cutoffTime = now - months * 30 * 24 * 60 * 60;

    return posts.filter((post) => post.created_utc >= cutoffTime);
  }
}

/**
 * 创建 Reddit 客户端实例
 */
export function createRedditClient(): RedditClient {
  const clientId = import.meta.env.VITE_REDDIT_CLIENT_ID;
  const clientSecret = import.meta.env.VITE_REDDIT_CLIENT_SECRET;
  const userAgent = import.meta.env.VITE_REDDIT_USER_AGENT || 'reddit-research-tool/1.0.0';

  if (!clientId || !clientSecret) {
    throw new Error(
      '请在 .env 文件中配置 VITE_REDDIT_CLIENT_ID 和 VITE_REDDIT_CLIENT_SECRET'
    );
  }

  return new RedditClient(clientId, clientSecret, userAgent);
}

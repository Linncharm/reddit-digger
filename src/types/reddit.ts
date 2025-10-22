// Reddit API 响应类型定义

export interface RedditPost {
  id: string;
  title: string;
  author: string;
  selftext: string; // 帖子正文内容
  url: string;
  permalink: string;
  created_utc: number;
  score: number; // vote 数量
  num_comments: number;
  thumbnail?: string;
  preview?: {
    images: Array<{
      source: {
        url: string;
        width: number;
        height: number;
      };
      resolutions: Array<{
        url: string;
        width: number;
        height: number;
      }>;
    }>;
  };
}

export interface RedditComment {
  id: string;
  author: string;
  body: string;
  score: number;
  created_utc: number;
  replies?: RedditComment[];
  // 评论中的图片（如果有）
  media_metadata?: Record<string, {
    e: string;
    m: string;
    s: {
      u: string;
      x: number;
      y: number;
    };
  }>;
}

export interface RedditApiResponse {
  kind: string;
  data: {
    after: string | null;
    before: string | null;
    children: Array<{
      kind: string;
      data: RedditPost;
    }>;
  };
}

export interface RedditCommentsResponse {
  kind: string;
  data: {
    children: Array<{
      kind: string;
      data: RedditComment;
    }>;
  };
}

export interface ExportData {
  title: string;
  content: string;
  images: string[];
  voteCount: number;
  commentCount: number;
  topComments: Array<{
    author: string;
    content: string;
    score: number;
    images: string[];
  }>;
  postUrl: string;
  createdAt: string;
}

export interface FetchOptions {
  subreddit: string;
  limit: number; // 最多获取多少帖子
  timeFilter: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';
  sortBy: 'hot' | 'new' | 'top' | 'rising';
}

export interface ExportOptions {
  includeTitle: boolean;
  includeContent: boolean;
  includeImages: boolean;
  includeVotes: boolean;
  includeComments: boolean;
  topCommentsCount: number; // 导出前几条评论
}

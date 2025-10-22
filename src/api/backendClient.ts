/**
 * 后端 API 客户端
 * 调用 Python Flask 后端服务
 */

import axios from 'axios';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export interface FetchPostsRequest {
  subreddit: string;
  sort_by: 'hot' | 'top' | 'new' | 'rising';
  time_filter: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';
  post_limit: number;
  comment_limit: number;
}

export interface Comment {
  id: string;
  author: string;
  body: string;
  score: number;
  created_utc: number;
  images: string[];
}

export interface Post {
  id: string;
  title: string;
  selftext: string;
  author: string;
  score: number;
  upvote_ratio: number;
  num_comments: number;
  created_utc: number;
  url: string;
  permalink: string;
  images: string[];
  is_self: boolean;
  link_flair_text: string | null;
  top_comments: Comment[];
}

export interface FetchPostsResponse {
  success: boolean;
  data: Post[];
  count: number;
  error?: string;
}

export interface ExportCSVResponse {
  success: boolean;
  csv_content: string;
  filename: string;
  error?: string;
}

/**
 * 后端 API 客户端类
 */
export class BackendClient {
  private baseURL: string;

  constructor(baseURL: string = BACKEND_URL) {
    this.baseURL = baseURL;
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseURL}/api/health`);
      return response.data.status === 'ok';
    } catch (error) {
      console.error('Backend health check failed:', error);
      return false;
    }
  }

  /**
   * 获取帖子数据
   */
  async fetchPosts(request: FetchPostsRequest): Promise<FetchPostsResponse> {
    try {
      const response = await axios.post<FetchPostsResponse>(
        `${this.baseURL}/api/posts`,
        request
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        return {
          success: false,
          data: [],
          count: 0,
          error: error.response.data.error || error.message,
        };
      }
      throw error;
    }
  }

  /**
   * 导出 CSV
   */
  async exportCSV(request: FetchPostsRequest): Promise<ExportCSVResponse> {
    try {
      const response = await axios.post<ExportCSVResponse>(
        `${this.baseURL}/api/export-csv`,
        request
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        return {
          success: false,
          csv_content: '',
          filename: '',
          error: error.response.data.error || error.message,
        };
      }
      throw error;
    }
  }
}

/**
 * 创建后端客户端实例
 */
export function createBackendClient(): BackendClient {
  return new BackendClient();
}

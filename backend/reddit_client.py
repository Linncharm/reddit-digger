"""
Reddit 数据抓取模块
使用 PRAW (Python Reddit API Wrapper) 进行数据获取
"""

import praw
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

load_dotenv()


class RedditClient:
    """Reddit 客户端封装类"""

    def __init__(self):
        """初始化 PRAW Reddit 实例"""
        self.reddit = praw.Reddit(
            client_id=os.getenv('REDDIT_CLIENT_ID'),
            client_secret=os.getenv('REDDIT_CLIENT_SECRET'),
            user_agent=os.getenv('REDDIT_USER_AGENT', 'reddit-research-tool:v1.0.0')
        )
        # 设置为只读模式
        self.reddit.read_only = True

    def get_posts(
        self,
        subreddit_name: str,
        sort_by: str = 'hot',
        time_filter: str = 'month',
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """
        获取 subreddit 的帖子列表

        Args:
            subreddit_name: subreddit 名称
            sort_by: 排序方式 ('hot', 'top', 'new', 'rising')
            time_filter: 时间范围 ('hour', 'day', 'week', 'month', 'year', 'all')
            limit: 获取数量上限

        Returns:
            帖子列表，每个帖子包含完整信息
        """
        try:
            subreddit = self.reddit.subreddit(subreddit_name)

            # 根据排序方式获取帖子
            if sort_by == 'hot':
                submissions = subreddit.hot(limit=limit)
            elif sort_by == 'top':
                submissions = subreddit.top(time_filter=time_filter, limit=limit)
            elif sort_by == 'new':
                submissions = subreddit.new(limit=limit)
            elif sort_by == 'rising':
                submissions = subreddit.rising(limit=limit)
            else:
                submissions = subreddit.hot(limit=limit)

            posts = []
            for submission in submissions:
                post_data = self._extract_post_data(submission)
                posts.append(post_data)

            return posts

        except Exception as e:
            raise Exception(f"获取帖子失败: {str(e)}")

    def get_top_comments(
        self,
        subreddit_name: str,
        post_id: str,
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        """
        获取帖子的最高赞评论

        Args:
            subreddit_name: subreddit 名称
            post_id: 帖子 ID
            limit: 获取数量

        Returns:
            评论列表
        """
        try:
            submission = self.reddit.submission(id=post_id)

            # 按照最高赞排序评论
            submission.comment_sort = 'top'
            submission.comments.replace_more(limit=0)  # 不展开 "more comments"

            comments = []
            for comment in submission.comments[:limit]:
                if hasattr(comment, 'body'):  # 确保是评论对象
                    comment_data = {
                        'id': comment.id,
                        'author': str(comment.author) if comment.author else '[deleted]',
                        'body': comment.body,
                        'score': comment.score,
                        'created_utc': comment.created_utc,
                        'images': self._extract_comment_images(comment)
                    }
                    comments.append(comment_data)

            return comments

        except Exception as e:
            print(f"获取评论失败 (post_id={post_id}): {str(e)}")
            return []

    def _extract_post_data(self, submission) -> Dict[str, Any]:
        """从 PRAW Submission 对象中提取数据"""
        # 提取图片
        images = []

        # 1. 检查 preview
        if hasattr(submission, 'preview') and 'images' in submission.preview:
            try:
                source_url = submission.preview['images'][0]['source']['url']
                images.append(source_url.replace('&amp;', '&'))
            except (KeyError, IndexError):
                pass

        # 2. 检查 URL 是否是图片
        if submission.url and any(submission.url.lower().endswith(ext) for ext in ['.jpg', '.jpeg', '.png', '.gif', '.webp']):
            images.append(submission.url)

        # 3. 检查是否是 gallery
        if hasattr(submission, 'is_gallery') and submission.is_gallery:
            if hasattr(submission, 'media_metadata'):
                for item_id, item_data in submission.media_metadata.items():
                    if 's' in item_data and 'u' in item_data['s']:
                        img_url = item_data['s']['u'].replace('&amp;', '&')
                        images.append(img_url)

        # 去重
        images = list(dict.fromkeys(images))

        return {
            'id': submission.id,
            'title': submission.title,
            'selftext': submission.selftext,
            'author': str(submission.author) if submission.author else '[deleted]',
            'score': submission.score,
            'upvote_ratio': submission.upvote_ratio,
            'num_comments': submission.num_comments,
            'created_utc': submission.created_utc,
            'url': submission.url,
            'permalink': f"https://reddit.com{submission.permalink}",
            'images': images,
            'is_self': submission.is_self,
            'link_flair_text': submission.link_flair_text
        }

    def _extract_comment_images(self, comment) -> List[str]:
        """从评论中提取图片"""
        images = []

        # 检查评论的 body 中是否有图片链接
        # Reddit 评论中的图片通常以 Markdown 格式或纯链接形式出现
        import re
        if hasattr(comment, 'body'):
            # 提取 Markdown 图片: ![alt](url)
            markdown_images = re.findall(r'!\[.*?\]\((https?://[^\)]+)\)', comment.body)
            images.extend(markdown_images)

            # 提取纯 URL 图片链接
            url_images = re.findall(r'(https?://[^\s]+\.(?:jpg|jpeg|png|gif|webp))', comment.body, re.IGNORECASE)
            images.extend(url_images)

        return list(dict.fromkeys(images))  # 去重

    def get_posts_with_comments(
        self,
        subreddit_name: str,
        sort_by: str = 'hot',
        time_filter: str = 'month',
        post_limit: int = 100,
        comment_limit: int = 5
    ) -> List[Dict[str, Any]]:
        """
        获取帖子及其评论的完整数据

        Args:
            subreddit_name: subreddit 名称
            sort_by: 排序方式
            time_filter: 时间范围
            post_limit: 帖子数量
            comment_limit: 每个帖子的评论数量

        Returns:
            完整的数据列表，包含帖子和评论
        """
        posts = self.get_posts(subreddit_name, sort_by, time_filter, post_limit)

        for post in posts:
            comments = self.get_top_comments(subreddit_name, post['id'], comment_limit)
            post['top_comments'] = comments

        return posts

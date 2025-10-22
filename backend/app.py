"""
Flask 后端服务
提供 Reddit 数据抓取 API
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from reddit_client import RedditClient
import csv
import io
from datetime import datetime

app = Flask(__name__)
CORS(app)  # 允许前端跨域访问

# 初始化 Reddit 客户端
reddit_client = RedditClient()


@app.route('/api/health', methods=['GET'])
def health_check():
    """健康检查"""
    return jsonify({'status': 'ok'})


@app.route('/api/posts', methods=['POST'])
def get_posts():
    """
    获取 Reddit 帖子数据

    请求体:
    {
        "subreddit": "Fengshui",
        "sort_by": "hot",
        "time_filter": "month",
        "post_limit": 100,
        "comment_limit": 5
    }
    """
    try:
        data = request.json
        subreddit = data.get('subreddit', 'Fengshui')
        sort_by = data.get('sort_by', 'hot')
        time_filter = data.get('time_filter', 'month')
        post_limit = int(data.get('post_limit', 100))
        comment_limit = int(data.get('comment_limit', 5))

        # 参数验证
        if not subreddit:
            return jsonify({'error': 'subreddit 参数必填'}), 400

        if sort_by not in ['hot', 'top', 'new', 'rising']:
            return jsonify({'error': 'sort_by 必须是 hot, top, new 或 rising'}), 400

        if time_filter not in ['hour', 'day', 'week', 'month', 'year', 'all']:
            return jsonify({'error': 'time_filter 必须是 hour, day, week, month, year 或 all'}), 400

        # 获取数据
        posts = reddit_client.get_posts_with_comments(
            subreddit_name=subreddit,
            sort_by=sort_by,
            time_filter=time_filter,
            post_limit=post_limit,
            comment_limit=comment_limit
        )

        return jsonify({
            'success': True,
            'data': posts,
            'count': len(posts)
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/export-csv', methods=['POST'])
def export_csv():
    """
    导出 CSV 格式数据

    请求体与 /api/posts 相同
    返回 CSV 文件内容
    """
    try:
        data = request.json
        subreddit = data.get('subreddit', 'Fengshui')
        sort_by = data.get('sort_by', 'hot')
        time_filter = data.get('time_filter', 'month')
        post_limit = int(data.get('post_limit', 100))
        comment_limit = int(data.get('comment_limit', 5))

        # 获取数据
        posts = reddit_client.get_posts_with_comments(
            subreddit_name=subreddit,
            sort_by=sort_by,
            time_filter=time_filter,
            post_limit=post_limit,
            comment_limit=comment_limit
        )

        # 生成 CSV
        csv_content = generate_csv(posts, comment_limit)

        return jsonify({
            'success': True,
            'csv_content': csv_content,
            'filename': f'reddit_{subreddit}_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


def generate_csv(posts, comment_limit):
    """生成 CSV 内容"""
    output = io.StringIO()

    # 构建表头
    headers = [
        '帖子标题',
        '帖子内容',
        '帖子图片',
        'Vote数量',
        '评论数量',
    ]

    # 添加评论列
    for i in range(1, comment_limit + 1):
        headers.extend([
            f'评论{i}-作者',
            f'评论{i}-内容',
            f'评论{i}-点赞数',
            f'评论{i}-图片',
        ])

    headers.extend(['帖子链接', '发布时间'])

    writer = csv.writer(output)
    writer.writerow(headers)

    # 写入数据
    for post in posts:
        row = [
            post['title'],
            post['selftext'],
            '; '.join(post['images']),
            post['score'],
            post['num_comments'],
        ]

        # 添加评论数据
        top_comments = post.get('top_comments', [])
        for i in range(comment_limit):
            if i < len(top_comments):
                comment = top_comments[i]
                row.extend([
                    comment['author'],
                    comment['body'],
                    comment['score'],
                    '; '.join(comment['images']),
                ])
            else:
                row.extend(['', '', '', ''])

        # 添加帖子链接和时间
        created_time = datetime.fromtimestamp(post['created_utc']).strftime('%Y-%m-%d %H:%M:%S')
        row.extend([post['permalink'], created_time])

        writer.writerow(row)

    return output.getvalue()


if __name__ == '__main__':
    print("=" * 60)
    print("Reddit 调研工具后端服务启动中...")
    print("=" * 60)
    print("API 端点:")
    print("  - GET  /api/health        - 健康检查")
    print("  - POST /api/posts         - 获取帖子数据")
    print("  - POST /api/export-csv    - 导出 CSV")
    print("=" * 60)
    print("服务运行在: http://localhost:5000")
    print("=" * 60)

    app.run(debug=True, host='0.0.0.0', port=5000)

import type { ExportData } from '@/types/reddit';

/**
 * CSV 导出工具函数
 */

/**
 * 转义 CSV 字段中的特殊字符
 */
function escapeCsvField(field: string | number): string {
  if (typeof field === 'number') {
    return field.toString();
  }

  // 如果字段包含逗号、双引号或换行符，需要用双引号包裹
  if (field.includes(',') || field.includes('"') || field.includes('\n')) {
    // 双引号需要转义为两个双引号
    return `"${field.replace(/"/g, '""')}"`;
  }

  return field;
}

/**
 * 将数据导出为 CSV 格式并下载
 */
export function exportToCSV(data: ExportData[], filename: string = 'reddit_data.csv'): void {
  if (data.length === 0) {
    alert('没有数据可以导出');
    return;
  }

  // 构建 CSV 头部
  const headers = [
    '帖子标题',
    '帖子内容',
    '帖子图片',
    'Vote数量',
    '评论数量',
    '评论1-作者',
    '评论1-内容',
    '评论1-点赞数',
    '评论1-图片',
    '评论2-作者',
    '评论2-内容',
    '评论2-点赞数',
    '评论2-图片',
    '评论3-作者',
    '评论3-内容',
    '评论3-点赞数',
    '评论3-图片',
    '评论4-作者',
    '评论4-内容',
    '评论4-点赞数',
    '评论4-图片',
    '评论5-作者',
    '评论5-内容',
    '评论5-点赞数',
    '评论5-图片',
    '帖子链接',
    '发布时间',
  ];

  // 构建 CSV 行
  const rows = data.map((item) => {
    const row: (string | number)[] = [
      item.title,
      item.content,
      item.images.join('; '), // 多个图片用分号分隔
      item.voteCount,
      item.commentCount,
    ];

    // 添加前5条评论
    for (let i = 0; i < 5; i++) {
      if (i < item.topComments.length) {
        const comment = item.topComments[i];
        row.push(
          comment.author,
          comment.content,
          comment.score,
          comment.images.join('; ')
        );
      } else {
        // 如果评论不足5条，填充空值
        row.push('', '', '', '');
      }
    }

    row.push(item.postUrl, item.createdAt);

    return row;
  });

  // 组合成 CSV 字符串
  const csvContent = [
    headers.map(escapeCsvField).join(','),
    ...rows.map((row) => row.map(escapeCsvField).join(',')),
  ].join('\n');

  // 添加 BOM 以支持中文
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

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
}

/**
 * 格式化日期
 */
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  return date.toISOString().split('T')[0]; // YYYY-MM-DD 格式
}

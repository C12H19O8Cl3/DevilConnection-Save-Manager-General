/** 文档直接从 GitHub main 分支读取：推送文档后无需重新构建或部署即可生效 */
const DOCUMENTS_BASE_URL =
  'https://raw.githubusercontent.com/C12H19O8Cl3/DevilConnection-Save-Manager-General/main/src/assets/documents/';

export const USAGE_DOCUMENT_PATH = 'usage.md';

function normalizeDocumentPath(path) {
  if (typeof path !== 'string') {
    throw new Error('文档路径无效');
  }
  const normalized = path.trim().replace(/^\.\//, '');
  const segments = normalized.split('/');
  if (
    !normalized ||
    normalized.startsWith('/') ||
    normalized.includes('\\') ||
    /^[a-z][a-z\d+.-]*:/i.test(normalized) ||
    segments.some(segment => !segment || segment === '.' || segment === '..')
  ) {
    throw new Error(`文档路径无效：${path}`);
  }
  return segments.map(encodeURIComponent).join('/');
}

async function fetchFromDocuments(path) {
  // GitHub Raw 和浏览器都可能缓存旧内容，用 no-store 加时间戳尽量拿到最新版本
  const url = `${DOCUMENTS_BASE_URL}${path}${path.includes('?') ? '&' : '?'}t=${Date.now()}`;
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response;
}

export async function fetchDocumentList() {
  const response = await fetchFromDocuments('list.json');
  let list;
  try {
    list = await response.json();
  } catch {
    throw new Error('文档列表不是有效的 JSON');
  }
  if (!Array.isArray(list)) {
    throw new Error('文档列表格式不正确');
  }
  return list.flatMap(item => {
    if (!item || typeof item.name !== 'string' || typeof item.path !== 'string') return [];
    try {
      normalizeDocumentPath(item.path);
    } catch {
      return [];
    }
    return [{ name: item.name.trim() || item.path.trim(), path: item.path.trim().replace(/^\.\//, '') }];
  });
}

export async function fetchDocumentMarkdown(path) {
  const response = await fetchFromDocuments(normalizeDocumentPath(path));
  return response.text();
}

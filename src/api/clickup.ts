import type { PageNode, PageContent } from '../types';

const BASE = '/clickup-api';

async function request<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      Authorization: token,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (res.status === 429) {
    const retryAfter = Number(res.headers.get('Retry-After') || '5');
    await delay(retryAfter * 1000);
    return request(path, token, options);
  }

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ClickUp API ${res.status}: ${body}`);
  }

  return res.json();
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function validateToken(token: string): Promise<boolean> {
  try {
    await request('/v2/team', token);
    return true;
  } catch {
    return false;
  }
}

export async function getWorkspaceId(token: string): Promise<string> {
  const data = await request<{ teams: { id: string }[] }>(
    '/v2/team',
    token,
  );
  return data.teams[0].id;
}

export async function listDocPages(
  token: string,
  workspaceId: string,
  docId: string,
): Promise<PageNode[]> {
  try {
    // Try fetching full tree first
    const data = await request<PageNode[] | { pages: PageNode[] }>(
      `/v3/workspaces/${workspaceId}/docs/${docId}/pages?max_page_depth=-1`,
      token,
    );
    return unwrapPages(data);
  } catch (err) {
    // If doc has too many pages, fetch top-level only then recurse
    if (err instanceof Error && err.message.includes('too many pages')) {
      return listDocPagesRecursive(token, workspaceId, docId);
    }
    throw err;
  }
}

// API may return a raw array or { pages: [...] } — handle both
function unwrapPages(data: unknown): PageNode[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && 'pages' in data) {
    return (data as { pages: PageNode[] }).pages ?? [];
  }
  return [];
}

async function listDocPagesRecursive(
  token: string,
  workspaceId: string,
  docId: string,
): Promise<PageNode[]> {
  const data = await request<unknown>(
    `/v3/workspaces/${workspaceId}/docs/${docId}/pages?max_page_depth=0`,
    token,
  );
  const topPages = unwrapPages(data);

  for (const page of topPages) {
    await fillChildren(token, workspaceId, docId, page);
  }
  return topPages;
}

async function fillChildren(
  token: string,
  workspaceId: string,
  docId: string,
  page: PageNode,
): Promise<void> {
  try {
    const data = await request<unknown>(
      `/v3/workspaces/${workspaceId}/docs/${docId}/pages?max_page_depth=0&parent_page_id=${page.id}`,
      token,
    );
    page.pages = unwrapPages(data);
    for (const child of page.pages) {
      await fillChildren(token, workspaceId, docId, child);
    }
  } catch {
    page.pages = [];
  }
}

export async function getPageContents(
  token: string,
  workspaceId: string,
  docId: string,
  pageIds: string[],
): Promise<PageContent[]> {
  const data = await request<PageContent[] | { pages: PageContent[] }>(
    `/v3/workspaces/${workspaceId}/docs/${docId}/pages/content`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        page_ids: pageIds,
        content_format: 'text/md',
      }),
    },
  );
  if (Array.isArray(data)) return data;
  return data.pages ?? [];
}

export async function createPage(
  token: string,
  workspaceId: string,
  docId: string,
  name: string,
  content: string,
  parentPageId?: string,
): Promise<{ id: string }> {
  const body: Record<string, string> = {
    name,
    content,
    content_format: 'text/md',
  };
  if (parentPageId) {
    body.parent_page_id = parentPageId;
  }
  const data = await request<{ page_id?: string; id?: string }>(
    `/v3/workspaces/${workspaceId}/docs/${docId}/pages`,
    token,
    { method: 'POST', body: JSON.stringify(body) },
  );
  // API returns page_id, not id
  return { id: data.page_id ?? data.id ?? '' };
}

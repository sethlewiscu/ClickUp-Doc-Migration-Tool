import type { PageNode, MigrationLogEntry } from '../types';
import { listDocPages, createPage } from '../api/clickup';

export function flattenTree(pages: PageNode[]): string[] {
  const ids: string[] = [];
  function walk(nodes: PageNode[]) {
    for (const node of nodes) {
      ids.push(node.id);
      if (node.pages?.length) walk(node.pages);
    }
  }
  walk(pages);
  return ids;
}

export function countPages(pages: PageNode[]): number {
  return flattenTree(pages).length;
}

export type ProgressCallback = (entry: MigrationLogEntry, done: number, total: number) => void;

export async function migrate(
  token: string,
  workspaceId: string,
  sourceDocId: string,
  destDocId: string,
  onProgress: ProgressCallback,
  destParentPageId?: string,
): Promise<MigrationLogEntry[]> {
  const tree = await listDocPages(token, workspaceId, sourceDocId);
  const total = countPages(tree);

  const log: MigrationLogEntry[] = [];
  const idMapping = new Map<string, string>();
  let done = 0;

  async function walkAndCreate(nodes: PageNode[], parentNewId?: string) {
    const sorted = [...nodes].sort(
      (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0),
    );

    for (const node of sorted) {
      const content = node.content ?? '';

      try {
        const created = await createPage(
          token,
          workspaceId,
          destDocId,
          node.name,
          content,
          parentNewId,
        );
        idMapping.set(node.id, created.id);
        done++;
        const entry: MigrationLogEntry = { pageName: node.name, status: 'success' };
        log.push(entry);
        onProgress(entry, done, total);
      } catch (err) {
        done++;
        const entry: MigrationLogEntry = {
          pageName: node.name,
          status: 'error',
          error: err instanceof Error ? err.message : String(err),
        };
        log.push(entry);
        onProgress(entry, done, total);
      }

      if (node.pages?.length) {
        const newParentId = idMapping.get(node.id);
        await walkAndCreate(node.pages, newParentId);
      }

      await new Promise((r) => setTimeout(r, 200));
    }
  }

  await walkAndCreate(tree, destParentPageId);
  return log;
}

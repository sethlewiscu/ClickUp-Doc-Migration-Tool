import type { PageNode } from '../types';
import { countPages } from '../lib/migrate';

interface Props {
  sourceDocId: string;
  destDocId: string;
  destPageId?: string;
  tree: PageNode[];
  onConfirm: () => void;
  onBack: () => void;
}

function TreeNode({ node, depth }: { node: PageNode; depth: number }) {
  return (
    <>
      <li style={{ paddingLeft: `${depth * 20}px` }} className="py-1 text-sm">
        <span className="text-gray-400 mr-2">{depth > 0 ? '└' : '●'}</span>
        {node.name || <span className="italic text-gray-400">Untitled</span>}
      </li>
      {node.pages?.map((child) => (
        <TreeNode key={child.id} node={child} depth={depth + 1} />
      ))}
    </>
  );
}

export default function PreviewTree({
  sourceDocId,
  destDocId,
  destPageId,
  tree,
  onConfirm,
  onBack,
}: Props) {
  const total = countPages(tree);

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-gray-50 p-4 text-sm">
        <p>
          <span className="font-medium text-gray-700">Source:</span>{' '}
          <code className="text-xs bg-gray-200 px-1 py-0.5 rounded">{sourceDocId}</code>
        </p>
        <p className="mt-1">
          <span className="font-medium text-gray-700">Destination:</span>{' '}
          <code className="text-xs bg-gray-200 px-1 py-0.5 rounded">{destDocId}</code>
          {destPageId && (
            <span className="ml-1">
              / <code className="text-xs bg-gray-200 px-1 py-0.5 rounded">{destPageId}</code>
              <span className="text-xs text-gray-500 ml-1">(nested under this page)</span>
            </span>
          )}
        </p>
        <p className="mt-2 text-violet-700 font-medium">
          {total} page{total !== 1 ? 's' : ''} will be copied
        </p>
      </div>

      <ul className="max-h-64 overflow-y-auto rounded-lg border border-gray-200 p-3">
        {tree.map((node) => (
          <TreeNode key={node.id} node={node} depth={0} />
        ))}
      </ul>

      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          Back
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
        >
          Start Migration
        </button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import type { PageNode } from '../types';
import { listDocPages } from '../api/clickup';

interface Props {
  token: string;
  workspaceId: string;
  onPreview: (sourceDocId: string, destDocId: string, destPageId: string | undefined, tree: PageNode[]) => void;
}

function parseDocUrl(input: string): { docId: string; pageId?: string } {
  const trimmed = input.trim();
  // Match /dc/DOC_ID or /dc/DOC_ID/PAGE_ID
  const urlMatch = trimmed.match(/\/dc\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/i);
  if (urlMatch) {
    return { docId: urlMatch[1], pageId: urlMatch[2] };
  }
  return { docId: trimmed };
}

export default function DocInputForm({ token, workspaceId, onPreview }: Props) {
  const [sourceInput, setSourceInput] = useState('');
  const [destInput, setDestInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const source = parseDocUrl(sourceInput);
    const dest = parseDocUrl(destInput);

    if (!source.docId || !dest.docId) {
      setError('Please enter both source and destination doc IDs.');
      return;
    }
    if (source.docId === dest.docId) {
      setError('Source and destination must be different docs.');
      return;
    }

    setLoading(true);
    try {
      const tree = await listDocPages(token, workspaceId, source.docId);
      if (!tree.length) {
        setError('Source doc has no pages to migrate.');
        return;
      }
      onPreview(source.docId, dest.docId, dest.pageId, tree);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load source doc pages.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Source Doc (View)
        </label>
        <input
          type="text"
          value={sourceInput}
          onChange={(e) => setSourceInput(e.target.value)}
          placeholder="Doc URL or ID (e.g. ad-4836361)"
          className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Destination Doc (Sidebar)
        </label>
        <input
          type="text"
          value={destInput}
          onChange={(e) => setDestInput(e.target.value)}
          placeholder="Doc URL or ID (page in URL = nest under that page)"
          className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={!sourceInput.trim() || !destInput.trim() || loading}
        className="w-full rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
      >
        {loading ? 'Loading pages...' : 'Preview Migration'}
      </button>
    </form>
  );
}

import { useState } from 'react';
import { validateToken, getWorkspaceId } from '../api/clickup';

interface Props {
  onValidated: (token: string, workspaceId: string) => void;
}

export default function TokenInput({ onValidated }: Props) {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const valid = await validateToken(token.trim());
      if (!valid) {
        setError('Invalid API token. Check that it is correct.');
        return;
      }
      const wid = await getWorkspaceId(token.trim());
      onValidated(token.trim(), wid);
    } catch {
      setError('Could not connect to ClickUp. Check your token.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block text-sm font-medium text-gray-700">
        ClickUp Personal API Token
      </label>
      <input
        type="password"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="pk_..."
        className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
      />
      <p className="text-xs text-gray-500">
        Your token is only held in memory and never stored.
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={!token.trim() || loading}
        className="w-full rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
      >
        {loading ? 'Validating...' : 'Connect'}
      </button>
    </form>
  );
}

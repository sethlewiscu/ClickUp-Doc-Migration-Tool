import { useState } from 'react';
import type { Phase, PageNode, MigrationLogEntry } from './types';
import TokenInput from './components/TokenInput';
import DocInputForm from './components/DocInputForm';
import PreviewTree from './components/PreviewTree';
import ProgressLog from './components/ProgressLog';
import { migrate } from './lib/migrate';

export default function App() {
  const [phase, setPhase] = useState<Phase>('token');
  const [token, setToken] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [sourceDocId, setSourceDocId] = useState('');
  const [destDocId, setDestDocId] = useState('');
  const [destPageId, setDestPageId] = useState<string | undefined>();
  const [tree, setTree] = useState<PageNode[]>([]);
  const [log, setLog] = useState<MigrationLogEntry[]>([]);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [finished, setFinished] = useState(false);

  function handleTokenValidated(tok: string, wid: string) {
    setToken(tok);
    setWorkspaceId(wid);
    setPhase('form');
  }

  function handlePreview(srcId: string, dstId: string, dstPageId: string | undefined, pages: PageNode[]) {
    setSourceDocId(srcId);
    setDestDocId(dstId);
    setDestPageId(dstPageId);
    setTree(pages);
    setPhase('preview');
  }

  async function handleStartMigration() {
    setPhase('migrating');
    setLog([]);
    setDone(0);
    setFinished(false);

    const flatCount = countAll(tree);
    setTotal(flatCount);

    const results = await migrate(
      token,
      workspaceId,
      sourceDocId,
      destDocId,
      (entry, d, t) => {
        setLog((prev) => [...prev, entry]);
        setDone(d);
        setTotal(t);
      },
      destPageId,
    );

    setLog(results);
    setDone(results.length);
    setFinished(true);
    setPhase('done');
  }

  function handleReset() {
    setPhase('form');
    setSourceDocId('');
    setDestDocId('');
    setDestPageId(undefined);
    setTree([]);
    setLog([]);
    setDone(0);
    setTotal(0);
    setFinished(false);
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-start justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">
            ClickUp Doc Migration
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Copy pages from a Doc View into a Sidebar Doc
          </p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-200">
          {phase === 'token' && (
            <TokenInput onValidated={handleTokenValidated} />
          )}
          {phase === 'form' && (
            <DocInputForm
              token={token}
              workspaceId={workspaceId}
              onPreview={handlePreview}
            />
          )}
          {phase === 'preview' && (
            <PreviewTree
              sourceDocId={sourceDocId}
              destDocId={destDocId}
              destPageId={destPageId}
              tree={tree}
              onConfirm={handleStartMigration}
              onBack={() => setPhase('form')}
            />
          )}
          {(phase === 'migrating' || phase === 'done') && (
            <ProgressLog
              log={log}
              done={done}
              total={total}
              finished={finished}
              onReset={handleReset}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function countAll(pages: PageNode[]): number {
  let count = 0;
  for (const p of pages) {
    count++;
    if (p.pages?.length) count += countAll(p.pages);
  }
  return count;
}

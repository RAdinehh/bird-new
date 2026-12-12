import { useState, useMemo, useEffect, useCallback } from 'react';
import { t } from '../../shr/domain/dictionary';
import { Tabs, useTabCountPulse, type Tab } from '../../shr/components/ui/Tabs';
import { listFiles, type DocFile } from './store';
import FilesPage from './FilesPage';

export type DocScopeTab = 'active' | 'archived';

export default function DocModule() {
  const [scopeTab, setScopeTab] = useState<DocScopeTab>('active');
  const [files, setFiles] = useState<DocFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const handleMutated = useCallback(() => {
    setRefreshTick((c) => c + 1);
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    listFiles()
      .then((all) => {
        if (mounted) setFiles(all);
      })
      .catch(() => {
        /* ignore */
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [refreshTick]);

  const archivedCount = useMemo(
    () => files.filter((f) => Boolean(f.archived)).length,
    [files]
  );

  const archivePulsing = useTabCountPulse(archivedCount, 5);

  useEffect(() => {
    if (archivedCount === 0 && scopeTab === 'archived') {
      setScopeTab('active');
    }
  }, [archivedCount, scopeTab]);

  const tabs = useMemo<Tab<DocScopeTab>[]>(() => {
    const base: Tab<DocScopeTab>[] = [
      { id: 'active', label: t('status_active') },
    ];
    if (archivedCount > 0) {
      base.push({
        id: 'archived',
        label: t('action_archive'),
        count: archivedCount,
      });
    }
    return base;
  }, [archivedCount]);

  return (
    <div style={{ minWidth: 0 }}>
      <Tabs
        tabs={tabs}
        activeTab={archivedCount > 0 ? scopeTab : 'active'}
        onTabChange={(id) => setScopeTab(id)}
        newTabBadge={archivePulsing ? 'archived' : null}
      />
      <FilesPage
        scopeTab={archivedCount > 0 ? scopeTab : 'active'}
        files={files}
        loading={loading}
        onFilesMutated={handleMutated}
      />
    </div>
  );
}

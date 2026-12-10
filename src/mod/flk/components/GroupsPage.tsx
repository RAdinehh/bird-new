import { t } from '../../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../../shr/components/uiIconRegistry';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * GroupsPage.tsx — مدیریت گروه‌های گله
 */
import { useFormat, getGlobalFormat } from '../../../shr/units/useFormat';

import { useState, useMemo, useRef } from 'react';
import { Modal, Btn, BtnRow, Field, Input, Select, Textarea, Grid2, ErrorBox } from '../../../shr/components/ui';
import { BentoGrid } from '../../../shr/components/bento/BentoPrimitives';
import { IconX, IconSearch } from '../../../shr/icons';
import { useFlk, type FlockGroup, type FlockGroupType, type FlockGroupRule } from '../store';
import { useBrd } from '../../brd/store';
import { useHal } from '../../hal/store';
import { useGroupKpi } from '../hooks/useGroupKpi';
import { SmartRuleEditor } from './SmartRuleEditor';
import { GroupKpiRow } from './GroupKpiRow';
import GroupReportModal from './GroupReportModal';
import GroupComparisonModal from './GroupComparisonModal';
import { showConfirmAsync } from '../../../cor/store/dialog';
import { toastMsg } from '../../../cor/store/toast';
import { logAction } from '../../../cor/logger/auditLog';
import { toFa } from '../../../shr/utils/fa';
import { TYPE_LABEL, TYPE_DESC, TYPE_OPTIONS, TYPE_ICON_MAP, NAME_PLACEHOLDER } from '../api/groupsConstants';
import HelpBanner from '../../../shr/components/HelpBanner';
import SmartSelect from '../../../shr/components/SmartSelect';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface FormState {
  name: string;
  type: FlockGroupType;
  description: string;
  color: string;
  parentGroupId: string;
  rule: FlockGroupRule;
}

const EMPTY_FORM: FormState = {
  name: '', type: 'custom', description: '', color: '', parentGroupId: '', rule: {},
};

interface Node extends FlockGroup {
  children: Node[];
  memberCount: number;
}

export default function GroupsPage({ open, onClose }: Props) {
  const fmt = useFormat();
  const groups = useFlk(s => s.groups);
  const groupMembers = useFlk(s => s.groupMembers);
  const addGroup = useFlk(s => s.addGroup);
  const updateGroup = useFlk(s => s.updateGroup);
  const deleteGroup = useFlk(s => s.deleteGroup);
  const archiveGroup = useFlk(s => s.archiveGroup);
  const { breeds } = useBrd();
  const { halls } = useHal();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [reportGroupId, setReportGroupId] = useState<string | null>(null);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    try {
      const exportData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        groups,
        groupMembers: useFlk.getState().groupMembers,
      };
      const json = JSON.stringify(exportData, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'flk-groups-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
      toastMsg.success('گروه‌ها export شد (' + groups.length + ' گروه)');
    } catch (e) {
      toastMsg.error('Export ناموفق');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data.groups || !Array.isArray(data.groups)) {
        toastMsg.error('فایل نامعتبر — groups[] نداره');
        return;
      }
      const msg = data.groups.length + ' گروه در فایل موجود است. جایگزین گروه‌های فعلی کنیم؟ (لغو = ادغام)';
      const replace = await showConfirmAsync('ایمپورت گروه‌ها', msg);
      
      const flkStore = useFlk.getState();
      const existingNames = new Set(flkStore.groups.map(g => g.name));
      const imported: typeof data.groups = [];
      const skipped: string[] = [];
      
      for (const g of data.groups) {
        if (!replace && existingNames.has(g.name)) {
          skipped.push(g.name);
          continue;
        }
        imported.push(g);
      }
      
      if (replace) {
        flkStore.groups.forEach(g => flkStore.deleteGroup(g.id));
      }
      
      for (const g of imported) {
        flkStore.addGroup({
          name: g.name,
          type: g.type,
          description: g.description || '',
          color: g.color || '',
          parentGroupId: g.parentGroupId,
          rule: g.rule,
          archived: g.archived || false,
          sortOrder: g.sortOrder || 0,
        });
      }
      
      if (data.groupMembers && Array.isArray(data.groupMembers)) {
        for (const m of data.groupMembers) {
          flkStore.addToGroup(m.groupId, m.flockId, {
            role: m.role,
            weight: m.weight,
            notes: m.notes,
          });
        }
      }
      
      logAction('import', 'flk', 'ایمپورت گروه‌ها: ' + imported.length + ' مورد');
      toastMsg.success(imported.length + ' گروه ایمپورت شد' + (skipped.length > 0 ? ' (' + skipped.length + ' رد شد)' : ''));
      
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (e) {
      console.error(e);
      toastMsg.error('ایمپورت ناموفق — فایل JSON معتبر نیست');
    }
  };

  const tree = useMemo(() => {
    const build = (parentId: string | undefined): Node[] => {
      return groups
        .filter(g => (g.parentGroupId || undefined) === parentId && !g.archived)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
        .map(g => ({
          ...g,
          children: build(g.id),
          memberCount: groupMembers.filter(m => m.groupId === g.id && !m.leftAt).length,
        }));

    };
    return build(undefined);
  }, [groups, groupMembers]);

  const visibleTree = useMemo(() => {
    if (!searchQuery.trim()) return tree;
    const q = searchQuery.trim().toLowerCase();
    const filterTree = (nodes: Node[]): Node[] =>
      nodes
        .map(n => ({ ...n, children: filterTree(n.children) }))
        .filter(n => n.name.toLowerCase().includes(q) || n.children.length > 0);
    return filterTree(tree);
  }, [tree, searchQuery]);

  const handleNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setErr('');
  };

  const handleEdit = (g: FlockGroup) => {
    setEditingId(g.id);
    setForm({
      name: g.name,
      type: g.type,
      description: g.description || '',
      color: g.color || '',
      parentGroupId: g.parentGroupId || '',
      rule: g.rule || {},
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      setErr('نام گروه را وارد کنید');
      return;
    }
    const data = {
      name: form.name.trim(),
      type: form.type,
      description: form.description.trim(),
      color: form.color,
      parentGroupId: form.parentGroupId || undefined,
      rule: form.type === 'smart' ? form.rule : undefined,
      archived: false,
      sortOrder: 0,
    };
    if (editingId) {
      updateGroup(editingId, data);
      toastMsg.saved(form.name);
      logAction('update', 'flk', 'ویرایش گروه: ' + data.name);
    } else {
      addGroup(data);
      toastMsg.added(form.name, 'گروه');
      logAction('add', 'flk', 'افزودن گروه: ' + data.name + ' (' + data.type + ')');
    }
    setShowForm(false);
    setForm(EMPTY_FORM);
    setEditingId(null);
    setErr('');
  };

  const handleArchive = async (g: FlockGroup) => {
    const childCount = groups.filter(c => c.parentGroupId === g.id).length;
    const msg = childCount > 0
      ? 'گروه «' + g.name + '» ' + getGlobalFormat().count(childCount) + ' زیر گروه دارد. آرشیو شود؟'
      : 'گروه «' + g.name + '» آرشیو شود؟';
    const okA = await showConfirmAsync('آرشیو گروه', msg, {});
    if (!okA) return;
    archiveGroup(g.id);
    toastMsg.saved(g.name);
    logAction('update', 'flk', 'آرشیو گروه: ' + g.name);
  };

  const handleDelete = async (g: FlockGroup) => {
    const childCount = groups.filter(c => c.parentGroupId === g.id).length;
    const msg = childCount > 0
      ? 'گروه «' + g.name + '» ' + getGlobalFormat().count(childCount) + ' زیر گروه دارد. با حذف، زیر گروه‌ها یتیم می‌شن. ادامه؟'
      : 'گروه «' + g.name + '» حذف شود؟';
    const ok = await showConfirmAsync('حذف گروه', msg, { danger: true });
    if (!ok) return;
    deleteGroup(g.id);
    toastMsg.deleted(g.name);
    logAction('delete', 'flk', 'حذف گروه: ' + g.name);
  };

  const renderNode = (node: Node, depth: number = 0) => (
    <div key={node.id} style={{ marginRight: depth * 20, marginBottom: 8 }}>
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)',
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 'var(--r-md)',
            background: node.type === 'smart' ? 'var(--info-soft)' :
                        node.type === 'season' ? 'var(--warn-soft)' : 'var(--purple-soft)',
            color: node.type === 'smart' ? 'var(--info)' :
                   node.type === 'season' ? 'var(--warn)' : 'var(--purple)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
            flexShrink: 0,
          }}><OptionIcon icon={TYPE_ICON_MAP[node.type] || "folder"} size={UI_TOKENS.icon.fieldControl} moduleId="flk" /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700 }}>{node.name}</div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <span style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--input-bg)', color: 'var(--muted)', fontSize: 10, fontWeight: 700 }}>{TYPE_LABEL[node.type]}</span>
              <span>·</span>
              <span>{fmt.count(node.memberCount)} گله عضو</span>
              {node.description && (
                <>
                  <span>·</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>{node.description}</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, paddingTop: 8, borderTop: '1px dashed var(--border)' }}>
          <Btn size="sm" onClick={() => handleEdit(node)} style={{ flex: 1 }}>{t('action_edit')}</Btn>
          <Btn size="sm" onClick={() => handleArchive(node)} style={{ flex: 1 }}>{t('action_archive')}</Btn>
          <Btn size="sm" onClick={() => handleDelete(node)} style={{ flex: 1, color: 'var(--danger)' }}>{t('action_delete')}</Btn>
        </div>
        <GroupKpiRow group={node} onOpen={() => setReportGroupId(node.id)} />
      </div>
      {node.children.map(child => renderNode(child, depth + 1))}
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="مدیریت گروه‌های گله"
      headerAction={
        showForm ? (
          <button
            type="button"
            onClick={() => { setShowForm(false); setEditingId(null); }}
            aria-label="بازگشت به لیست گروه‌ها"
            title="بازگشت"
            style={{
              width: 36, height: 36, borderRadius: 'var(--r-md)',
              background: 'transparent',
              border: 'none', cursor: 'pointer',
              color: 'var(--muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => { setShowSearch(v => !v); if (showSearch) setSearchQuery(''); }}
            aria-label="جستجو"
            style={{
              width: 36, height: 36, borderRadius: 'var(--r-md)',
              background: showSearch ? 'var(--accent-soft)' : 'transparent',
              border: 'none', cursor: 'pointer',
              color: showSearch ? 'var(--accent)' : 'var(--muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <IconSearch size={18} />
          </button>
        )
      }
    >
      {!showForm ? (
        <>
          <div style={{ marginBottom: 12 }}>
            {showSearch && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: '0 12px', height: 40, marginBottom: 8 }}>
                <IconSearch size={16} style={{ color: 'var(--dim)', flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="جستجوی گروه..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontFamily: 'inherit', fontSize: 'var(--fs-base)', color: 'var(--text)', height: '100%' }}
                  autoFocus
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--muted)', display: 'flex' }} aria-label="پاک کردن">
                    <IconX size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImport}
            style={{ display: 'none' }}
          />

          {tree.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
              <div style={{ marginBottom: 8 }}><OptionIcon icon="folder" size={UI_TOKENS.icon.galleryCard} moduleId="flk" /></div>
              <div>هنوز گروهی نساخته‌ای</div>
              <div style={{ fontSize: 11, marginTop: 4, opacity: 0.7 }}>
                گروه‌ها برای گزارش‌گیری و فیلتر استفاده می‌شن
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {visibleTree.map(node => renderNode(node))}
            </div>
          )}
        </>
      ) : (
        <>
          <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, marginBottom: 6, color: 'var(--muted)', textAlign: 'center' }}>
            {editingId ? 'ویرایش گروه' : 'گروه جدید'}
          </div>

          <Field label="نام گروه" required>
            <Input
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder={NAME_PLACEHOLDER[form.type]}
            />
          </Field>

          <Grid2>
<Field label="نوع گروه" hint={TYPE_DESC[form.type]}>
            <SmartSelect
              value={form.type}
              modalTitle="انتخاب نوع گروه"
              options={(Object.keys(TYPE_LABEL) as FlockGroupType[]).map(t => ({
                value: t,
                label: TYPE_LABEL[t],
                icon: TYPE_ICON_MAP[t] || 'folder',
              }))}
              onChange={v => setForm({ ...form, type: v as FlockGroupType })}
            />
          </Field>

<Field label="گروه والد" hint="برای ساختار تودرتو">
            <SmartSelect
              value={form.parentGroupId}
              placeholder="— بدون والد —"
              modalTitle="انتخاب گروه والد"
              options={groups
                .filter((g) => g.id !== editingId && !g.archived)
                .map((g) => ({ value: String(g.id), label: String(g.name), icon: 'archive_box' }))}
              onChange={(val: string) => setForm({ ...form, parentGroupId: val })}
            />
          </Field>
          </Grid2>

          {form.type === 'smart' && (
            <SmartRuleEditor
              rule={form.rule}
              onChange={(rule) => setForm({ ...form, rule })}
              breeds={breeds.map(b => ({ id: b.id, name: b.name, birdId: b.birdId }))}
              halls={halls.map(h => ({ id: h.id, name: h.name }))}
            />
          )}


          <Field label={t('label_description')} hint="چی این گروه رو از بقیه جدا می‌کنه؟">
            <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder={t('label_description')} rows={2} />
          </Field>

          {err && <ErrorBox>{err}</ErrorBox>}
          <BtnRow>
            <Btn variant="primary" onClick={handleSave}>{editingId ? t('action_save') : 'ایجاد'}</Btn>
            <Btn onClick={() => { setShowForm(false); setForm(EMPTY_FORM); setEditingId(null); }}>{t('action_cancel')}</Btn>
          </BtnRow>
        </>
      )}
    
      <GroupReportModal
        open={reportGroupId !== null}
        onClose={() => setReportGroupId(null)}
        groupId={reportGroupId}
      />
    
      <GroupComparisonModal
        open={comparisonOpen}
        onClose={() => setComparisonOpen(false)}
      />
          {!showForm && (
        <div style={{ position: 'sticky', bottom: 0, padding: '12px 4px', borderTop: '1px solid var(--border)', background: 'var(--card-solid)', display: 'flex', gap: 6, alignItems: 'stretch', marginTop: 12 }}>
        <Btn variant="primary" onClick={handleNew} style={{ flex: 1, height: 40 }}>+ گروه جدید</Btn>
        <div style={{ flex: 1, display: 'flex', gap: 4 }}>
          <button type="button" onClick={() => fileInputRef.current?.click()} title="Import JSON" aria-label="Import" style={{ flex: 1, height: 40, borderRadius: 'var(--r-md)', border: '1px solid var(--border)', background: 'var(--btn-bg)', color: 'var(--muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}><OptionIcon icon="folder_open" size={UI_TOKENS.icon.fieldControl} moduleId="flk" /></button>
          <button type="button" onClick={handleExport} disabled={groups.length === 0} title="Export JSON" aria-label="Export" style={{ flex: 1, height: 40, borderRadius: 'var(--r-md)', border: '1px solid var(--border)', background: 'var(--btn-bg)', color: 'var(--muted)', cursor: groups.length === 0 ? 'not-allowed' : 'pointer', opacity: groups.length === 0 ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}><OptionIcon icon={resolveCategoryIconKey('export', 'report')} prefer="svg" size={UI_TOKENS.icon.fieldControl} moduleId="flk" /></button>
          <button type="button" onClick={() => setComparisonOpen(true)} disabled={groups.length < 2} title={t('action_compare')} aria-label={t('action_compare')} style={{ flex: 1, height: 40, borderRadius: 'var(--r-md)', border: '1px solid var(--border)', background: 'var(--btn-bg)', color: 'var(--muted)', cursor: groups.length < 2 ? 'not-allowed' : 'pointer', opacity: groups.length < 2 ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}><OptionIcon icon={resolveCategoryIconKey('compare', 'groups')} prefer="svg" size={UI_TOKENS.icon.fieldControl} moduleId="flk" /></button>
        </div>
      </div>
      )}
    </Modal>
  );
}

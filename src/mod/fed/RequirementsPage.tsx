import { RowGrid } from '../../shr/components/ui/Row';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import SmartSelect from '../../shr/components/SmartSelect';
import { useFormat } from '../../shr/units/useFormat';
import { useState, useMemo , useEffect } from 'react';
import { useFab } from '../../shr/hooks/useFab';
import { useValidation } from '../../shr/validation/useValidation';
import { RequirementSchema } from '../../shr/validation/rules/fed';
import { useFed, STAGE_LABEL, STAGE_LABEL_LONG, type Requirement } from './store';
import { Btn, BtnRow, Empty, Field, Grid2, Input, Modal, NumField, PageContainer, Select, Tag, ErrorBox , Textarea } from '../../shr/components/ui';
import ExpandableCard from '../../shr/components/ExpandableCard';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import { useFilterSort, FilterBar, getFedRequirementsConfig } from '../../shr/filter';
import { toFa, toEn } from '../../shr/utils/fa';
import { Row, SectionTitle } from './helpers';
import UndoBar from '../../cor/ui/UndoBar';
import { toastMsg } from '../../cor/store/toast';
import { showConfirmAsync } from '../../cor/store/dialog';
import { logAction } from '../../cor/logger/auditLog';
import HelpBanner from '../../shr/components/HelpBanner';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import FedKpiBar from './components/FedKpiBar';

interface F {
  id?: string;
  name: string;
  birdType: string;
  stage: string;
  protein: string; energy: string;
  calcium: string; phosphorus: string;
  methionine: string; lysine: string;
  notes: string;
}

const empty = (): F => ({
  name: '', birdType: t('chicken'), stage: 'layer',
  protein: '', energy: '',
  calcium: '', phosphorus: '',
  methionine: '', lysine: '',
  notes: ''
});

const PRESETS: Record<string, Partial<F>> = {
  // === مرغ تخم‌گذار ===
  'مرغ-starter':   { protein: '22',   energy: '2950', calcium: '1',   phosphorus: '0.45', methionine: '0.5',  lysine: '1.35' },
  'مرغ-grower':    { protein: '19',   energy: '2850', calcium: '0.9', phosphorus: '0.4',  methionine: '0.4',  lysine: '1.1' },
  'مرغ-developer': { protein: '17',   energy: '2750', calcium: '1',   phosphorus: '0.4',  methionine: '0.35', lysine: '0.9' },
  'مرغ-prelayer':  { protein: '16.5', energy: '2750', calcium: '2.5', phosphorus: '0.45', methionine: '0.38', lysine: '0.85' },
  'مرغ-layer':     { protein: '16.5', energy: '2800', calcium: '3.8', phosphorus: '0.45', methionine: '0.38', lysine: '0.85' },
  'مرغ-breeder':   { protein: '16.5', energy: '2800', calcium: '3.2', phosphorus: '0.45', methionine: '0.4',  lysine: '0.85' },
  // === مرغ گوشتی ===
  'گوشتی-starter':   { protein: '22', energy: '3000', calcium: '1',   phosphorus: '0.45', methionine: '0.5',  lysine: '1.2' },
  'گوشتی-grower':    { protein: '20', energy: '3100', calcium: '0.9', phosphorus: '0.4',  methionine: '0.45', lysine: '1.1' },
  'گوشتی-finisher':  { protein: '18', energy: '3200', calcium: '0.8', phosphorus: '0.35', methionine: '0.4',  lysine: '1.0' },
  // === فینیشر مرغ تخم‌گذار (کمتر رایجه) ===
  'مرغ-finisher':  { protein: '18',   energy: '3100', calcium: '1',   phosphorus: '0.45', methionine: '0.5',  lysine: '1.2' },
};

export default function RequirementsPage({ active = true }: { active?: boolean }) {
  const fmt = useFormat();
  const { requirements, addRequirement, updateRequirement, deleteRequirement } = useFed();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<F>(empty());
  const [err, setErr] = useState('');
  const [undoData, setUndoData] = useState<{ item: any | any[] } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // فیلتر/مرتب
  const config = useMemo(() => {
    // استخراج birdType های یکتا
    const uniqueBirdTypes = Array.from(new Set(requirements.map(r => r.birdType).filter(Boolean)));
    return getFedRequirementsConfig({
      birdTypes: uniqueBirdTypes.map(bt => ({ value: bt, label: bt })),
    });
  }, [requirements]);
  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total: totalFiltered, count } = useFilterSort<Requirement>({
    items: requirements,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  // ─── Multi-Select ───
  const ms = useMultiSelect({
    items: list,
    getId: (x: any) => x.id,
    onDelete: async (ids: string[]) => {
      const ok = await showConfirmAsync(t('action_bulk_delete'), fmt.count(ids.length) + ' نیاز حذف شوند؟', { danger: true });
      if (!ok) return;
      const backups: any[] = [];
      for (const id of ids) {
        const it = requirements.find(x => x.id === id);
        if (!it) continue;
        backups.push(it);
        try { deleteRequirement(id); } catch {}
      }
      if (backups.length > 0) {
        setUndoData({ item: backups });
        setTimeout(() => setUndoData((cur: any) => cur && Array.isArray(cur.item) && cur.item.length === backups.length ? null : cur), 8000);
      }
      toastMsg.deletedBulk(backups.length, 'نیاز')
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);

  const openNew = () => {
    const lastR = requirements.filter(x => x.birdType).slice().reverse()[0];
    setForm({ ...empty(), ...(lastR?.birdType ? { birdType: lastR.birdType } : {}) }); setErr(''); setOpen(true);
  };
  useFab(active && requirements.length > 0 ? { label: 'افزودن نیاز', onClick: openNew } : null);

  const openEdit = (r: Requirement) => {
    setForm({
      id: r.id, name: r.name, birdType: r.birdType, stage: r.stage,
      protein: r.protein ? fmt.num(r.protein) : '',
      energy: r.energy ? fmt.num(r.energy) : '',
      calcium: r.calcium ? fmt.num(r.calcium) : '',
      phosphorus: r.phosphorus ? fmt.num(r.phosphorus) : '',
      methionine: r.methionine ? fmt.num(r.methionine) : '',
      lysine: r.lysine ? fmt.num(r.lysine) : '',
      notes: r.notes || ''
    });
    setErr(''); setOpen(true);
  };

  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫','.')) || 0 : 0;

  // ═══ اعتبارسنجی زنده ═══
  const { errors: vErrors } = useValidation(
    RequirementSchema,
    {
      name: form.name || '',
      birdType: form.birdType || '',
      stage: form.stage || '',
      protein: num(form.protein),
      energy: num(form.energy),
      calcium: num(form.calcium),
      phosphorus: num(form.phosphorus),
      methionine: num(form.methionine),
      lysine: num(form.lysine),
      notes: form.notes || '',
    },
  );

  const save = async () => {

    // جلوگیری قاطع از نام تکراری نیاز
    if (!form.id) {
      const _trimmed = form.name.trim();
      const _dup = requirements.find((x) => x.name.trim() === _trimmed);
      if (_dup) {
        toastMsg.error(`نیازای با نام «${_dup.name}» قبلاً ثبت شده. لطفاً نام دیگری انتخاب کنید یا همان را ویرایش کنید.`);
        return;
      }
    }

    if (form.name.trim() === '') { setErr('نام نیاز را وارد کنید'); return; }

    const data = {
      name: form.name.trim(),
      birdType: form.birdType.trim(),
      stage: form.stage,
      protein: num(form.protein),
      energy: num(form.energy),
      calcium: num(form.calcium),
      phosphorus: num(form.phosphorus),
      methionine: num(form.methionine),
      lysine: num(form.lysine),
      notes: form.notes.trim()
    };

    if (form.id === undefined) {
      addRequirement(data);
    } else {
      updateRequirement(form.id, data);
    }
    setOpen(false);
  };

  const applyPreset = () => {
    const key = form.birdType.trim() + '-' + form.stage;
    const preset = PRESETS[key];
    if (preset) {
      setForm(f => ({ ...f, ...preset }));
    }
  };
  const presetAvailable = PRESETS[form.birdType.trim() + '-' + form.stage] !== undefined;

  const undoDelete = () => {
    if (!undoData) return;
    const raw = (undoData as any).item;
    const arr: any[] = Array.isArray(raw) ? raw : [raw];
    try {
      for (const it of arr) {
        try { addRequirement(it); } catch {}
      }
      toastMsg.restoredBulk(arr.length, t('label_item_count'))
    } catch { toastMsg.error('بازگردانی ناموفق') }
    setUndoData(null);
  };

  return (
    <PageContainer>
      <HelpBanner
        id="fed-requirements-guide"
        icon="daily_log"
        title="راهنمای نیازهای غذایی"
        description="استانداردهای پروتئین، انرژی و مواد مغذی هر دوره و نوع پرنده را اینجا تعریف کنید تا در فرمول‌نویسی جیره ملاک محاسبه باشند."
        tone="info"
      />
      <FedKpiBar activeTab="requirements" />
      {undoData && (
        <UndoBar
          label="حذف شد"
          onUndo={undoDelete}
          onDismiss={() => setUndoData(null)}
        />
      )}
      <FilterBar
        filterDefs={config.filterDefs}
        sortDefs={config.sortDefs}
        filterState={filters}
        sortState={sort}
        setFilter={setFilter}
        clearFilter={clearFilter}
        setSort={setSort}
        toggleSort={toggleSort}
        resetAll={resetAll}
        hasActiveFilters={hasActiveFilters}
        total={totalFiltered}
        count={count}
      />
      {!ms.selectionMode && list.length > 1 && (
        <div style={{ fontSize: '10px', color: 'var(--dim)', textAlign: 'center', paddingBottom: 2 }}>
          برای انتخاب چندتایی، روی یک کارت نگه دارید
        </div>
      )}

      {ms.selectionMode && list.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button type="button"
            onClick={ms.selectedIds.size === list.length ? ms.clearSelection : ms.selectAll}
            style={{ padding: '4px 10px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', color: 'var(--muted)', fontFamily: 'inherit', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
            {ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <Empty
          icon={<OptionIcon icon="stats" size={UI_TOKENS.icon.heroEmpty} moduleId="fed" />}
          title="نیازی ثبت نشده"
          desc="نیازهای غذایی هر مرحله از پرورش را تعریف کنید."
          action={<Btn variant="primary" onClick={openNew}>+ افزودن نیاز</Btn>}
        />
      ) : (
        <>
          {list.map((r, i) => {
            const isOpen = !ms.selectionMode && expandedId === r.id;
            const stageLabel = STAGE_LABEL[r.stage] || r.stage;
            return (
              <ExpandableCard
                key={r.id}
                id={r.id}
                ms={ms}
                accent="info"
                index={fmt.count(i + 1)}
                iconEmoji="feed"
                title={r.name}
                subtitle={`${r.birdType} • ${stageLabel}`}
                isOpen={isOpen}
                onToggle={() => setExpandedId(isOpen ? null : r.id)}
                badge={<Tag tone="blue">{fmt.num(r.protein)}٪ پروتئین</Tag>}
                stats={
                  <>
                    <span>پروتئین: <b style={{ color: 'var(--text)' }}>{fmt.num(r.protein)}٪</b></span>
                    <span>انرژی: <b style={{ color: 'var(--text)' }}>{fmt.num(r.energy)}</b></span>
                    <span>کلسیم: <b style={{ color: 'var(--text)' }}>{fmt.num(r.calcium)}٪</b></span>
                  </>
                }
              >
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>مشخصات</SectionTitle>
 <Row l="نوع پرنده"v={r.birdType} />
 <Row l={t('growth_stage')}v={stageLabel} />

 <SectionTitle>نیازهای مغذی</SectionTitle>
 <RowGrid>
 <Row l="پروتئین خام"v={`${fmt.num(r.protein)} ٪`} />
 <Row l={t('nutrient_energy')}v={`${fmt.num(r.energy)} kcal/kg`} />
 </RowGrid>
 <RowGrid>
 <Row l={t('calcium')}v={`${fmt.num(r.calcium)} ٪`} />
 <Row l={t('nutrient_phosphorus')}v={`${fmt.num(r.phosphorus)} ٪`} />
 </RowGrid>
 <RowGrid>
 <Row l={t('nutrient_methionine')}v={`${fmt.num(r.methionine)} ٪`} />
 <Row l={t('nutrient_lysine')}v={`${fmt.num(r.lysine)} ٪`} />
 </RowGrid>

 {r.notes ? (
 <>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>{t('label_notes')}</SectionTitle>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7,
 padding: 'var(--pad-normal)', background: 'var(--input-bg)',
 borderRadius: 'var(--r-sm)'}}>{r.notes}</div>
 </>
 ) : null}

 <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
 <Btn size="sm"onClick={() =>openEdit(r)} style={{ flex: 1 }}>{t('action_edit')}</Btn>
 <Btn size="sm"onClick={async () =>{
 const ok = await showConfirmAsync(t('action_confirm_delete'), 'این نیاز حذف شود؟', { danger: true });
 if (!ok) return;
 deleteRequirement(r.id);
 logAction('delete', 'fed', 'حذف از جیره‌نویسی');
 toastMsg.deleted((r as any).name || (r as any).label || 'نیاز')
 }} style={{ flex: 1 }}>{t('action_delete')}</Btn>
 </div>
 </ExpandableCard>
            );
          })}
        </>
      )}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? 'ویرایش نیاز' : 'افزودن نیاز غذایی'}
        footer={<BtnRow><Btn variant="primary" onClick={save} disabled={Object.keys(vErrors).length > 0}>{t('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn></BtnRow>}
      >
        <Field label="نام نیاز" required>
          <Input placeholder={t('label_name')} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        </Field>

        <Grid2>
          <Field label={t('bird')}>
            <Input placeholder={t('bird')} value={form.birdType} onChange={e => setForm({ ...form, birdType: e.target.value })} />
          </Field>
          <Field label={t('growth_stage')}>
            <SmartSelect
              value={form.stage}
              onChange={v => v && setForm({ ...form, stage: String(v) })}
              options={(Object.keys(STAGE_LABEL)).map(st => ({
                value: st,
                label: STAGE_LABEL_LONG[st],
                icon: ({ starter: 'fed_stage_starter', grower: 'fed_stage_grower', developer: 'fed_stage_developer', prelayer: 'fed_stage_prelayer', layer: 'fed_stage_layer', finisher: 'fed_stage_finisher', breeder: 'fed_stage_breeder' } as Record<string, string>)[st] || 'fed_stage_starter',
              }))}
              modalTitle="انتخاب مرحله"
            />
          </Field>
        </Grid2>

        {presetAvailable ? (
          <Btn size="sm" full onClick={applyPreset}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> پر کردن خودکار با مقادیر پیش‌فرض</span>
          </Btn>
        ) : null}

        <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="feed" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> نیازهای مغذی</span></SectionTitle>
        <Grid2>
          <Field label="پروتئین خام"><NumField value={form.protein} onChange={e => setForm({ ...form, protein: e.target.value })} unit="٪" min={0} /></Field>
          <Field label={t('nutrient_energy')}><NumField value={form.energy} onChange={e => setForm({ ...form, energy: e.target.value })} unit="kcal" min={0} /></Field>
        </Grid2>
        <Grid2>
          <Field label={t('calcium')}><NumField value={form.calcium} onChange={e => setForm({ ...form, calcium: e.target.value })} unit="٪" min={0} /></Field>
          <Field label={t('nutrient_phosphorus')}><NumField value={form.phosphorus} onChange={e => setForm({ ...form, phosphorus: e.target.value })} unit="٪" min={0} /></Field>
        </Grid2>
        <Grid2>
          <Field label={t('nutrient_methionine')}><NumField value={form.methionine} onChange={e => setForm({ ...form, methionine: e.target.value })} unit="٪" min={0} /></Field>
          <Field label={t('nutrient_lysine')}><NumField value={form.lysine} onChange={e => setForm({ ...form, lysine: e.target.value })} unit="٪" min={0} /></Field>
        </Grid2>

        <Field label={t('label_notes')}>
            <Textarea placeholder={t('label_description')} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </Field>

        <ErrorBox>{err}</ErrorBox>
      </Modal>
    </PageContainer>
  );
}

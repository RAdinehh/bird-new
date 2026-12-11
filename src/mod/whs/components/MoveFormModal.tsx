import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
/**
 * MoveFormModal — فرم افزودن/ویرایش حرکت انبار
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Btn, BtnRow, Field, Grid2, Modal, MoneyField, NumField, Select, Textarea, ErrorBox } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import { getWhsItemIcon } from '../helpers';
import { toFa } from '../../../shr/utils/fa';
import { FieldHint } from '../../../shr/intelligence';
import { useWhs,  MOVEMENT_REASON, UNIT_LABEL, getStockAt, CATEGORY_ICON, CATEGORY_LABEL, type MovementType, type MovementReason, type Item  } from '../store';
import { getEffectiveExpiry } from '../analytics';
import { AlertBox } from '../../../shr/components/ui/AlertBox';
import type { Person } from '../../ctc/store';
import type { F } from '../MovesPage';
import type React from 'react';
import { useState, useEffect } from 'react';

const REASONS_BY_TYPE: Record<MovementType, MovementReason[]> = {
  in: ['purchase', 'gift', 'return', 'adjustment'],
  out: ['consumption', 'sale', 'loss', 'gift', 'adjustment'],
  adjust: ['adjustment'],
};

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: F;
  setForm: React.Dispatch<React.SetStateAction<F>>;
  err: string;
  vErrors: Record<string, string>;
  showError?: (field: string) => string | undefined;
  markTouched?: (field: string) => void;
  items: Item[];
  filteredContacts: Person[];
  onSave: () => void;
}

export default function MoveFormModal(props: Props) {
  const fmt = useFormat();
  const { open, setOpen, form, setForm, err, vErrors, showError, markTouched, items, filteredContacts, onSave } = props;

  const movements = useWhs((s) => s.movements);
  const selectedItem = items.find((i) => i.id === form.itemId);
  const subUnits = (selectedItem?.subUnits || []).filter((s) => s.name && s.factor > 0);
  const [subUnitIdx, setSubUnitIdx] = useState<number>(-1);
  const [subQty, setSubQty] = useState<string>('');
  useEffect(() => { setSubUnitIdx(-1); setSubQty(''); }, [form.itemId, open]);
  const activeSub = subUnitIdx >= 0 ? subUnits[subUnitIdx] : null;
  const fefoInfo = form.type === 'out' && selectedItem ? getEffectiveExpiry(selectedItem, movements) : null;
  const currentStock = selectedItem ? getStockAt(selectedItem, (form as { locationId?: string }).locationId || 'stock') : 0;
  const isAdjustment = form.type === 'adjust';
  const isPurchase = form.reason === 'purchase';
  const isSale = form.reason === 'sale';
  const partyRequired = form.reason === 'purchase' || form.reason === 'sale';
  const partyLabel = form.reason === 'purchase' ? 'تأمین‌کننده' : form.reason === 'sale' ? 'مشتری' : 'طرف';

  return (
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="ثبت گردش انبار"
        footer={<BtnRow><Btn variant="primary" onClick={onSave}>{t('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn></BtnRow>}
      >
        <FormSection icon="whs" title="گردش" divided={false}>
          <Grid2>
          <Field label="نوع گردش" required error={showError?.('type')} onTouch={() => markTouched?.('type')}>
            <SmartSelect
              value={form.type}
              modalTitle="نوع عملیات"
              options={[
                { value: 'in', label: 'ورود به انبار', icon: 'stock_in' },
                { value: 'out', label: 'خروج از انبار', icon: 'stock_out' },
              ]}
              onChange={v => {
                const newType = v as MovementType;
                const validReasons = REASONS_BY_TYPE[newType];
                const newReason = validReasons.includes(form.reason) ? form.reason : validReasons[0];
                setForm({ ...form, type: newType, reason: newReason });
              }}
            />
          </Field>
          <Field label="دلیل" required error={showError?.('reason')} onTouch={() => markTouched?.('reason')}>
            <SmartSelect
              value={form.reason}
              modalTitle="دلیل"
              options={REASONS_BY_TYPE[form.type].map((r) => {
                const reasonIcons: Record<string, string> = {
                  purchase: 'purchase', consumption: 'consumable', sale: 'cash',
                  gift: 'gift', loss: 'alert_important', adjustment: 'action_edit', return: 'undo_reset'
                };
                const cleanLabel = String(MOVEMENT_REASON[r]).replace(/^[^؀-ۿa-zA-Z0-9]+s*/, '');
                return { value: r, label: cleanLabel, icon: reasonIcons[r] || (form.type === 'out' ? 'stock_out' : 'stock_in') };
              })}
              onChange={v => setForm({ ...form, reason: v as MovementReason })}
            />
          </Field>
        </Grid2>

        <Field label="کالا" required hint={selectedItem ? `موجودی فعلی — ${fmt.num(currentStock)} ${UNIT_LABEL[selectedItem.unit]}` : undefined} error={showError?.('itemId')} onTouch={() => markTouched?.('itemId')}>
          <SmartSelect
            value={form.itemId}
            onChange={v => setForm({ ...form, itemId: v })}
            options={items.map(it => ({
              value: it.id,
              label: it.name,
              subtitle: `${fmt.num(it.currentStock)} ${UNIT_LABEL[it.unit]}`,
              group: it.category,
            icon: it.icon || getWhsItemIcon(it.name, it.category, (CATEGORY_ICON as any)[it.category]),
            }))}
            groupLabels={Object.fromEntries(
              Object.entries(CATEGORY_LABEL).map(([k, v]) => [k, v])
            ) as Record<string, string>}
            groupIcons={Object.fromEntries(
              Object.entries(CATEGORY_ICON).map(([k, v]) => [k, v])
            ) as Record<string, string>}
            placeholder={t('label_select_placeholder')}
            modalTitle="انتخاب کالای انبار"
          />
        </Field>

        </FormSection>
        <FormSection icon="stats" title="جزئیات" divided={false}>
        <Grid2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
            <Field
            label={t('unit_count')}
            required
            hint={activeSub && Number(form.quantity) > 0 && selectedItem ? `معادل ${fmt.num(Number(form.quantity))} ${UNIT_LABEL[selectedItem.unit]}` : undefined}
            error={showError?.('quantity')}
            onTouch={() => markTouched?.('quantity')}
          >
            <NumField placeholder="۰"
              value={activeSub ? subQty : form.quantity}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const raw = e.target.value;
                if (activeSub) {
                  setSubQty(raw);
                  const n = Number(raw);
                  setForm({ ...form, quantity: raw === '' || isNaN(n) ? '' : String(Number((n * activeSub.factor).toFixed(4))) });
                } else {
                  setForm({ ...form, quantity: raw });
                }
              }}
              unit={activeSub ? activeSub.name : (selectedItem ? UNIT_LABEL[selectedItem.unit] : '')}
              max={form.type === 'out' ? (activeSub ? Number((currentStock / activeSub.factor).toFixed(4)) : currentStock) : undefined}
              min={0} />
            {subUnits.length > 0 && selectedItem ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => { setSubUnitIdx(-1); setSubQty(''); }}
                  style={{
                    padding: '2px 8px', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                    border: subUnitIdx === -1 ? '1px solid var(--accent)' : '1px solid var(--border)',
                    background: subUnitIdx === -1 ? 'var(--accent-soft)' : 'var(--card)',
                    color: subUnitIdx === -1 ? 'var(--accent)' : 'var(--muted)',
                  }}
                >
                  {UNIT_LABEL[selectedItem.unit]}
                </button>
                {subUnits.map((su, idx) => (
                  <button
                    key={`${su.name}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSubUnitIdx(idx);
                      const baseNum = Number(form.quantity);
                      setSubQty(baseNum > 0 ? String(Number((baseNum / su.factor).toFixed(4))) : '');
                    }}
                    style={{
                      padding: '2px 8px', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                      border: subUnitIdx === idx ? '1px solid var(--accent)' : '1px solid var(--border)',
                      background: subUnitIdx === idx ? 'var(--accent-soft)' : 'var(--card)',
                      color: subUnitIdx === idx ? 'var(--accent)' : 'var(--muted)',
                    }}
                  >
                    {su.name} ({fmt.num(su.factor)})
                  </button>
                ))}
              </div>
            ) : null}
          </Field>
            {!showError?.('quantity') && <FieldHint fieldPath={selectedItem ? `whs.qty_${selectedItem.unit}` : ''} value={form.quantity} context={{ itemId: form.itemId }} />}
          </div>
          <Field label={t('label_unit_price')}>
            <MoneyField placeholder="۰" value={form.unitPrice} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, unitPrice: e.target.value })} />
          </Field>
        </Grid2>

        {fefoInfo && fefoInfo.source === 'batch' && fefoInfo.nearestDate ? (
        <AlertBox tone="warn">
          اولویت مصرف (FEFO): نزدیک‌ترین بچ با تاریخ انقضای {fmt.date(fefoInfo.nearestDate)}
        </AlertBox>
      ) : null}
      {!isAdjustment ? (
          <Grid2>
            <Field label={t('label_date')} required error={showError?.('date')} onTouch={() => markTouched?.('date')}>
              <DatePicker value={form.date} onChange={v => setForm({ ...form, date: v })}  autoToday />
            </Field>
            <Field
              label={partyLabel}
              required={partyRequired}
              hint={partyRequired ? undefined : t('label_optional')}
              error={partyRequired ? showError?.('partyId') : undefined}
              onTouch={() => partyRequired && markTouched?.('partyId')}
            >
              {filteredContacts.length === 0 ? (
                <div style={{
                  padding: 'var(--pad-normal)',
                  background: 'var(--warn-soft)',
                  border: '1px dashed var(--warn)',
                  borderRadius: 'var(--r-sm)',
                  fontSize: 'var(--fs-xs)',
                  color: 'var(--warn)',
                  fontWeight: 600,
                }}>
                  {isPurchase ? 'هیچ فروشنده‌ای تعریف نشده' : isSale ? 'هیچ مشتری‌ای تعریف نشده' : 'مخاطبی تعریف نشده'}
                </div>
              ) : (
                <SmartSelect
                  value={form.partyId}
                  onChange={v => setForm({ ...form, partyId: v })}
                  options={filteredContacts.map(c => ({
                    value: c.id,
                    label: c.name,
                    subtitle: c.roles.length > 0
                      ? c.roles.map((r) => r === 'customer' ? 'مشتری' : r === 'supplier' ? t('seller') : t('role_worker')).join('، ')
                      : undefined,
                    icon: 'contact_user',
                }))}
                  placeholder={partyRequired ? `— انتخاب ${partyLabel} —` : '— بدون مخاطب —'}
                  modalTitle={`انتخاب ${partyLabel}`}
                />
              )}
            </Field>
          </Grid2>
        ) : (
          <Field label={t('label_date')} required error={showError?.('date')} onTouch={() => markTouched?.('date')}>
            <DatePicker value={form.date} onChange={v => setForm({ ...form, date: v })}  autoToday />
          </Field>
        )}

        </FormSection>

        <FormSection icon="daily_log" title={t('label_description')} divided={false}>

          <Field label={t('label_notes')} error={showError?.('notes')} onTouch={() => markTouched?.('notes')}>
            <Textarea placeholder={t('label_description')} value={form.notes} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm({ ...form, notes: e.target.value })} />
          </Field>

        </FormSection>

        {err && <ErrorBox>{err}</ErrorBox>}
      </Modal>
  );
}

import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
/**
 * HallEquipModals — سه Modal (جزئیات، افزودن، ویرایش)
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Btn, Field, Input, Modal, NumField } from '../../../shr/components/ui';
import { getCategoryLabel, getEquipLabel, getCategoryColor } from '../_typedLabels';
import type { Equipment } from '../store';
import EditableSelect from '../../../shr/components/EditableSelect';
import { toFa } from '../../../shr/utils/fa';
import { CATEGORY_LABELS, EQUIP_LABELS } from '../store';
import { getEquipUnit } from '../equipUnits';
import { CATEGORY_COLORS } from '../../../shr/icons/equipment';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

export interface HallEquipModalsProps {
  detailCat: string | null;
  setDetailCat: (v: string | null) => void;
  detailCatLabel: string;
  detailInstalled: number;
  detailNeed: number;
  detailUnit: string;
  detailNeedUnit: string;
  detailList: Equipment[];
  detailColor: string;
  /** 🆕 وضعیت: ok | low | very-low | over | none */
  detailTone: string;
  /** 🆕 درصد نصب/نیاز */
  detailPct: number | null;
  openPicker: (c: string) => void;
  openEdit: (e: Equipment) => void;
  removeEquip: (id: string, name: string) => void;
  picker: boolean;
  setPicker: (v: boolean) => void;
  pickerCat: string;
  pickerType: string;
  setPickerType: (v: string) => void;
  pickerName: string;
  err?: string;
  setErr?: (e: string) => void;
  setPickerName: (v: string) => void;
  pickerCount: string;
  setPickerCount: (v: string) => void;
  pickerCap: string;
  setPickerCap: (v: string) => void;
  saveNewEquip: () => void;
  typesForCategory: (c: string) => string[];
  equipment: Equipment[];
  editId: string | null;
  setEditId: (v: string | null) => void;
  currentEdit: Equipment | null | undefined;
  editCount: string;
  setEditCount: (v: string) => void;
  editCap: string;
  setEditCap: (v: string) => void;
  saveEdit: () => void;
}

export default function HallEquipModals(props: HallEquipModalsProps) {
  const fmt = useFormat();
  const {
    detailCat, setDetailCat, detailCatLabel, detailInstalled, detailNeed, detailTone, detailPct,
    detailUnit, detailNeedUnit, detailList, detailColor,
    openPicker, openEdit, removeEquip,
    picker, setPicker, pickerCat, pickerType, setPickerType,
    pickerName, setPickerName, pickerCount, setPickerCount, pickerCap, setPickerCap,
    err, setErr,
    saveNewEquip, typesForCategory, equipment,
    editId, setEditId, currentEdit, editCount, setEditCount, editCap, setEditCap, saveEdit,
  } = props;

  return (
    <>
      <Modal
        open={!!detailCat}
        onClose={() => setDetailCat(null)}
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              width: 30, height: 30, borderRadius: 'var(--r-sm)',
              background: 'var(--input-bg)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <OptionIcon icon={(detailList[0]?.type && EQUIP_LABELS[detailList[0].type]?.icon) || (detailCat && CATEGORY_LABELS[detailCat as keyof typeof CATEGORY_LABELS]?.icon) || 'auxiliary'} size={UI_TOKENS.icon.fieldControl} moduleId="hal" />
            </span>
            <span>{detailCatLabel}</span>
            {detailTone !== 'none' && (
              <span style={{ fontSize: 14 }}>
                <OptionIcon icon={detailTone === 'ok' ? 'equip_healthy' : detailTone === 'low' ? 'equip_service' : detailTone === 'very-low' ? 'equip_broken' : detailTone === 'over' ? 'equip_repairing' : 'equip_retired'} size={UI_TOKENS.icon.inlineHint} moduleId="hal" />
              </span>
            )}
          </span>
        }
        footer={
          detailCat && (
            <ModalFooter
              actions={[
                {
                  label: `+ افزودن ${detailCatLabel}`,
                  role: 'primary',
                  onClick: () => { const c = detailCat; setDetailCat(null); openPicker(c); },
                },
              ]}
            />
          )
        }
      >
        {detailCat && (
          <>
            {/* خلاصه نیاز */}
            <div style={{
              padding: '10px 12px',
              background: 'var(--input-bg)',
              borderRadius: 'var(--r-md)',
              marginBottom: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--muted)' }}>نصب‌شده:</span>
              <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {fmt.num(detailInstalled)} {detailUnit}
              </span>
              {detailNeed > 0 && (
                <>
                  <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--muted)' }}>نیاز:</span>
                  <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {fmt.num(detailNeed)} {detailNeedUnit}
                  </span>
                </>
              )}
            </div>

            {/* لیست تجهیزات */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {detailList.map(e => (
                <div key={e.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  background: 'var(--card-solid)',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--r-lg)',
                }}>
                  <span style={{
                    width: 36, height: 36, borderRadius: 'var(--r-md)',
                    background: 'var(--input-bg)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <OptionIcon icon={EQUIP_LABELS[e.type]?.icon || CATEGORY_LABELS[e.category]?.icon || 'auxiliary'} size={UI_TOKENS.icon.fieldControl} moduleId="hal" />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 1, display: 'flex', gap: 8 }}>
                      {e.count != null && <span>× {fmt.count(e.count)}</span>}
                      {e.capacity != null && <span>{fmt.num(e.capacity)}{detailUnit === 'm³/h' ? ' m³/h' : detailUnit === 'W' ? ' W' : ''}</span>}
                    </div>
                  </div>
                  <button type="button" onClick={() => openEdit(e)} aria-label={t('action_edit')} style={{
                    width: 32, height: 32, borderRadius: 'var(--r-sm)',
                    background: 'var(--input-bg)', border: '1px solid var(--border)',
                    cursor: 'pointer', fontSize: 'var(--fs-base)', padding: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}><OptionIcon icon="action_edit" size={UI_TOKENS.icon.inlineHint} moduleId="hal" /></button>
                  <button type="button" onClick={() => removeEquip(e.id, e.name)} aria-label={t('action_delete')} style={{
                    width: 32, height: 32, borderRadius: 'var(--r-sm)',
                    background: 'var(--input-bg)', border: '1px solid var(--border)',
                    cursor: 'pointer', fontSize: 'var(--fs-base)', padding: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}><OptionIcon icon="action_delete" size={UI_TOKENS.icon.inlineHint} moduleId="hal" /></button>
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>
      <Modal
        open={picker}
        onClose={() => setPicker(false)}
        title={`افزودن ${getCategoryLabel(pickerCat)?.name || pickerCat}`}
        footer={
          <div style={{ display: 'flex', gap: 6 }}>
            <Btn variant="primary" onClick={saveNewEquip} disabled={!pickerName.trim()} style={{ flex: 1 }}>{t('action_save')}</Btn>
            <Btn onClick={() => setPicker(false)} style={{ flex: 1 }}>{t('action_cancel')}</Btn>
          </div>
        }
      >
        <FormSection icon="gear_config" title={t('equipment_item')} divided={false}>
          <Field label="زیرنوع" required>
          <EditableSelect
            value={pickerType}
            onChange={setPickerType}
            options={typesForCategory(pickerCat).map(k => {
              const v = getEquipLabel(k) || { name: k };
              return {
                value: k,
                label: v.name,
                icon: EQUIP_LABELS[k]?.icon || "feeder",
              };
            })}
            customKey={'hal.equip.type.' + pickerCat}
            usageCheck={(name) => equipment.filter((x: Equipment) => x.type === name).length}
          />
        </Field>

        <Field label="نام تجهیز" required error={err}>
          <Input
            placeholder={t('label_name')}
            value={pickerName}
            onChange={e => setPickerName(e.target.value)}
          />
        </Field>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label={t('unit_count')}>
            <NumField placeholder="۰" value={pickerCount} onChange={e => setPickerCount(e.target.value)} unit={t('unit_pcs')} min={0} />
          </Field>
          {(() => {
            const def = getEquipUnit(pickerType);
            if (!def.secondary) return null;
            return (
              <Field
                label={def.secondary.label}
                hint={def.secondary.hint ? `${def.secondary.hint} — واحد: ${def.secondary.unit}` : `واحد: ${def.secondary.unit}${def.secondary.defaultValue ? ` — پیش‌فرض ${def.secondary.defaultValue}` : ''}`}
              >
                <NumField
                  placeholder={def.secondary.defaultValue ? String(def.secondary.defaultValue) : '۰'}
                  value={pickerCap}
                  onChange={e => setPickerCap(e.target.value)}
                  unit={def.secondary.unit}
                  min={0}
                />
              </Field>
            );
          })()}
        </div>
        </FormSection>
      </Modal>
      <Modal
        open={!!editId}
        onClose={() => setEditId(null)}
        title={currentEdit?.name || t('action_edit')}
        footer={
          <div style={{ display: 'flex', gap: 6 }}>
            <Btn variant="primary" onClick={saveEdit} style={{ flex: 1 }}>{t('action_save')}</Btn>
            <Btn onClick={() => setEditId(null)} style={{ flex: 1 }}>{t('action_cancel')}</Btn>
          </div>
        }
      >
        <FormSection icon="gear_config" title={t('hall_capacity')} divided={false}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label={t('unit_count')}>
            <NumField placeholder="۰" value={editCount} onChange={e => setEditCount(e.target.value)} unit={t('unit_pcs')} min={0} />
          </Field>
          {(() => {
            const def = currentEdit ? getEquipUnit(currentEdit.type) : null;
            if (!def?.secondary) return null;
            return (
              <Field
                label={def.secondary.label}
                hint={def.secondary.hint ? `${def.secondary.hint} — واحد: ${def.secondary.unit}` : `واحد: ${def.secondary.unit}`}
              >
                <NumField
                  placeholder="۰"
                  value={editCap}
                  onChange={e => setEditCap(e.target.value)}
                  unit={def.secondary.unit}
                  min={0}
                />
              </Field>
            );
          })()}
        </div>
        </FormSection>
      </Modal>
    </>
  );
}

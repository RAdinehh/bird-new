/**
 * ProductionFormModal — فرم افزودن/ویرایش تولید تخم
 */
import { useEffect, useMemo, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { AlertBox } from '../../../shr/components/ui/AlertBox';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Grid2, Modal, NumField, Textarea } from '../../../shr/components/ui';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useFormat } from '../../../shr/units/useFormat';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import type { EggProduction } from '../store';

export { EMPTY_PRODUCTION_FORM, type ProductionFormData } from './productionFormSchema';
import {
  createProductionFormSchema,
  parseIntSafe,
  type FlockLite,
  type ProductionFormData,
} from './productionFormSchema';

interface Props {
  open: boolean;
  onClose: () => void;
  initialData: ProductionFormData;
  activeFlocks: FlockLite[];
  productions: EggProduction[];
  onSave: (data: ProductionFormData) => string | void;
}

export default function ProductionFormModal({
  open,
  onClose,
  initialData,
  activeFlocks,
  productions,
  onSave,
}: Props) {
  const fmt = useFormat();

  const schema = useMemo(
    () => createProductionFormSchema(activeFlocks, productions, initialData.id, fmt.count),
    [activeFlocks, productions, initialData.id, fmt.count],
  );

  const methods = useAppForm<ProductionFormData>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['flockId', 'date', 'eatingCount', 'fertileCount', 'brokenCount', 'softCount', 'dirtyCount', 'avgWeight'],
  });

  const {
    control,
    handleSubmit,
    setBusinessError,
    clearBusinessError,
    isSaveDisabled,
    formState: { errors, isSubmitted },
  } = methods;

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      methods.reset(initialData);
    }
    wasOpenRef.current = open;
  }, [open, initialData, methods]);

  const watched = useWatch({ control });
  const eatingVal = parseIntSafe(watched.eatingCount);
  const fertileVal = parseIntSafe(watched.fertileCount);
  const brokenVal = parseIntSafe(watched.brokenCount);
  const softVal = parseIntSafe(watched.softCount);
  const dirtyVal = parseIntSafe(watched.dirtyCount);

  const healthy = eatingVal + fertileVal;
  const unusable = brokenVal + softVal + dirtyVal;
  const totalEggs = healthy + unusable;

  const selectedFlock = activeFlocks.find((f) => f.id === watched.flockId);
  const flockCount = selectedFlock ? (selectedFlock.currentCount || selectedFlock.initialCount || 0) : 0;
  const liveRate = flockCount > 0 ? Math.round((healthy / flockCount) * 100) : 0;
  const fertilePercent = healthy > 0 ? Math.round((fertileVal / healthy) * 100) : 0;
  const eatingPercent = healthy > 0 ? Math.round((eatingVal / healthy) * 100) : 0;

  const intelContext = useMemo(
    () => ({ femaleCount: selectedFlock?.femaleCount ?? flockCount }),
    [selectedFlock?.femaleCount, flockCount],
  );

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    const businessErr = onSave(data);
    if (businessErr) {
      setBusinessError(businessErr);
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData.id ? 'ویرایش تخم‌گذاری' : 'ثبت تخم‌گذاری'}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: onSubmit, disabled: isSaveDisabled(Boolean(initialData.id)) },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }
    >
      <FormSection icon="flock" title="زمان" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="flockId"
            label={t('flock')}
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                placeholder={t('label_select_placeholder')}
                modalTitle="انتخاب گله"
                options={activeFlocks.map((f) => ({ value: String(f.id), label: String(f.name), icon: 'flock' }))}
                onChange={(val: string) => {
                  clearBusinessError();
                  field.onChange(val);
                }}
              />
            )}
          />
          <FormField
            control={control}
            name="date"
            label={t('label_date')}
            required
            render={(field) => (
              <DatePicker
                value={field.value}
                onChange={(v) => {
                  clearBusinessError();
                  field.onChange(v);
                }}
                autoToday
              />
            )}
          />
        </Grid2>

        {flockCount > 0 ? (
          <div style={{ padding: 'var(--pad-normal)', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 600, textAlign: 'center' }}>
            تعداد گله: {fmt.count(flockCount)} {t('bird')}
          </div>
        ) : null}
      </FormSection>

      <FormSection icon="egg" title="تخم‌گذاری" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="eatingCount"
            label={t('table_egg')}
            intelPath="egg.eatingCount"
            intelContext={intelContext}
            render={(field) => (
              <NumField
                placeholder="۰"
                value={field.value}
                onChange={(e) => {
                  clearBusinessError();
                  field.onChange(e.target.value);
                }}
                unit={t('unit_pcs')}
                min={0}
                integer
              />
            )}
          />
          <FormField
            control={control}
            name="fertileCount"
            label={t('fertile_egg')}
            intelPath="egg.fertileCount"
            intelContext={intelContext}
            render={(field) => (
              <NumField
                placeholder="۰"
                value={field.value}
                onChange={(e) => {
                  clearBusinessError();
                  field.onChange(e.target.value);
                }}
                unit={t('unit_pcs')}
                min={0}
                integer
              />
            )}
          />
        </Grid2>

        {(eatingVal > 0 || fertileVal > 0) && (
          <AlertBox tone="accent" variant="solid" align="center">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <OptionIcon icon="export_report" size={UI_TOKENS.icon.inlineHint} moduleId="egg" /> ترکیب سالم: <b>{fmt.num(eatingPercent)}٪ خوراکی</b> • <b>{fmt.num(fertilePercent)}٪ نطفه‌دار</b>
            </span>
          </AlertBox>
        )}

        <Grid2>
          <FormField
            control={control}
            name="brokenCount"
            label={t('broken_egg')}
            intelPath="egg.brokenCount"
            intelContext={intelContext}
            render={(field) => (
              <NumField
                placeholder="۰"
                value={field.value}
                onChange={(e) => {
                  clearBusinessError();
                  field.onChange(e.target.value);
                }}
                unit={t('unit_pcs')}
                min={0}
                integer
              />
            )}
          />
          <FormField
            control={control}
            name="softCount"
            label="تخم نرم"
            intelPath="egg.softCount"
            intelContext={intelContext}
            render={(field) => (
              <NumField
                placeholder="۰"
                value={field.value}
                onChange={(e) => {
                  clearBusinessError();
                  field.onChange(e.target.value);
                }}
                unit={t('unit_pcs')}
                min={0}
                integer
              />
            )}
          />
        </Grid2>

        <FormField
          control={control}
          name="dirtyCount"
          label={t('dirty_egg')}
          intelPath="egg.dirtyCount"
          intelContext={intelContext}
          render={(field) => (
            <NumField
              placeholder="۰"
              value={field.value}
              onChange={(e) => {
                clearBusinessError();
                field.onChange(e.target.value);
              }}
              unit={t('unit_pcs')}
              min={0}
              integer
            />
          )}
        />

        {totalEggs > 0 ? (
          <div style={{ padding: 'var(--pad-normal)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
              <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <OptionIcon icon="egg" size={UI_TOKENS.icon.inlineHint} moduleId="egg" /> تخم سالم:
              </span>
              <span style={{ fontWeight: 700, color: 'var(--text)' }}>{fmt.count(healthy)}</span>
            </div>
            {brokenVal > 0 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
                <span style={{ color: 'var(--muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <OptionIcon icon="broken_egg" size={UI_TOKENS.icon.inlineHint} moduleId="egg" />
                    <span>شکسته</span>
                  </span>:
                </span>
                <span style={{ fontWeight: 700, color: 'var(--danger)' }}>{fmt.count(brokenVal)}</span>
              </div>
            ) : null}
            {softVal > 0 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
                <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <OptionIcon icon="egg" size={UI_TOKENS.icon.inlineHint} moduleId="egg" /> نرم:
                </span>
                <span style={{ fontWeight: 700, color: 'var(--warn)' }}>{fmt.count(softVal)}</span>
              </div>
            ) : null}
            {dirtyVal > 0 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
                <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <OptionIcon icon="broken" size={UI_TOKENS.icon.inlineHint} moduleId="egg" /> کثیف:
                </span>
                <span style={{ fontWeight: 700, color: 'var(--warn)' }}>{fmt.count(dirtyVal)}</span>
              </div>
            ) : null}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--accent-border)', paddingTop: 6, marginTop: 2 }}>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--accent)', fontWeight: 700 }}>جمع کل:</span>
              <span style={{ fontSize: 'var(--fs-md)', color: 'var(--accent)', fontWeight: 700 }}>{fmt.count(totalEggs)} {t('unit_pcs')}</span>
            </div>
            {flockCount > 0 && healthy > 0 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
                <span>نرخ تخم‌گذاری:</span>
                <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{fmt.code(liveRate)}٪</span>
              </div>
            ) : null}
          </div>
        ) : null}

        {totalEggs > 0 && (
          <AlertBox tone="accent" variant="solid">
            {eatingVal > 0 && <div>{fmt.count(eatingVal)} تخم مرغ خوراکی → انبار</div>}
            {fertileVal > 0 && <div>{fmt.count(fertileVal)} تخم نطفه‌دار → انبار</div>}
            {unusable > 0 && <div>{fmt.count(unusable)} تخم مصرفی → انبار مصرفی</div>}
          </AlertBox>
        )}
      </FormSection>

      <FormSection icon="scale" title="تکمیلی" divided={false}>
        <FormField
          control={control}
          name="avgWeight"
          label="وزن میانگین تخم"
          hint={t('label_optional')}
          intelPath="egg.avgWeight"
          intelContext={{ species: selectedFlock?.birdKind ?? undefined }}
          render={(field) => (
            <NumField
              placeholder="۰"
              value={field.value}
              onChange={(e) => {
                clearBusinessError();
                field.onChange(e.target.value);
              }}
              unit={t('unit_gram')}
              min={0}
            />
          )}
        />

        <FormField
          control={control}
          name="notes"
          label={t('label_notes')}
          render={(field) => (
            <Textarea
              placeholder={t('label_description')}
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
            />
          )}
        />
      </FormSection>
    </Modal>
  );
}

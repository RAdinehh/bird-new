import { evaluateMetric } from '../../../shr/ui/uiTokens';
import { getDomainSemantic, toCssToneVars } from '../../../shr/ui/uiTokens';
import { t } from '../../../shr/domain/dictionary';
import { useFlk } from '../../flk/store';
import { useHal } from '../../hal/store';
import { useTra } from '../../tra/store';
import { useCtc } from '../../ctc/store';
import { formatInvoiceNumber } from '../../tra/calc';
/**
 * ItemCard — کارت نمایش قلم انبار
 */
import { useFormat } from '../../../shr/units/useFormat';
import { toFa } from '../../../shr/utils/fa';
import { VET_METHOD_LABEL } from '../../../shr/constants/vetMethods';
import { Btn, Tag } from '../../../shr/components/ui';
import { BadgeOverflow, type BadgeItem } from '../../../shr/components/ui/BadgeOverflow';
import { RowGrid } from '../../../shr/components/ui/Row';
import ExpandableCard from '../../../shr/components/ExpandableCard';
import { Row, SectionTitle, getWhsItemIcon } from '../helpers';
import EntityLink from '../../../shr/components/EntityLink';
import { CATEGORY_ICON, CATEGORY_LABEL, getSubCategoryLabel, UNIT_LABEL, STORAGE_LABEL, stockWarning, expiryWarning, daysToExpiry, getAvgPrice } from '../store';
import { getMovementMeta } from '../movementMeta';
import StockHealthPill from './StockHealthPill';
import { showConfirmAsync } from '../../../cor/store/dialog';
import { toastMsg } from '../../../cor/store/toast';
import { logAction } from '../../../cor/logger/auditLog';
import { formatQty } from '../../../shr/utils/fa';
import { CardActions } from '../../../shr/components/ui';
import { ACTION_PRESETS } from '../../../shr/constants/cardActions';
const EQUIP_STATUS: Record<string, string> = {
    active: t('status_active'), repair: 'در تعمیر', scrapped: 'اسقاط',
};
export interface ItemCardProps {
    it: any;
    i: number;
    hall: any;
    sup: any;
    myMovements: any[];
    isOpen: boolean;
    ms: any;
    onToggle: () => void;
    onEdit: () => void;
    onAdjust: () => void;
    onDelete: (id: string) => void;
    onUndo: (item: any) => void;
    onArchive?: () => void;
    onUnarchive?: () => void;
}
export default function ItemCard(props: ItemCardProps) {
    const fmt = useFormat();
  const contacts = useCtc((s) => s.contacts);
    const { it, i, hall, sup, myMovements, isOpen, ms, onToggle, onEdit, onAdjust, onDelete, onUndo, onArchive, onUnarchive } = props;
    const stock = stockWarning(it);
    const exp = expiryWarning(it);
    const days = daysToExpiry(it.expireDate);
    let accent: 'accent' | 'warn' | 'dim' = 'accent';
    if (stock === 'critical' || exp === 'expired')
        accent = 'warn';
    else if (stock === 'low' || exp === 'soon')
        accent = 'warn';
    else if (it.currentStock === 0)
        accent = 'dim';
    const handleDelete = async () => {
        const ok = await showConfirmAsync(t('action_confirm_delete'), 'این مورد حذف شود؟', { danger: true });
        if (!ok)
            return;
        onUndo(it);
        onDelete(it.id);
        logAction('delete', 'whs', 'حذف از انبار');
        toastMsg.deleted(it.name);
    };
    const handleArchive = async () => {
        const movementCount = myMovements?.length || 0;
        const ok = await showConfirmAsync('آرشیو کالا', `این کالا ${fmt.count(movementCount)} گردش انبار دارد و قابل حذف کامل نیست.\n\nبا آرشیو، از لیست پنهان می‌شود ولی تمام تاریخچه حفظ می‌شود.`, { confirmText: 'آرشیو کن', cancelText: 'انصراف', danger: false });
        if (!ok)
            return;
        onArchive?.();
        logAction('update', 'whs', 'آرشیو کالا');
        toastMsg.deleted(it.name);
    };
    return (<ExpandableCard key={it.id} id={it.id} ms={ms} accent={accent} index={fmt.count(i + 1)} iconEmoji={it.icon || getWhsItemIcon(it.name, it.category, (CATEGORY_ICON as any)[it.category])} title={it.name} subtitle={[(CATEGORY_LABEL as any)[it.category], getSubCategoryLabel(it.category, it.subCategory) || null, hall ? hall.name : null].filter(Boolean).join(' • ')} isOpen={isOpen} onToggle={onToggle} badge={(() => {
      const allBadges: BadgeItem[] = [];
      if (exp === 'expired') allBadges.push({ key: 'exp', node: <Tag tone="red">منقضی</Tag> });
      if (it.currentStock < 0) allBadges.push({ key: 'stock', node: <Tag tone="red">منفی</Tag> });
      else if (stock === 'critical') allBadges.push({ key: 'stock', node: <Tag tone="red">تمام شد</Tag> });
      else if (stock === 'low') allBadges.push({ key: 'stock', node: <Tag tone="amber">کم</Tag> });
      else allBadges.push({ key: 'stock', node: <Tag tone="green">موجود</Tag> });
      if (exp === 'soon') allBadges.push({ key: 'soon', node: <Tag tone="amber">نزدیک انقضا</Tag> });
      if (it.storage === 'fridge' || it.storage === 'freezer') {
        allBadges.push({ key: 'storage', node: <Tag tone="blue">{(STORAGE_LABEL as any)[it.storage]}</Tag> });
      }
      if ((it.category === 'medicine' || it.category === 'vaccine') && (it.withdrawalDays ?? 0) > 0) {
        allBadges.push({ key: 'withdrawal', node: <Tag tone="amber">منع مصرف</Tag> });
      }
      if (it.category === 'equipment' && it.equipmentStatus && it.equipmentStatus !== 'active') {
        allBadges.push({
          key: 'equip-status',
          node: <Tag tone={it.equipmentStatus === 'scrapped' ? 'red' : 'amber'}>{EQUIP_STATUS[it.equipmentStatus] || it.equipmentStatus}</Tag>,
        });
      }
      if (it.archived) allBadges.push({ key: 'archived', node: <Tag tone="gray">{t('action_archive')}</Tag> });
      return <BadgeOverflow badges={allBadges} max={2} modalTitle={`برچسب‌های «${it.name}»`} />;
    })()} stats={<>
      <span>موجودی: <b style={{ color: 'var(--text)' }}>{formatQty(it.currentStock, it.unit)}</b></span>
      {it.minStock > 0 ? <span>حد: <b style={{ color: 'var(--text)' }}>{fmt.num(it.minStock)}</b></span> : null}
      {(it.category === 'medicine' || it.category === 'vaccine') && days !== null ? (<span>انقضا: <b style={{ color: toCssToneVars(evaluateMetric({ value: days, polarity: 'higher-is-better', optMin: 30, warnLow: 1, critLow: 0 }).tone).fg }}>{days < 0 ? 'گذشته' : `${fmt.day(days)} روز`}</b></span>) : null}
      {it.currentStock > 0 && getAvgPrice(it) > 0 ? (<span>ارزش: <b style={{ color: 'var(--text)' }}>{fmt.money(it.currentStock * getAvgPrice(it))}</b></span>) : getAvgPrice(it) > 0 ? (<span>فی: <b style={{ color: 'var(--text)' }}>{fmt.money(getAvgPrice(it))}</b></span>) : null}
    </>}>
 <SectionTitle>مشخصات قلم</SectionTitle>
 <RowGrid>
<Row l={t('label_category')} v={(CATEGORY_LABEL as any)[it.category]}/>
 {it.subCategory ? <Row l="زیردسته" v={getSubCategoryLabel(it.category, it.subCategory)}/> : null}
 <Row l={t('label_unit')} v={(UNIT_LABEL as any)[it.unit]}/>
 <Row l="موجودی فعلی" v={formatQty(it.currentStock, it.unit)}/>
 {Array.isArray(it.subUnits) && it.subUnits.some((s: any) => s?.name && s?.factor > 0) ? (
  <Row
    l="واحدهای فرعی"
    v={it.subUnits
      .filter((s: any) => s?.name && s?.factor > 0)
      .map((s: any) => `${s.name} (${fmt.num(s.factor)} ${(UNIT_LABEL as any)[it.unit] || ''})`)
      .join(' • ')}
  />
) : null}
 {it.minStock > 0 ? <Row l="حداقل موجودی" v={`${fmt.num(it.minStock)} ${(UNIT_LABEL as any)[it.unit]}`}/> : null}
 {it.avgPrice && it.avgPrice > 0 ? <Row l="قیمت میانگین" v={fmt.money(getAvgPrice(it))}/> : null}
 {it.lastPrice > 0 ? <Row l="آخرین قیمت خرید" v={fmt.money(it.lastPrice)}/> : null}
 {sup ? <Row l="تأمین‌کننده" v={<EntityLink type="party" id={sup.id} label={sup.name} />} /> : null}
 {hall ? <Row l={t('hall')} v={<EntityLink type="hall" id={hall.id} label={hall.name} />} /> : null}
</RowGrid>

 {it.currentStock > 0 && getAvgPrice(it) > 0 ? (<Row l="ارزش موجودی" v={fmt.money(it.currentStock * getAvgPrice(it))} accent fullWidth />) : null}

 {(it.category === 'medicine' || it.category === 'vaccine') ? (<>
 <SectionTitle>اطلاعات دارویی</SectionTitle>
 <RowGrid>
{it.expireDate ? <Row l="تاریخ انقضا" v={fmt.date(it.expireDate)}/> : null}
{it.withdrawalDays !== null && it.withdrawalDays !== undefined ? <Row l="دوره منع مصرف" v={`${fmt.day(it.withdrawalDays)} روز`}/> : null}
{it.storage ? <Row l="نگهداری" v={(STORAGE_LABEL as any)[it.storage] || it.storage}/> : null}
{(() => {
                const arr: string[] = (it as any).usageTypes || ((it as any).usageType ? [(it as any).usageType] : []);
                if (arr.length === 0)
                    return null;
                return <Row l="نوع مصرف" v={arr.map((t: string) => VET_METHOD_LABEL[t] || t).join('• ')}/>;
            })()}
{it.dosePerBird ? <Row l="دوز هر پرنده" v={`${fmt.num(it.dosePerBird)} ml`}/> : null}
{it.productionDate ? <Row l="تاریخ تولید" v={fmt.date(it.productionDate)}/> : null}
</RowGrid>
{days !== null ? (<div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', padding: 'var(--pad-normal)', background: toCssToneVars(evaluateMetric({ value: days, polarity: 'higher-is-better', optMin: 30, warnLow: 1, critLow: 0 }).tone).soft, color: toCssToneVars(evaluateMetric({ value: days, polarity: 'higher-is-better', optMin: 30, warnLow: 1, critLow: 0 }).tone).fg, borderRadius: 'var(--r-sm)', fontWeight: 700 }}>
 <span>وضعیت انقضا:</span>
 <span>{days < 0 ? `${fmt.day(Math.abs(days))} روز گذشته` : `${fmt.day(days)} روز مانده`}</span>
 </div>) : null}
 </>) : null}

 {it.category === 'equipment' ? (<>
 <SectionTitle>اطلاعات تجهیزات</SectionTitle>
 <RowGrid>
{(() => {
                const linkedEqs = useHal.getState().equipment.filter(eq => eq.warehouseItemId === it.id);
                return linkedEqs.map(eq => (<Row key={eq.id} l="تجهیز متصل" v={<EntityLink type="hall" tab="equip" id={eq.id} label={eq.name} />} />));
            })()}
 {it.purchaseDate ? <Row l={t('flock_purchase_date')} v={fmt.date(it.purchaseDate)}/> : null}
 {it.purchasePrice ? <Row l="قیمت خرید" v={fmt.money(it.purchasePrice)}/> : null}
 
 {it.equipmentStatus ? <Row l={t('label_status')} v={EQUIP_STATUS[it.equipmentStatus] || it.equipmentStatus}/> : null}
 {it.warrantyUntil ? <Row l="گارانتی تا" v={fmt.date(it.warrantyUntil)}/> : null}
</RowGrid>
 </>) : null}

 {myMovements.length > 0 ? (<>
 <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}><StockHealthPill item={it} movements={myMovements}/></div>
      <SectionTitle>آخرین گردش‌ها ({fmt.count(myMovements.length)})</SectionTitle>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
        {myMovements.slice(-3).reverse().map((m) => {
          const inv = m.sourceModule === 'tra' && m.sourceId ? useTra.getState().invoices.find(x => x.id === m.sourceId) : undefined;
          const flkId = (m as any).flockId;
          const flk = flkId ? useFlk.getState().flocks.find(x => x.id === flkId) : undefined;
          const mvParty = !inv && m.partyId ? contacts.find(x => x.id === m.partyId) : undefined;
          return (
            <div key={m.id}>
              <RowGrid>
                <Row l={t('label_type')} v={getMovementMeta(m.type).label} />
                <Row l={t('label_amount')} v={formatQty(m.quantity, it.unit)} />
                <Row l={t('label_date')} v={fmt.date(m.date)} />
                {inv ? <Row l={t('invoice')} v={<EntityLink type="invoice" id={inv.id} label={formatInvoiceNumber(inv.number)} />} /> : null}
                {flk ? <Row l={t('flock')} v={<EntityLink type="flock" id={flk.id} label={flk.name} />} /> : null}
                {mvParty ? <Row l="طرف حساب" v={<EntityLink type="party" id={mvParty.id} label={mvParty.name} />} /> : null}
              </RowGrid>
            </div>
          );
        })}
      </div>
 </>) : null}

 {it.notes ? (<>
 <SectionTitle>{t('label_notes')}</SectionTitle>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7, padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)' }}>{it.notes}</div>
 </>) : null}

 <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
 <CardActions actions={(() => {
            const hasMovements = myMovements && myMovements.length > 0;
            const baseActions = [
                { ...ACTION_PRESETS.CORRECT, onClick: onAdjust },
                { ...ACTION_PRESETS.EDIT, onClick: onEdit },
            ];
            if (it.archived) {
                return [...baseActions, { ...ACTION_PRESETS.RESTORE, onClick: () => onUnarchive?.() }];
            }
            if (hasMovements) {
                return [...baseActions, { ...ACTION_PRESETS.ARCHIVE, onClick: handleArchive }];
            }
            return [...baseActions, { ...ACTION_PRESETS.DELETE, onClick: handleDelete }];
        })()}/>
 </div>
 </ExpandableCard>);
}

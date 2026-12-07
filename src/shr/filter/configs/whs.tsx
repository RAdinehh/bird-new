import { t } from '../../domain/dictionary';
/** filter/configs/whs.tsx */
import { IconFolder, IconActivity, IconTag, IconChart, IconDollar, IconClock, IconUser, IconCalendar } from '../../icons';
import { CATEGORY_LABEL, CATEGORY_ICON, stockWarning, expiryWarning, daysToExpiry, getAvgPrice, MOVEMENT_REASON, type Item, type ItemCategory, type Movement } from '../../../mod/whs/store';
import type { Person } from '../../../mod/ctc/store';
import type { FilterConfig } from './_types';

export function getWhsItemsConfig(ctx: { suppliers: Person[] }): FilterConfig<Item> {
  return {
    filterDefs: [
      {
        key: 'category', label: t('label_category'), kind: 'enum',
        icon: <IconFolder size={18} />,
        options: (Object.keys(CATEGORY_LABEL) as ItemCategory[]).map(c => ({
          value: c,
          label: CATEGORY_LABEL[c],
          icon: CATEGORY_ICON[c],
        })),
        getValue: (it: Item) => it.category,
        multi: true,
      },
      {
        key: 'stockStatus', label: 'وضعیت موجودی', kind: 'enum',
        icon: <IconActivity size={18} />,
        options: [
          { value: 'critical', label: 'تمام شده' },
          { value: 'low', label: 'کم' },
          { value: 'ok', label: 'موجود' },
        ],
        getValue: (it: Item) => stockWarning(it),
      },
      {
        key: 'supplier', label: 'تأمین‌کننده', kind: 'enum',
        icon: <IconUser size={18} />,
        options: ctx.suppliers.map(c => ({ value: c.id, label: c.name })),
        getValue: (it: Item) => it.supplierId || '',
        layout: 'chips',
      },
    ],
    sortDefs: [
      {
        key: 'priority', label: 'اولویت بحرانی', icon: <IconActivity size={18} />,
        hint: 'تمام شده ← کم ← موجود',
        compare: (a: Item, b: Item) => {
          const rank = (it: Item) => (stockWarning(it) === 'critical' ? 0 : stockWarning(it) === 'low' ? 1 : 2);
          return rank(a) - rank(b) || a.name.localeCompare(b.name, 'fa');
        },
      },
      {
        key: 'expiry', label: 'تاریخ انقضا', icon: <IconCalendar size={18} />,
        hint: 'نزدیک‌ترین انقضا ابتدا',
        compare: (a: Item, b: Item) => {
          const da = daysToExpiry(a.expireDate);
          const db = daysToExpiry(b.expireDate);
          if (da === null && db === null) return 0;
          if (da === null) return 1;
          if (db === null) return -1;
          return da - db;
        },
      },
      {
        key: 'name', label: 'نام کالا', icon: <IconTag size={18} />,
        hint: 'از الف به ی',
        compare: (a: Item, b: Item) => a.name.localeCompare(b.name, 'fa'),
      },
      {
        key: 'stock', label: 'موجودی', icon: <IconChart size={18} />,
        hint: 'بر اساس تعداد',
        compare: (a: Item, b: Item) => (a.currentStock || 0) - (b.currentStock || 0),
      },
      {
        key: 'value', label: 'ارزش موجودی', icon: <IconDollar size={18} />,
        hint: 'موجودی × قیمت میانگین',
        compare: (a: Item, b: Item) => {
          const aVal = (a.currentStock || 0) * getAvgPrice(a);
          const bVal = (b.currentStock || 0) * getAvgPrice(b);
          return aVal - bVal;
        },
      },
      {
        key: 'createdAt', label: t('label_newest'), icon: <IconClock size={18} />,
        hint: 'بر اساس تاریخ ایجاد',
        compare: (a: Item, b: Item) => (a.createdAt || '').localeCompare(b.createdAt || ''),
      },
    ],
    persistKey: 'whs-items',
    initialSort: { key: 'createdAt', dir: 'desc' },
  };
}


// ═══════════════════════════════════════════════════
// whs/MovesPage — گردش انبار
// ═══════════════════════════════════════════════════
export function getWhsMovesConfig(ctx: { items: Item[] }): FilterConfig<Movement> {
  const itemCategoryOf = (m: Movement): string => {
    const it = ctx.items.find(x => x.id === m.itemId);
    return it?.category || '';
  };

  return {
    filterDefs: [
      {
        key: 'type', label: t('label_type'), kind: 'enum',
        icon: <IconActivity size={18} />,
        options: [
          { value: 'in', label: 'ورود', icon: 'export_doc' },
          { value: 'out', label: 'خروج', icon: 'inventory' },
          { value: 'adjust', label: MOVEMENT_REASON.adjustment, icon: 'action_edit' },
        ],
        getValue: (m: Movement) => m.type,
      },
      {
        key: 'reason', label: 'دلیل', kind: 'enum',
        icon: <IconTag size={18} />,
        options: (Object.keys(MOVEMENT_REASON) as Array<keyof typeof MOVEMENT_REASON>).map(r => ({
          value: r,
          label: MOVEMENT_REASON[r],
        })),
        getValue: (m: Movement) => m.reason,
        multi: true,
      },
      {
        key: 'category', label: 'دسته کالا', kind: 'enum',
        icon: <IconFolder size={18} />,
        options: (Object.keys(CATEGORY_LABEL) as ItemCategory[]).map(c => ({
          value: c,
          label: CATEGORY_LABEL[c],
          icon: CATEGORY_ICON[c],
        })),
        getValue: itemCategoryOf,
        multi: true,
      },
    ],
    sortDefs: [
      {
        key: 'date', label: t('label_date'), icon: <IconCalendar size={18} />,
        hint: 'بر اساس تاریخ ثبت',
        compare: (a: Movement, b: Movement) => (a.date || '').localeCompare(b.date || ''),
      },
      {
        key: 'quantity', label: t('label_amount'), icon: <IconChart size={18} />,
        hint: 'بر اساس تعداد',
        compare: (a: Movement, b: Movement) => (a.quantity || 0) - (b.quantity || 0),
      },
      {
        key: 'unitPrice', label: t('label_unit_price'), icon: <IconDollar size={18} />,
        hint: 'قیمت هر واحد',
        compare: (a: Movement, b: Movement) => (a.unitPrice || 0) - (b.unitPrice || 0),
      },
    ],
    persistKey: 'whs-moves',
    initialSort: { key: 'date', dir: 'desc' },
  };
}

// ═══════════════════════════════════════════════════
// whs/WarningsPage — هشدارهای انبار
// ═══════════════════════════════════════════════════
export function getWhsWarningsConfig(): FilterConfig<Item> {
  return {
    filterDefs: [
      {
        key: 'category', label: t('label_category'), kind: 'enum',
        icon: <IconFolder size={18} />,
        options: (Object.keys(CATEGORY_LABEL) as ItemCategory[]).map(c => ({
          value: c,
          label: CATEGORY_LABEL[c],
          icon: CATEGORY_ICON[c],
        })),
        getValue: (it: Item) => it.category,
        multi: true,
      },
      {
        key: 'warnKind', label: 'نوع هشدار', kind: 'enum',
        icon: <IconActivity size={18} />,
        options: [
          { value: 'expired', label: 'منقضی', icon: 'expired' },
          { value: 'critical', label: 'تمام‌شده', icon: 'stock_empty' },
          { value: 'soon', label: 'نزدیک انقضا', icon: 'expiring_soon' },
          { value: 'low', label: 'موجودی کم', icon: 'stock_low' },
        ],
        getValue: (it: Item) => {
          const exp = it.expireDate ? expiryWarning(it) : 'ok';
          const stock = stockWarning(it);
          if (exp === 'expired') return 'expired';
          if (stock === 'critical') return 'critical';
          if (exp === 'soon') return 'soon';
          if (stock === 'low') return 'low';
          return '';
        },
        multi: true,
      },
    ],
    sortDefs: [
      {
        key: 'name', label: 'نام کالا', icon: <IconTag size={18} />,
        hint: 'از الف به ی',
        compare: (a: Item, b: Item) => a.name.localeCompare(b.name, 'fa'),
      },
      {
        key: 'stock', label: 'موجودی', icon: <IconChart size={18} />,
        hint: 'بر اساس تعداد',
        compare: (a: Item, b: Item) => (a.currentStock || 0) - (b.currentStock || 0),
      },
      {
        key: 'expireDate', label: 'تاریخ انقضا', icon: <IconCalendar size={18} />,
        hint: 'نزدیک‌ترین انقضا اول',
        compare: (a: Item, b: Item) => (a.expireDate || '').localeCompare(b.expireDate || ''),
      },
    ],
    persistKey: 'whs-warnings',
    initialSort: { key: 'expireDate', dir: 'asc' },
  };
}

import { t } from '../../domain/dictionary';
/** filter/configs/hal.tsx */
import { IconFolder, IconActivity, IconTag, IconChart, IconDollar, IconClock, IconUser, IconCalendar, IconPackage } from '../../icons';
import { type Zone, type Hall, type Equipment, EQUIP_LABELS, STATUS_LABELS, CATEGORY_LABELS } from '../../../mod/hal/store';
import { kindForType } from '../../../mod/hal/api/equipmentCalc';
import type { FilterConfig } from './_types';

export function getHalZonesConfig(ctx: { halls: Hall[] }): FilterConfig<Zone> {
  return {
    filterDefs: [
      {
        key: 'hallId', label: t('hall'), kind: 'enum',
        icon: <IconUser size={18} />,
        options: ctx.halls.map(h => ({ value: h.id, label: h.name })),
        getValue: (z: Zone) => z.hallId || '',
      },
      {
        key: 'hasCapacity', label: t('hall_capacity'), kind: 'enum',
        icon: <IconChart size={18} />,
        options: [
          { value: 'yes', label: 'تعریف شده' },
          { value: 'no', label: 'تعریف نشده' },
        ],
        getValue: (z: Zone) => (z.capacity && z.capacity > 0) ? 'yes' : 'no',
      },
    ],
    sortDefs: [
      {
        key: 'name', label: t('label_name'), icon: <IconTag size={18} />,
        hint: 'از الف به ی',
        compare: (a: Zone, b: Zone) => (a.name || '').localeCompare(b.name || '', 'fa'),
      },
      {
        key: 'capacity', label: t('hall_capacity'), icon: <IconChart size={18} />,
        hint: 'بر اساس تعداد',
        compare: (a: Zone, b: Zone) => (a.capacity || 0) - (b.capacity || 0),
      },
      {
        key: 'createdAt', label: t('label_newest'), icon: <IconClock size={18} />,
        hint: 'بر اساس تاریخ ایجاد',
        compare: (a: Zone, b: Zone) => (a.createdAt || '').localeCompare(b.createdAt || ''),
      },
    ],
    persistKey: 'hal-zones',
    initialSort: { key: 'name', dir: 'asc' },
  };
}

// ═══════════════════════════════════════════════════
// hal/HallsPage — سالن‌ها
// ═══════════════════════════════════════════════════
export function getHalHallsConfig(ctx: {
  birdNames: Array<{ id: string; name: string }>;
  breeds: Array<{ id: string; name: string; birdId: string }>;
  zones: Zone[];
  equipment: Array<{ id: string; hallId?: string }>;
  flocks: Array<{ id: string; hallId?: string; status: string }>;
}): FilterConfig<Hall> {
  return {
    filterDefs: [
      {
        key: 'birdId', label: t('bird'), kind: 'enum',
        icon: <IconUser size={18} />,
        options: ctx.birdNames.map(b => ({ value: b.id, label: b.name })),
        getValue: (h: Hall) => h.birdId || '',
      },
      {
        key: 'breedId', label: t('breed'), kind: 'enum',
        icon: <IconTag size={18} />,
        options: ctx.breeds.map(b => ({ value: b.id, label: b.name })),
        getValue: (h: Hall) => h.breedId || '',
      },
      {
        key: 'hasZone', label: t('hall_section'), kind: 'enum',
        icon: <IconActivity size={18} />,
        options: [
          { value: 'yes', label: t('label_has') },
          { value: 'no', label: t('label_has_not') },
        ],
        getValue: (h: Hall) => ctx.zones.some(z => z.hallId === h.id) ? 'yes' : 'no',
      },
      {
        key: 'hasEquip', label: t('equipment'), kind: 'enum',
        icon: <IconPackage size={18} />,
        options: [
          { value: 'yes', label: t('label_has') },
          { value: 'no', label: t('label_has_not') },
        ],
        getValue: (h: Hall) => ctx.equipment.some(e => e.hallId === h.id) ? 'yes' : 'no',
      },
      {
        key: 'hasFlock', label: 'گله فعال', kind: 'enum',
        icon: <IconActivity size={18} />,
        options: [
          { value: 'yes', label: t('label_has') },
          { value: 'no', label: t('label_has_not') },
        ],
        getValue: (h: Hall) => ctx.flocks.some(f => f.hallId === h.id && f.status === 'active') ? 'yes' : 'no',
      },
    ],
    sortDefs: [
      {
        key: 'name', label: 'نام سالن', icon: <IconTag size={18} />,
        hint: 'از الف به ی',
        compare: (a: Hall, b: Hall) => (a.name || '').localeCompare(b.name || '', 'fa'),
      },
      {
        key: 'area', label: 'مساحت', icon: <IconChart size={18} />,
        hint: 'طول × عرض',
        compare: (a: Hall, b: Hall) => ((a.length || 0) * (a.width || 0)) - ((b.length || 0) * (b.width || 0)),
      },
      {
        key: 'capacity', label: t('hall_capacity'), icon: <IconChart size={18} />,
        hint: 'بر اساس تعداد پرنده',
        compare: (a: Hall, b: Hall) => (a.capacity || 0) - (b.capacity || 0),
      },
      {
        key: 'createdAt', label: t('label_newest'), icon: <IconClock size={18} />,
        hint: 'بر اساس تاریخ ایجاد',
        compare: (a: Hall, b: Hall) => (a.createdAt || '').localeCompare(b.createdAt || ''),
      },
    ],
    persistKey: 'hal-halls',
    initialSort: { key: 'name', dir: 'asc' },
  };
}

// ═══════════════════════════════════════════════════
// hal/EquipmentPage — تجهیزات
// ═══════════════════════════════════════════════════
export function getHalEquipmentConfig(ctx: {
  halls: Hall[];
  suppliers?: Array<{ id: string; name: string }>;
  brands?: string[];
}): FilterConfig<Equipment> {
  return {
    filterDefs: [
      // ═══ ۱. وضعیت ═══
      {
        key: 'status', label: t('label_status'), kind: 'enum',
        icon: <IconActivity size={18} />,
        options: Object.entries(STATUS_LABELS as Record<string, { icon: string; name: string }>).map(([k, v]) => ({
          value: k,
          label: v.name,
        })),
        getValue: (e: Equipment) => e.status || 'active',
      },
      // ═══ ۲. مکان ═══
      {
        key: 'hallId', label: t('hall'), kind: 'enum',
        icon: <IconUser size={18} />,
        options: ctx.halls.map(h => ({ value: h.id, label: h.name })),
        getValue: (e: Equipment) => e.hallId || '',
      },
      // ═══ ۲. دسته‌بندی ═══
      {
        key: 'category', label: t('label_category'), kind: 'enum',
        icon: <IconFolder size={18} />,
        options: Object.entries((CATEGORY_LABELS || {}) as Record<string, { icon: string; name: string }>).map(([k, v]) => ({
          value: k,
          label: v.name,
        })),
        getValue: (e: Equipment) => e.category || '',
        multi: true,
      },
      // ═══ ۴. نوع (خودکار از زیرنوع) ═══
      {
        key: 'kind', label: t('label_type'), kind: 'enum',
        icon: <IconPackage size={18} />,
        options: [
          { value: 'asset', label: 'دارایی ثابت' },
          { value: 'consumable', label: 'مصرفی' },
        ],
        getValue: (e: Equipment) => kindForType(e.type),
      },
      // ═══ ۵. برند (اگه داده شده) ═══
      ...(ctx.brands && ctx.brands.length > 0 ? [{
        key: 'brand', label: 'برند', kind: 'enum' as const,
        icon: <IconTag size={18} />,
        options: ctx.brands.map(b => ({ value: b, label: b })),
        getValue: (e: Equipment) => e.brand || '',
        multi: true,
      }] : []),
      // ═══ ۶. تأمین‌کننده ═══
      ...(ctx.suppliers && ctx.suppliers.length > 0 ? [{
        key: 'supplierId', label: 'تأمین‌کننده', kind: 'enum' as const,
        icon: <IconUser size={18} />,
        options: ctx.suppliers.map(s => ({ value: s.id, label: s.name })),
        getValue: (e: Equipment) => e.supplierId || '',
      }] : []),
      // ═══ ۷. گارانتی ═══
      {
        key: 'hasWarranty', label: 'گارانتی', kind: 'enum',
        icon: <IconClock size={18} />,
        options: [
          { value: 'yes', label: t('label_has') },
          { value: 'no', label: t('label_has_not') },
        ],
        getValue: (e: Equipment) => (e.warranty && e.warranty > 0) ? 'yes' : 'no',
      },
    ],
    sortDefs: [
      {
        key: 'name', label: t('label_name'), icon: <IconTag size={18} />,
        hint: 'از الف به ی',
        compare: (a: Equipment, b: Equipment) => (a.name || '').localeCompare(b.name || '', 'fa'),
      },
      {
        key: 'count', label: t('unit_count'), icon: <IconChart size={18} />,
        hint: 'بر اساس تعداد',
        compare: (a: Equipment, b: Equipment) => (a.count || 0) - (b.count || 0),
      },
      {
        key: 'value', label: 'ارزش', icon: <IconDollar size={18} />,
        hint: 'تعداد × قیمت',
        compare: (a: Equipment, b: Equipment) => ((a.count || 0) * (a.unitPrice || 0)) - ((b.count || 0) * (b.unitPrice || 0)),
      },
      {
        key: 'purchasedAt', label: t('flock_purchase_date'), icon: <IconCalendar size={18} />,
        hint: 'قدیمی‌ترین اول',
        compare: (a: Equipment, b: Equipment) => (a.purchasedAt || '').localeCompare(b.purchasedAt || ''),
      },
      {
        key: 'createdAt', label: t('label_newest'), icon: <IconClock size={18} />,
        hint: 'بر اساس تاریخ ایجاد',
        compare: (a: Equipment, b: Equipment) => (a.createdAt || '').localeCompare(b.createdAt || ''),
      },
    ],
    persistKey: 'hal-equipment',
    initialSort: { key: 'name', dir: 'asc' },
  };
}

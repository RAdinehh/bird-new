import { Tag } from '../../../shr/components/ui';
import { t } from '../../../shr/domain/dictionary';
import { useFormat } from '../../../shr/units/useFormat';
import type { Item, Movement } from '../store';
import { calcDaysOfSupply, calcReorderPoint } from '../analytics';

interface Props {
  item: Item;
  movements: Movement[];
}

export default function StockHealthPill({ item, movements }: Props) {
  const fmt = useFormat();
  const dos = calcDaysOfSupply(item, movements, 14);
  const rop = calcReorderPoint(item, movements);

  if (dos.daysLeft === null && !rop.shouldReorder) return null;

  const dosTone = dos.status === 'critical' ? 'red' : dos.status === 'soon' ? 'amber' : 'green';
  return (
    <>
      {dos.daysLeft !== null && (
        <Tag tone={dosTone}>
          دوام: {fmt.num(dos.daysLeft)} {t('unit_day')}
        </Tag>
      )}
      {rop.shouldReorder && rop.rop > 0 && (
        <Tag tone={item.currentStock <= 0 ? 'red' : 'amber'}>
          نقطه سفارش: {fmt.num(rop.rop)}
        </Tag>
      )}
    </>
  );
}

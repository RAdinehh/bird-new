import { Tag } from '../../../shr/components/ui';
import { t } from '../../../shr/domain/dictionary';
import { useFormat } from '../../../shr/units/useFormat';
import type { Item, Movement } from '../store';
import { calcDaysOfSupply } from '../analytics';

interface Props {
  item: Item;
  movements: Movement[];
}

export default function StockHealthPill({ item, movements }: Props) {
  const fmt = useFormat();
  const dos = calcDaysOfSupply(item, movements, 14);
  if (dos.daysLeft === null) return null;

  const tone = dos.status === 'critical' ? 'red' : dos.status === 'soon' ? 'amber' : 'green';
  return (
    <Tag tone={tone}>
      دوام: {fmt.num(dos.daysLeft)} {t('unit_day')}
    </Tag>
  );
}

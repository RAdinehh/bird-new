import { useMemo, useState } from 'react';
import { Modal } from './ui';
import { OptionIcon } from './OptionIcon';
import { ICON_KEYS, normalizeIconKey, type AppIconKey } from '../icons/AppIcons';
import { CONCEPT_REGISTRY } from '../icons/concepts';
import { SEMANTIC_CONCEPTS, EXACT_TERM_ICON_MAP } from '../icons/semanticConcepts';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  onPick: (iconKey: string) => void;
  title?: string;
}

const GROUPS: { id: string; name: string; icon: AppIconKey; keys: AppIconKey[] }[] = [
  {
    id: 'bird',
    name: 'گله و پرندگان',
    icon: 'flock',
    keys: [
      'flock', 'flocks_group', 'chicken', 'chick', 'adult_bird', 'old_rooster',
      'duck', 'turkey', 'goose', 'swan_goose', 'pigeon', 'quail', 'bird', 'breed',
      'farm_layer', 'farm_broiler', 'farm_breeder', 'farm_mixed',
      'egg', 'fertile_egg', 'broken_egg', 'soft_egg', 'dirty_egg', 'rotten_egg',
      'incubator', 'candling', 'hatch',
    ],
  },
  {
    id: 'feed',
    name: 'خوراک و جیره',
    icon: 'feed',
    keys: [
      'feed', 'corn', 'wheat', 'barley', 'bran', 'sorghum', 'rye', 'oats', 'millet', 'rice_grain',
      'soybean_meal', 'canola_meal', 'sunflower_meal', 'sesame_meal', 'cottonseed_meal',
      'fish_meal', 'meat_bone_meal', 'alfalfa', 'oil', 'premix', 'concentrate',
      'calcium_powder', 'oyster_shell', 'salt', 'amino_acid', 'water',
    ],
  },
  {
    id: 'health',
    name: 'سلامت و اقلیم',
    icon: 'meds',
    keys: [
      'meds', 'herbal', 'vet_eye_drop', 'vet_wing_web', 'vet_injection', 'vet_topical',
      'biosecurity', 'vet_lab', 'mortality',
      'climate', 'ventilation', 'lighting', 'cooling', 'heating', 'litter', 'gas_ammonia', 'gas_co2', 'gas_co', 'gas_oxygen', 'gas_h2s', 'static_pressure', 'air_speed', 'dust_level',
    ],
  },
  {
    id: 'equip',
    name: 'سالن و تجهیزات',
    icon: 'hall',
    keys: [
      'hall', 'zone', 'equipment', 'inventory', 'feeder', 'drinker',
      'cage', 'weighing', 'scale', 'bag', 'vial', 'liquid', 'dose', 'pack',
      'generator', 'water_system', 'cleaning', 'safety',
    ],
  },
  {
    id: 'deal',
    name: 'قرارداد و مالی',
    icon: 'deal_partnership',
    keys: [
      'deal_own', 'deal_partnership', 'deal_consignment', 'deal_barter', 'deal_rental',
      'cash', 'invoice', 'pay_cash', 'pay_card', 'pay_check', 'payment_promise',
      'profit_trend', 'stats', 'target', 'compare', 'alert_bell', 'alert_info', 'alert_critical', 'reminder', 'daily_log', 'contact_user',
    ],
  },
  {
    id: 'all',
    name: 'همه ایموجی‌ها',
    icon: 'ui_modules_grid',
    keys: ICON_KEYS.filter((k) => k !== 'unknown') as AppIconKey[],
  },
];

export default function EmojiPicker({ open, onClose, onPick, title }: Props) {
  const [tab, setTab] = useState(GROUPS[0].id);
  const [query, setQuery] = useState('');

  const visibleKeys = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      const matchedFromConcepts = new Set<AppIconKey>();
      for (const [term, iconKey] of Object.entries(EXACT_TERM_ICON_MAP)) {
        if (term.toLowerCase().includes(q)) {
          matchedFromConcepts.add(normalizeIconKey(iconKey));
        }
      }
      for (const def of Object.values(CONCEPT_REGISTRY)) {
        if (def.fa.some((w) => w.toLowerCase().includes(q)) || def.en.some((w) => w.toLowerCase().includes(q))) {
          matchedFromConcepts.add(normalizeIconKey(def.icon));
        }
      }
      for (const sc of SEMANTIC_CONCEPTS) {
        if (sc.canonicalTerm.toLowerCase().includes(q) || sc.keywords.some((w) => w.toLowerCase().includes(q))) {
          matchedFromConcepts.add(normalizeIconKey(sc.iconKey));
          sc.aliases.forEach((al) => matchedFromConcepts.add(normalizeIconKey(al)));
        }
      }
      matchedFromConcepts.delete('unknown');
      const byEnglishKey = ICON_KEYS.filter((k) => k !== 'unknown' && k.toLowerCase().includes(q));
      return Array.from(new Set<AppIconKey>([...matchedFromConcepts, ...byEnglishKey]));
    }
    const g = GROUPS.find((x) => x.id === tab) || GROUPS[0];
    return g.keys.filter((k) => ICON_KEYS.includes(k));
  }, [tab, query]);

  return (
    <Modal open={open} onClose={onClose} title={title || 'انتخاب آیکون'}>
      <div style={{ marginBottom: 8 }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجوی کلید ایموجی (مثلاً: flock, deal, corn, hall...)"
          style={{
            width: '100%',
            padding: '7px 10px',
            borderRadius: 'var(--r-sm)',
            border: '1px solid var(--border)',
            background: 'var(--input-bg)',
            color: 'var(--text)',
            fontSize: 13,
          }}
        />
      </div>

      {!query.trim() && (
        <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 8 }}>
          {GROUPS.map((x) => (
            <button
              type="button"
              key={x.id}
              onClick={() => setTab(x.id)}
              title={x.name}
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--r-sm)',
                border: '1px solid ' + (tab === x.id ? 'var(--accent-border)' : 'var(--border)'),
                background: tab === x.id ? 'var(--accent-soft)' : 'transparent',
                cursor: 'pointer',
                flexShrink: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 12,
                color: tab === x.id ? 'var(--accent)' : 'var(--text)',
                fontWeight: tab === x.id ? 600 : 400,
              }}
            >
              <OptionIcon icon={x.icon} size={UI_TOKENS.icon.fieldControl} />
              <span>{x.name}</span>
            </button>
          ))}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))',
          gap: 4,
          maxHeight: '50vh',
          overflowY: 'auto',
        }}
      >
        {visibleKeys.map((k) => (
          <button
            type="button"
            key={k}
            title={k}
            onClick={() => {
              onPick(k);
              onClose();
            }}
            style={{
              padding: 8,
              background: 'var(--input-bg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-sm)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <OptionIcon icon={k} size={UI_TOKENS.icon.sectionHeader} />
          </button>
        ))}
      </div>
    </Modal>
  );
}

import { ACCENT_PRESETS, normalizeAccentColor } from '../../cor/theme/applyTheme';
import { t } from '../../shr/domain/dictionary';
import { AppIcon } from '../../shr/icons/AppIcons';
import { useFormat } from '../../shr/units/useFormat';
import { useSet, MODULE_LABELS } from './store';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { Btn, Field, Grid2, Select } from '../../shr/components/ui';
import SettingsGroup from './SettingsGroup';
import { ToggleRow, ColorBtn } from './helpers';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export default function AppearanceTab() {
  const fmt = useFormat();
  const s = useSet();
  const themes: [string, string, string][] = [['light', 'lighting', 'روشن'], ['dark', 'moon_night', 'تیره']];
  const densities: [string, string, string][] = [['compact', 'فشرده', 'ui_density_compact'], ['comfortable', 'راحت', 'ui_density_comfortable']];
  const papers: [string, string, string][] = [['A4', 'A4', 'paper_a4'], ['A5', 'A5', 'paper_a5']];

  const activeNavCount = s.bottomNav.filter(x => x).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>

      <SettingsGroup icon="palette" title="تم و رنگ" subtitle={`${s.theme === 'light' ? 'روشن' : 'تیره'} • ${ACCENT_PRESETS[normalizeAccentColor(s.accentColor)].label}`} tone="accent">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {themes.map(([v, ic, l]) => (
            <button key={v} type="button" onClick={() => s.update({ theme: v as any })} style={{
              padding: '14px 12px',
              background: s.theme === v ? 'var(--accent-soft)' : 'var(--btn-bg)',
              border: '2px solid ' + (s.theme === v ? 'var(--accent-border)' : 'var(--border)'),
              borderRadius: 'var(--r-md)', cursor: 'pointer', fontFamily: 'inherit',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--gap-sm)',
              color: s.theme === v ? 'var(--accent)' : 'var(--muted)',
              fontWeight: 600, fontSize: 'var(--fs-base)'
            }}>
              <AppIcon name={ic as any} size={UI_TOKENS.icon.sectionHeader} />
              <span>{l}</span>
            </button>
          ))}
        </div>
        <Field label="رنگ اصلی">
          <div style={{ display: 'flex', gap: 8 }}>
            <ColorBtn color="green" active={s.accentColor === 'green'} onClick={() => s.update({ accentColor: 'green' })} />
            <ColorBtn color="blue" active={s.accentColor === 'blue'} onClick={() => s.update({ accentColor: 'blue' })} />
            <ColorBtn color="turquoise" active={s.accentColor === 'turquoise'} onClick={() => s.update({ accentColor: 'turquoise' })} />
            <ColorBtn color="olive" active={s.accentColor === 'olive'} onClick={() => s.update({ accentColor: 'olive' })} />
            <ColorBtn color="emerald" active={s.accentColor === 'emerald'} onClick={() => s.update({ accentColor: 'emerald' })} />
            <ColorBtn color="teal" active={s.accentColor === 'teal'} onClick={() => s.update({ accentColor: 'teal' })} />
            <ColorBtn color="indigo" active={s.accentColor === 'indigo'} onClick={() => s.update({ accentColor: 'indigo' })} />
          </div>
        </Field>
        <Field label="سبک رابط کاربری">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {([
              ['classic', 'ui_modules_grid', 'کلاسیک'],
              ['bento', 'ui_sparkles', 'بنتو مدرن'],
            ] as const).map(([v, ic, l]) => {
              const active = (s.uiStyle || 'classic') === v;
              return (
                <button key={v} type="button" onClick={() => s.update({ uiStyle: v })} style={{
                  padding: '12px 10px',
                  background: active ? 'var(--accent-soft)' : 'var(--btn-bg)',
                  border: '2px solid ' + (active ? 'var(--accent-border)' : 'var(--border)'),
                  borderRadius: 'var(--r-md)', cursor: 'pointer', fontFamily: 'inherit',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--gap-sm)',
                  color: active ? 'var(--accent)' : 'var(--muted)',
                  fontWeight: 600, fontSize: 'var(--fs-base)'
                }}>
                  <AppIcon name={ic} size={UI_TOKENS.icon.sectionHeader} />
                  <span>{l}</span>
                </button>
              );
            })}
          </div>
        </Field>
      </SettingsGroup>

      <SettingsGroup icon="ui_typography" title="فونت و چیدمان" subtitle={`اندازه ${fmt.int(s.fontSizePercent || 100)}٪`} tone="info">
        {/* اسلایدر اندازه فونت — تمام عرض */}
        <div style={{
          padding: '12px 14px',
          background: 'var(--input-bg)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
          }}>
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)' }}>
              اندازه فونت
            </span>
            <span style={{
              fontSize: 'var(--fs-base)',
              fontWeight: 800,
              color: 'var(--accent)',
              background: 'var(--accent-soft)',
              padding: '2px 10px',
              borderRadius: 10,
              fontVariantNumeric: 'tabular-nums',
            }}>
              {fmt.int(s.fontSizePercent || 100)}٪
            </span>
          </div>

          <input
            type="range"
            min="85"
            max="130"
            step="1"
            value={s.fontSizePercent || 100}
            onChange={e => s.update({ fontSizePercent: parseInt(e.target.value), fontSize: 'medium' as any })}
            style={{
              width: '100%',
              height: 32,
              accentColor: 'var(--accent)',
              cursor: 'pointer',
              direction: 'rtl',
              margin: 0,
            }}
          />

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 'var(--fs-xs)',
            color: 'var(--muted)',
            marginTop: 6,
          }}>
            <span>۸۵٪</span>
            <span style={{ color: 'var(--accent)', fontWeight: 700 }}>۱۰۰٪ پیش‌فرض</span>
            <span>۱۳۰٪</span>
          </div>
        </div>

        {/* حالت نمایش */}
        <Field label="حالت نمایش">
          <Select value={s.density} onChange={e => s.update({ density: e.target.value as any })}>
            {densities.map(([v, l, ic]) => <option key={v} value={v} data-icon={ic}>{l}</option>)}
          </Select>
        </Field>
        <ToggleRow
          label="انیمیشن‌ها"
          sub="باز/بسته شدن کارت‌ها و مودال‌ها"
          value={s.animations}
          onChange={() => s.update({ animations: !s.animations })}
        />
        <ToggleRow
          label="حالت کم‌مصرف"
          sub="برای گوشی‌های ضعیف یا باتری کم"
          value={s.lowPowerMode}
          onChange={() => s.update({ lowPowerMode: !s.lowPowerMode })}
        />
        <ToggleRow
          label="کنتراست بالا"
          sub="کادرها ضخیم‌تر، متن واضح‌تر"
          value={s.highContrast}
          onChange={() => s.update({ highContrast: !s.highContrast })}
        />
      </SettingsGroup>

      <SettingsGroup icon="tab_system" title="منوی پایین" subtitle={`${fmt.count(activeNavCount)} از ۵ جای خالی`} tone="purple">
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.7 }}>
          نوار پایین را دلخواه تنظیم کنید
        </div>

        {/* پیش‌نمایش */}
        <div style={{ display: 'flex', background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: '6px 4px', gap: 4 }}>
          {s.bottomNav.map((id, i) => {
            const m = MODULE_LABELS[id];
            return (
              <div key={i} style={{
                flex: 1, display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: 'var(--gap-xs)', padding: '4px 0',
                fontSize: 'var(--fs-xs)',
                color: i === 0 ? 'var(--accent)' : 'var(--dim)',
                fontWeight: i === 0 ? 600 : 400
              }}>
                <OptionIcon icon={m ? m.icon : undefined} prefer="svg" size={UI_TOKENS.icon.fieldControl} moduleId="set" />
                <span style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                  {m ? m.name : '—'}
                </span>
              </div>
            );
          })}
        </div>

        <Grid2>
          {[0, 1, 2, 3, 4].map(slot => {
            const currentId = s.bottomNav[slot] || '';
            const usedIds = s.bottomNav.filter((x, i) => i !== slot && x);
            return (
              <Field key={slot} label={`جای ${fmt.count(slot + 1)}${slot === 0 ? ' (قفل)' : ''}`}>
                <Select
                  value={currentId}
                  disabled={slot === 0}
                  onChange={e => {
                    const newNav = [...s.bottomNav];
                    newNav[slot] = e.target.value;
                    s.update({ bottomNav: newNav });
                  }}
                >
                  {slot === 0 ? (
                    <option value="dsh">{t('dashboard_overview')}</option>
                  ) : (
                    <>
                      <option value="">— خالی —</option>
                      {Object.entries(MODULE_LABELS).map(([id, m]) => {
                        if (id === 'dsh') return null;
                        if (usedIds.includes(id)) return null;
                        return <option key={id} value={id} data-icon={m.icon}>{m.name}</option>;
                      })}
                    </>
                  )}
                </Select>
              </Field>
            );
          })}
        </Grid2>

        <Btn size="sm" full onClick={() => s.update({ bottomNav: ['dsh', 'dlg', 'inc', 'rep', 'set'] })}>
          بازنشانی به پیش‌فرض
        </Btn>
      </SettingsGroup>

      <SettingsGroup icon="export_report" title="چاپ" subtitle={`کاغذ ${s.printPaper}`} tone="warn">
        <Field label="اندازه‌ی کاغذ پیش‌فرض">
          <Select value={s.printPaper} onChange={e => s.update({ printPaper: e.target.value as any })}>
            {papers.map(([v, l, ic]) => <option key={v} value={v} data-icon={ic}>{l}</option>)}
          </Select>
        </Field>
      </SettingsGroup>

    </div>
  );
}

import { t } from '../../shr/domain/dictionary';
import { useState } from 'react';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { useSet } from './store';
import { Field, Grid2, Input, NumField, PhoneField, DigitField, Select } from '../../shr/components/ui';
import DatePicker from '../../shr/components/DatePicker';
import { parseFaNum } from '../../shr/utils/fa';
import SettingsGroup from './SettingsGroup';
import { ToggleRow } from './helpers';
import PinSetupModal from '../../shr/components/PinSetupModal';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

function Lbl({ icon, text }: { icon: string; text: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <OptionIcon icon={icon} prefer="svg" size={UI_TOKENS.icon.inlineHint} moduleId="set" />
      <span>{text}</span>
    </span>
  );
}

export default function ProfileTab() {
  const { user, farm, bank, security, updateSection } = useSet();
  const [showPinSetup, setShowPinSetup] = useState(false);

  const userSummary = user.name || 'نام وارد نشده';
  const farmSummary = farm.name || 'نام مرغداری وارد نشده';
  const bankSummary = bank.bankName ? `بانک ${bank.bankName}` : 'اطلاعات بانکی خالی';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>

      {/* ═══ پروفایل کاربر ═══ */}
      <SettingsGroup icon="user_account" title="پروفایل کاربر" subtitle={userSummary} tone="accent">
        <Grid2>
          <Field label="نام و نام خانوادگی">
            <Input
              value={user.name}
              onChange={e => updateSection('user', { name: e.target.value })}
              placeholder={t('label_name')}
            />
          </Field>
          <Field label="نقش">
            <Select
              value={user.role}
              onChange={e => updateSection('user', { role: e.target.value })}
            >
              <option value="owner">{t('role_owner')}</option>
              <option value="manager">{t('role_manager')}</option>
              <option value="worker">{t('role_worker')}</option>
            </Select>
          </Field>
        </Grid2>
        <Grid2>
          <Field label="شماره تماس">
            <PhoneField
              value={user.phone}
              onChange={e => updateSection('user', { phone: e.target.value })}
              placeholder="۰۹..."
            />
          </Field>
          <Field label="ایمیل">
            <Input
              placeholder="example@domain.com"
              value={user.email}
              onChange={e => updateSection('user', { email: e.target.value })}
              dir="ltr"
            />
          </Field>
        </Grid2>
      </SettingsGroup>

      {/* ═══ اطلاعات مرغداری ═══ */}
      <SettingsGroup icon="coop_barn_red" title="اطلاعات مرغداری" subtitle={farmSummary} tone="info">
        <Field label="نام مرغداری">
          <Input
            value={farm.name}
            onChange={e => updateSection('farm', { name: e.target.value })}
            placeholder={t('label_name')}
          />
        </Field>
        <Grid2>
          <Field label="نوع مرغداری">
            <Select
              value={farm.type}
              onChange={e => updateSection('farm', { type: e.target.value })}
            >
              <option value="layer" data-icon="farm_layer">{t('farm_layer')}</option>
              <option value="broiler" data-icon="farm_broiler">{t('farm_broiler')}</option>
              <option value="breeder" data-icon="farm_breeder">{t('farm_breeder')}</option>
              <option value="hatchery" data-icon="hatch">جوجه‌کشی</option>
              <option value="mixed" data-icon="farm_mixed">مخلوط</option>
            </Select>
          </Field>
          <Field label="شماره پروانه">
            <Input
              placeholder="کد"
              value={farm.licenseNo}
              onChange={e => updateSection('farm', { licenseNo: e.target.value })}
              dir="ltr"
            />
          </Field>
        </Grid2>
        <Grid2>
          <Field label="استان">
            <Input
              placeholder="شهر"
              value={farm.province}
              onChange={e => updateSection('farm', { province: e.target.value })}
            />
          </Field>
          <Field label="شهر">
            <Input
              value={farm.city}
              onChange={e => updateSection('farm', { city: e.target.value })}
            />
          </Field>
        </Grid2>
        <Grid2>
          <Field label="کد پستی">
            <DigitField
              placeholder="کد ملی"
              maxLength={10}
              value={farm.postalCode}
              onChange={e => updateSection('farm', { postalCode: e.target.value })}
            />
          </Field>
          <Field label="تلفن ثابت">
            <PhoneField
              value={farm.phone}
              onChange={e => updateSection('farm', { phone: e.target.value })}
            />
          </Field>
        </Grid2>
        <Field label="تاریخ تأسیس">
          <DatePicker
            value={farm.establishedAt}
            onChange={v => updateSection('farm', { establishedAt: v })}
            placeholder={t('label_select_date')}
          />
        </Field>
        <Field label="آدرس">
          <Input
            value={farm.address}
            onChange={e => updateSection('farm', { address: e.target.value })}
            placeholder="آدرس"
          />
        </Field>
      </SettingsGroup>

      {/* ═══ اطلاعات بانکی ═══ */}
      <SettingsGroup icon="bank_building_gold" title="اطلاعات بانکی" subtitle={bankSummary} tone="purple">
        <div style={{
          fontSize: 'var(--fs-xs)',
          color: 'var(--muted)',
          lineHeight: 1.7,
          padding: 'var(--pad-normal)',
          background: 'var(--input-bg)',
          borderRadius: 'var(--r-sm)',
        }}>
          این اطلاعات در فاکتورهای چاپی نمایش داده می‌شود
        </div>
        <Grid2>
          <Field label="نام بانک">
            <Input
              value={bank.bankName}
              onChange={e => updateSection('bank', { bankName: e.target.value })}
              placeholder={t('bank')}
            />
          </Field>
          <Field label="صاحب حساب">
            <Input
              placeholder={t('label_name')}
              value={bank.accountHolder}
              onChange={e => updateSection('bank', { accountHolder: e.target.value })}
            />
          </Field>
        </Grid2>
        <Field label="شماره کارت">
          <DigitField
            maxLength={16}
            value={bank.cardNo}
            onChange={e => updateSection('bank', { cardNo: e.target.value })}
            placeholder={t('label_number')}
          />
        </Field>
        <Field label="شماره شبا">
          <Input
            value={bank.sheba}
            onChange={e => updateSection('bank', { sheba: e.target.value })}
            dir="ltr"
            placeholder="شبا"
          />
        </Field>
      </SettingsGroup>

      {/* ═══ امنیت ═══ */}
      <SettingsGroup icon="safety" title="امنیت"
        subtitle={security.pinEnabled ? 'قفل با PIN فعال' : 'قفل غیرفعال'}
        tone="danger"
      >
        <ToggleRow
          label="قفل با PIN"
          sub={security.pinEnabled ? 'برای غیرفعال کردن، خاموش کن' : 'برای فعال کردن، روشن کن'}
          value={security.pinEnabled}
          onChange={() => {
            if (security.pinEnabled) {
              updateSection('security', { pinEnabled: false, pin: '', recoveryHash: undefined });
            } else {
              setShowPinSetup(true);
            }
          }}
        />
        {security.pinEnabled ? (
          <Grid2>
            <Field label="PIN چهاررقمی">
              <NumField
                value={security.pin}
                onChange={e => updateSection('security', { pin: e.target.value.replace(/[^0-9۰-۹]/g, '').slice(0, 4) })}
                placeholder="••••"
                type="password"
                min={0}
              />
            </Field>
            <Field label="قفل خودکار پس از">
              <Select
                value={String(security.autoLockMin)}
                onChange={e => updateSection('security', { autoLockMin: Math.round(parseFaNum(e.target.value)) })}
              >
                <option value="1">۱ دقیقه</option>
                <option value="5">۵ دقیقه</option>
                <option value="15">۱۵ دقیقه</option>
                <option value="30">۳۰ دقیقه</option>
                <option value="60">۱ ساعت</option>
                <option value="0">{t('status_inactive')}</option>
              </Select>
            </Field>
          </Grid2>
        ) : null}
      </SettingsGroup>

      <PinSetupModal
        open={showPinSetup}
        onClose={() => setShowPinSetup(false)}
        onDone={() => { setShowPinSetup(false); }}
      />

    </div>
  );
}

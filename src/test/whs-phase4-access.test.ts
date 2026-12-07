import { describe, it, expect } from 'vitest';
import { ContractGuardError } from '../cor/context/contextResolver';
import {
  assertWhsActionPermission,
  filterWhsItemsForTenant,
  getScopedWhsCacheKey,
} from '../mod/whs/phase4Access';

describe('whs Phase 4 — کنترل دسترسی چندکاربره، ایزوله‌سازی کش و گاردهای نهایی', () => {
  it('عملیات حساس را برای نقش غیرمجاز رد می‌کند و برای مدیر انبار مجاز می‌داند', () => {
    expect(() =>
      assertWhsActionPermission('stocktake.approve', {
        tenantId: 'farm-1',
        warehouseId: 'wh-central',
        actorId: 'user-op',
        deviceId: 'dev-1',
        role: 'operator',
      })
    ).toThrow(ContractGuardError);

    const ok = assertWhsActionPermission('stocktake.approve', {
      tenantId: 'farm-1',
      warehouseId: 'wh-central',
      actorId: 'user-mgr',
      deviceId: 'dev-1',
      role: 'warehouse_manager',
    });
    expect(ok.role).toBe('warehouse_manager');
  });

  it('کلید کش و فیلتر اقلام را به تفکیک tenantId و actorId کاملاً ایزوله می‌کند', () => {
    const keyA = getScopedWhsCacheKey({
      tenantId: 'farm-1',
      actorId: 'u-1',
      warehouseId: 'wh-1',
    });
    const keyB = getScopedWhsCacheKey({
      tenantId: 'farm-2',
      actorId: 'u-1',
      warehouseId: 'wh-1',
    });
    expect(keyA).not.toBe(keyB);

    const items = [
      { id: 'i-1', tenantId: 'farm-1', createdBy: 'u-1' },
      { id: 'i-2', tenantId: 'farm-2', createdBy: 'u-2' },
    ] as any[];

    const farm1Items = filterWhsItemsForTenant(items, 'farm-1');
    expect(farm1Items).toHaveLength(1);
    expect(farm1Items[0].id).toBe('i-1');
  });
});

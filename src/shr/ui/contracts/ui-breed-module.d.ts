/**
 * قرارداد حاکمیتی ماژول پرنده و نژاد (brd).
 */
export type BreedCardScope = 'bird' | 'breed';

export interface BreedModuleUiPolicy {
  tabularNumericValues: boolean;
  compactStatRows: boolean;
  confirmDestructiveActions: boolean;
}

import type { AppIconKey } from "../icons/AppIcons";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: AppIconKey;
  subtitle?: string;
  group?: string;
  disabled?: boolean;
}

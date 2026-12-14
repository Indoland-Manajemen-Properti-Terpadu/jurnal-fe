import { Buildings, Receipt, Scales, ShieldCheck, UserCircle } from '@phosphor-icons/react';
import { settingsGroups } from './settingsMenu';

const groupIcons = {
  general: Buildings,
  accounting: Scales,
  transactions: Receipt,
  access: ShieldCheck,
  account: UserCircle,
} as const;

/** Keep sidebar grouping and role visibility aligned with the settings route catalog. */
export const settingsNavigationItems = settingsGroups.map((group) => ({
  id: `settings-${group.key}`,
  labelKey: `settingsGroup${group.key[0].toUpperCase()}${group.key.slice(1)}`,
  icon: groupIcons[group.key as keyof typeof groupIcons],
  link: group.items[0].path,
  menus: [...new Set(group.items.flatMap((item) => item.menus))],
  children: group.items.map((item) => ({
    id: `settings-${item.key}`,
    labelKey: `settingsItem${item.key[0].toUpperCase()}${item.key.slice(1)}`,
    icon: item.icon,
    link: item.path,
    match: item.also,
    menus: [...item.menus],
  })),
}));

import type { ActivityEntry } from '@/module/purchases/domain/activityLog';
import type { ActivityLogDto } from '@/module/purchases/infrastructure/purchaseDto';

export const toActivityEntry = (dto: ActivityLogDto): ActivityEntry => ({
  id: dto.id ?? `${dto.action ?? ''}-${dto.at ?? ''}`,
  action: dto.action ?? '',
  label: dto.actionLabel ?? dto.action ?? '',
  step: dto.step ?? null,
  totalSteps: dto.totalSteps ?? null,
  stageLabel: dto.stageLabel ?? '',
  roleName: dto.role?.name ?? '',
  byName: dto.by?.name ?? '',
  at: dto.at ?? '',
  note: dto.note ?? '',
  text: dto.text ?? '',
});

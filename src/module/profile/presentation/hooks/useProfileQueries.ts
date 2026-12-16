import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import type { UpdateProfileInput } from '../../domain/profile';
import {
  changePassword,
  fetchMyAccess,
  fetchProfile,
  updateProfile,
} from '../../infrastructure/profileApi';

const profileQueryKey = (subject: string) => ['profile', subject] as const;
const accessQueryKey = (subject: string) => ['profile', subject, 'access'] as const;

export const useGetProfile = () => {
  const subject = useAuthQueryScope();
  return useQuery({ queryKey: profileQueryKey(subject), queryFn: fetchProfile });
};

export const useMyAccess = () => {
  const subject = useAuthQueryScope();
  return useQuery({ queryKey: accessQueryKey(subject), queryFn: fetchMyAccess });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  const subject = useAuthQueryScope();
  const { t } = useTranslation('profile');

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfile(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey(subject) });
      notifications.show({
        color: 'green',
        title: t('notifications.successTitle'),
        message: t('notifications.saved'),
      });
    },
    onError: () => {
      notifications.show({
        color: 'red',
        title: t('notifications.failedTitle'),
        message: t('notifications.updateFailed'),
      });
    },
  });
};

export const useChangePassword = () =>
  useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) => changePassword(input),
  });

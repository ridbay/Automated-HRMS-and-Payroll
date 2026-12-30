import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_URL, fetchWithTenant } from './http';

export interface NotificationItem {
  id: string;
  type: 'leave' | 'payroll' | 'learning';
  title: string;
  message: string;
  targetTab: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface Inbox {
  items: NotificationItem[];
  unread: number;
}

const EVERY_FIVE_MINUTES = 5 * 60 * 1000;

export const useNotifications = () =>
  useQuery<Inbox>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await fetchWithTenant(`${API_URL}/employee/notifications`);
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return (await res.json()).data;
    },
    refetchInterval: EVERY_FIVE_MINUTES,
  });

// Marks one notification read, or all of them when called without an id.
export const useMarkNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id?: string) => {
      const res = await fetchWithTenant(`${API_URL}/employee/notifications/${id ? `${id}/` : ''}read`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to update notifications');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
};

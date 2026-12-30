import { Context } from 'hono';
import { InboxService } from '../../services/inbox.service';
import { AppEnv } from '../../types';

export const getMyNotifications = async (c: Context<AppEnv>) => {
  const employeeId = c.get('employeeId');
  if (!employeeId) return c.json({ error: 'Unauthorized: No employee ID found' }, 401);
  return c.json({ data: await new InboxService(c.env.DB).list(c.get('companyId') as string, employeeId) });
};

export const markNotificationsRead = async (c: Context<AppEnv>) => {
  const employeeId = c.get('employeeId');
  if (!employeeId) return c.json({ error: 'Unauthorized: No employee ID found' }, 401);
  await new InboxService(c.env.DB).markRead(c.get('companyId') as string, employeeId, c.req.param('id'));
  return c.json({ success: true });
};

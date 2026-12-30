import { Context } from 'hono';
import { LearningService } from '../../services/learning.service';
import { InboxService } from '../../services/inbox.service';

export class EmployeeLearningController {
  static async getMyCourses(c: Context<any>) {
    const employeeId = c.get('user')?.sub || c.get('employeeId');
    if (!employeeId) return c.json({ error: 'Employee not found' }, 400);

    const learningService = new LearningService(c.env.DB);
    const courses = await learningService.getMyCourses(employeeId);
    return c.json({ data: courses });
  }

  static async updateCourseProgress(c: Context<any>) {
    const employeeId = c.get('user')?.sub || c.get('employeeId');
    if (!employeeId) return c.json({ error: 'Employee not found' }, 400);
    const enrollmentId = c.req.param('id');
    if (!enrollmentId) return c.json({ error: 'Enrollment ID is required' }, 400);
    const body = await c.req.json();

    if (body.progress === undefined) {
      return c.json({ error: 'progress is required' }, 400);
    }

    const learningService = new LearningService(c.env.DB);
    const enrollment = await learningService.updateProgress(enrollmentId, employeeId, body.progress);
    if (!enrollment) return c.json({ error: 'Enrollment not found' }, 404);

    return c.json({ data: enrollment });
  }

  static async getTeamCourses(c: Context<any>) {
    const employeeId = c.get('user')?.sub || c.get('employeeId');
    const companyId = c.get('tenantId') || c.get('companyId');
    if (!employeeId || !companyId) return c.json({ error: 'Missing employee or company context' }, 400);

    const learningService = new LearningService(c.env.DB);
    const teamCourses = await learningService.getTeamCourses(employeeId, companyId);
    return c.json({ data: teamCourses });
  }

  // Limited to the caller's direct reports: getTeamCourses only returns theirs.
  static async remindTeamMember(c: Context<any>) {
    const employeeId = c.get('user')?.sub || c.get('employeeId');
    const companyId = c.get('tenantId') || c.get('companyId');
    if (!employeeId || !companyId) return c.json({ error: 'Missing employee or company context' }, 400);

    const team = await new LearningService(c.env.DB).getTeamCourses(employeeId, companyId);
    const row = team.find((r) => r.enrollment.id === c.req.param('id'));
    if (!row) return c.json({ error: 'Enrollment not found' }, 404);
    if (row.enrollment.progress >= 100) return c.json({ error: 'This course is already completed' }, 400);

    await new InboxService(c.env.DB).sendCourseReminder(companyId, row.enrollment.employeeId, row.course.title, row.enrollment.progress);
    return c.json({ success: true });
  }
}

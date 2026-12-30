import { Hono } from 'hono';
import {
  getMyProfile,
  updateMyProfile,
  addEmergencyContact,
  deleteEmergencyContact,
  uploadDocument,
  deleteDocument,
  downloadDocument,
  getDirectory,
  getMyDirectReports,
  completeOnboarding
} from '../controllers/employee/profile.controller';
import { EmployeeAssetController } from '../controllers/employee/asset.controller';
import { EmployeeSurveyController } from '../controllers/employee/survey.controller';
import { EmployeeLearningController } from '../controllers/employee/learning.controller';
import { getMyLeaveData, applyForLeave, getTeamLeaves, getMyTeamPendingLeaves, updateTeamLeaveStatus } from '../controllers/employee/leave.controller';
import {
  getAttendanceData,
  clockIn,
  clockOut,
  getOvertimeRequests,
  submitOvertimeRequest,
  getMyTeamAttendanceToday,
  getMyTeamPendingOvertime,
  updateTeamOvertimeStatus
} from '../controllers/employee/attendance.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { getMyNotifications, markNotificationsRead } from '../controllers/employee/notification.controller';
import { getMyCompensation } from '../controllers/employee/compensation.controller';
import { getMyPayslips } from '../controllers/employee/payslip.controller';
import { sendShoutout, getShoutouts } from '../controllers/employee/feedback.controller';
import { getMyGoals, createGoal, updateGoalProgress, getTeamGoals, assignTeamGoal, getMyObjectives } from '../controllers/employee/goal.controller';
import {
  getMyAssessments,
  getAssessment,
  createAssessment,
  updateAssessment,
  submitAssessment,
  getActiveCycleAssessment,
  getTeamPendingAssessments,
  getTeamAnalytics,
  getAssessmentEvidence,
  submitManagerReview
} from '../controllers/employee/assessment.controller';
import { getMyPerformanceSummary } from '../controllers/employee/performanceSummary.controller';
import {
  nominatePeers,
  getMyNominations,
  getTeamPendingApprovals,
  approveNomination,
  getAssignedToMe,
  submitPeerReview,
  submitUpwardReview,
  getMyReceivedReviews,
} from '../controllers/employee/peerReview.controller';
import { getTeamReport } from '../controllers/admin/reports.controller';
import benefitsEmployeeRoutes from './benefits-employee.routes';
import { CompanyService } from '../services/company.service';

const employeeRoutes = new Hono();

employeeRoutes.use('*', authMiddleware);

// Company Branding (accessible by all authenticated employees)
employeeRoutes.get('/company/branding', async (c: any) => {
  const companyId = c.get('companyId');
  if (!companyId) return c.json({ error: 'Company ID missing from session' }, 400);
  const companyService = new CompanyService(c.env.DB);
  const company = await companyService.getCompany(companyId);
  if (!company) return c.json({ error: 'Company not found' }, 404);
  return c.json({
    id: company.id,
    name: company.name,
    logoUrl: company.logoUrl,
    primaryColor: company.primaryColor || '#4F46E5',
  });
});

// Directory
employeeRoutes.get('/directory', getDirectory);

// Assets
employeeRoutes.get('/my-assets', EmployeeAssetController.getMyAssets);

// --- Surveys ---
employeeRoutes.get('/surveys', EmployeeSurveyController.getActiveSurveys);
employeeRoutes.get('/surveys/:id', EmployeeSurveyController.getSurveyDetails);
employeeRoutes.post('/surveys/:id/responses', EmployeeSurveyController.submitSurveyResponse);

// --- Learning Management System (LMS) ---
employeeRoutes.get('/courses', EmployeeLearningController.getMyCourses);
employeeRoutes.get('/courses/team', EmployeeLearningController.getTeamCourses);
employeeRoutes.post('/courses/team/enrollments/:id/remind', EmployeeLearningController.remindTeamMember);
employeeRoutes.put('/courses/enrollments/:id/progress', EmployeeLearningController.updateCourseProgress);

// Manager-scoped: the caller's own direct reports (id/name/avatar/role/dept
// only) — used by team goal & review UIs. Naturally self-scoped by
// employeeId, same convention as leave/attendance team routes below.
employeeRoutes.get('/team/members', getMyDirectReports);

// Self-Service Profile Routes
employeeRoutes.get('/me', getMyProfile);
employeeRoutes.get('/me/compensation', getMyCompensation);
employeeRoutes.get('/me/payslips', getMyPayslips);
employeeRoutes.put('/me', updateMyProfile);
employeeRoutes.post('/me/complete-onboarding', completeOnboarding);
employeeRoutes.post('/me/emergency-contacts', addEmergencyContact);
employeeRoutes.delete('/me/emergency-contacts/:id', deleteEmergencyContact);

// In-app notifications: always the caller's own.
employeeRoutes.get('/notifications', getMyNotifications);
employeeRoutes.post('/notifications/read', markNotificationsRead);
employeeRoutes.post('/notifications/:id/read', markNotificationsRead);

// Document Management
employeeRoutes.post('/me/documents', uploadDocument);
employeeRoutes.delete('/me/documents/:id', deleteDocument);
employeeRoutes.get('/me/documents/:id/download', downloadDocument);

// Self-Service Leave Routes
employeeRoutes.get('/leave/me', getMyLeaveData);
employeeRoutes.post('/leave/apply', applyForLeave);
employeeRoutes.get('/leave/team', getTeamLeaves);

// Manager-scoped: pending leave requests for the caller's direct reports.
// Naturally self-scoped by employeeId — no separate role gate needed here.
employeeRoutes.get('/leave/team-requests', getMyTeamPendingLeaves);
employeeRoutes.patch('/leave/team-requests/:id/status', updateTeamLeaveStatus);

// Self-Service Attendance Routes
employeeRoutes.get('/attendance/me', getAttendanceData);
employeeRoutes.post('/attendance/clock-in', clockIn);
employeeRoutes.post('/attendance/clock-out', clockOut);
employeeRoutes.get('/attendance/overtime', getOvertimeRequests);
employeeRoutes.post('/attendance/overtime', submitOvertimeRequest);

// Manager-scoped: team presence & overtime approvals for the caller's direct reports.
// Naturally self-scoped by employeeId — no separate role gate needed here.
employeeRoutes.get('/attendance/team', getMyTeamAttendanceToday);
employeeRoutes.get('/attendance/team-requests', getMyTeamPendingOvertime);
employeeRoutes.patch('/attendance/team-requests/:id/status', updateTeamOvertimeStatus);

// Feedback / Shoutouts
employeeRoutes.post('/feedback', sendShoutout);
employeeRoutes.get('/feedback', getShoutouts);

// Goals / OKRs
employeeRoutes.get('/goals', getMyGoals);
// Read-only strategic objectives (company-wide + the caller's own
// department's) for alignment context — must be registered ahead of the
// `:id`-shaped routes below.
employeeRoutes.get('/goals/objectives', getMyObjectives);
employeeRoutes.post('/goals', createGoal);
employeeRoutes.patch('/goals/:id', updateGoalProgress);

// Manager-scoped: direct reports' goals, and assigning a goal to one of them.
// Naturally self-scoped by employeeId — no separate role gate needed here.
employeeRoutes.get('/goals/team', getTeamGoals);
employeeRoutes.post('/goals/team', assignTeamGoal);

// Personal performance dashboard stats.
employeeRoutes.get('/performance/summary', getMyPerformanceSummary);

// Manager-scoped: Reports & Analytics for the caller's direct reports.
// Naturally self-scoped by employeeId — no separate role gate needed here.
employeeRoutes.get('/reports/team', getTeamReport);

// Assessments / Self-Reviews
employeeRoutes.get('/assessments', getMyAssessments);
employeeRoutes.get('/assessments/active', getActiveCycleAssessment);
// Manager-scoped: direct reports' self-assessments awaiting a manager
// rating. SUPER_ADMIN/HR_ADMIN may also review (or override) anyone's —
// enforced inside the service, not the route. Registered ahead of the
// `:id` route below so "team-pending" isn't swallowed as an id.
employeeRoutes.get('/assessments/team-pending', getTeamPendingAssessments);
employeeRoutes.get('/assessments/team-analytics', getTeamAnalytics);
employeeRoutes.get('/assessments/:id', getAssessment);
employeeRoutes.post('/assessments', createAssessment);
employeeRoutes.put('/assessments/:id', updateAssessment);
employeeRoutes.post('/assessments/:id/submit', submitAssessment);
employeeRoutes.post('/assessments/:id/manager-review', submitManagerReview);
employeeRoutes.get('/assessments/:id/evidence', getAssessmentEvidence);

// 360 (peer + upward) reviews
employeeRoutes.post('/peer-reviews/nominate', nominatePeers);
employeeRoutes.get('/peer-reviews/my-nominations', getMyNominations);
// Manager-scoped: nominees for direct reports awaiting approval. Registered
// ahead of the `:id` route below for the same static-vs-dynamic reason as
// elsewhere in this file.
employeeRoutes.get('/peer-reviews/team-pending-approval', getTeamPendingApprovals);
employeeRoutes.get('/peer-reviews/assigned-to-me', getAssignedToMe);
employeeRoutes.get('/peer-reviews/received', getMyReceivedReviews);
employeeRoutes.post('/peer-reviews/upward', submitUpwardReview);
employeeRoutes.patch('/peer-reviews/:id/approve', approveNomination);
employeeRoutes.post('/peer-reviews/:id/submit', submitPeerReview);

// Benefits & Wellbeing self-service (plan enrollment, dependents, wellness
// programs, claims) — all scoped to the caller via the JWT employeeId.
employeeRoutes.route('/benefits', benefitsEmployeeRoutes);

export default employeeRoutes;

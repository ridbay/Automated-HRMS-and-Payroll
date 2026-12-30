import { humanize } from '../../utils/humanize';
import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  MoreHorizontal,
  Search,
  Plus,
  Briefcase,
  Calendar,
  Users,
  Clock,
  ChevronRight,
  X,
  CheckCircle2,
  FileText,
  Download,
  Mail,
  Phone,
  MapPin,
  Send,
  AlertCircle,
  TrendingUp,
  ChevronLeft,
  ArrowRight,
  Video,
  Target,
  Award,
  Globe,
  Github,
  Linkedin,
  Trash2,
  List,
  LayoutGrid,
  History,
  Zap,
  Rocket,
  Settings,
  User,
  FilePlus,
  ShieldCheck,
  Edit3,
  Trash,
  Megaphone,
  Wallet,
  LayoutTemplate,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Candidate, JobRequisition, Interview } from "../../types/index";
import { useAuth } from "../../context/AuthContext";
import {
  useJobRequisitions,
  useCreateJobRequisition,
  useApproveJobRequisition,
  useRejectJobRequisition,
  useDeleteJobRequisition,
  useDepartments,
  useCreateDepartment,
  useLocations,
  useCreateLocation,
  useCandidates,
  useCandidate,
  useCreateCandidate,
  useUpdateCandidateStatus,
  useSendCandidateMessage,
  useInterviews,
  useScheduleInterview,
  useSubmitScorecard,
  useOffers,
  useCreateOffer,
  useSendOffer,
  useRespondToOffer,
  candidateResumeUrl,
  downloadAuthenticatedBlob,
  useDirectory,
  useRecruitmentReport,
} from "../../api/client";
import { RecruitmentAnalyticsBody } from "./RecruitmentAnalytics";
import { CHART_SERIES, CHART, axisTick, tooltipStyle } from "../../utils/chart";
import { Avatar, StatStrip } from "../../components/ui";

const daysAgoLabel = (dateStr?: string) => {
  if (!dateStr) return "Applied recently";
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diffMs / 86400000);
  if (days <= 0) return "Applied today";
  if (days === 1) return "Applied 1d ago";
  return `Applied ${days}d ago`;
};

const openExternalUrl = (url?: string) => {
  if (!url) return;
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  window.open(href, "_blank", "noopener,noreferrer");
};

type RecruitmentTab = "dashboard" | "requisitions" | "pipeline" | "interviews" | "offers" | "analytics";

const Recruitment: React.FC<{ initialTab?: RecruitmentTab }> = ({ initialTab = "dashboard" }) => {
  const [activeTab, setActiveTab] = useState<RecruitmentTab>(initialTab);
  const [viewMode, setViewMode] = useState<"grid" | "list" | "kanban">("grid");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(
    null,
  );
  const [candidateDetailTab, setCandidateDetailTab] = useState<
    "profile" | "evaluation" | "interviews" | "timeline" | "message"
  >("profile");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [showJobPostingModal, setShowJobPostingModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleStep, setScheduleStep] = useState(1);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerStep, setOfferStep] = useState(1);

  const emptyScheduleForm = {
    candidateId: "",
    type: "Video" as Interview["type"],
    stage: "Technical" as Interview["stage"],
    dateTime: "",
    durationMinutes: 60,
    interviewerIds: [] as string[],
    meetingLink: "",
  };
  const [scheduleForm, setScheduleForm] = useState(emptyScheduleForm);
  const [scheduleFormError, setScheduleFormError] = useState<string | null>(null);

  const emptyOfferForm = {
    candidateId: "",
    title: "",
    department: "",
    salary: "",
    startDate: "",
    expiryDate: "",
  };
  const [offerForm, setOfferForm] = useState(emptyOfferForm);
  const [offerFormError, setOfferFormError] = useState<string | null>(null);

  const emptyReqForm = {
    title: "",
    department: "",
    location: "",
    employmentType: "Full-time",
    priority: "Medium" as "High" | "Medium" | "Low",
    targetHireDate: "",
    salaryMin: "",
    salaryMax: "",
    justification: "",
  };
  const [reqForm, setReqForm] = useState(emptyReqForm);
  const [reqFormError, setReqFormError] = useState<string | null>(null);

  const [showAddDept, setShowAddDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [showAddLoc, setShowAddLoc] = useState(false);
  const [newLocName, setNewLocName] = useState("");
  const [newLocAddress, setNewLocAddress] = useState("");

  const [showAddCandidateModal, setShowAddCandidateModal] = useState(false);
  const emptyCandidateForm = {
    name: "",
    email: "",
    phone: "",
    currentTitle: "",
    source: "Career Page" as Candidate["source"],
  };
  const [candidateForm, setCandidateForm] = useState(emptyCandidateForm);
  const [candidateFormError, setCandidateFormError] = useState<string | null>(null);

  // Reused across the "Publish To Channels" checkboxes — only the channels
  // this app can actually act on (see the requisition submit handler).
  const [reqChannels, setReqChannels] = useState<string[]>(["Career Page"]);

  const [messageSubject, setMessageSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [messageError, setMessageError] = useState<string | null>(null);

  const [scoringInterviewId, setScoringInterviewId] = useState<string | null>(null);
  const emptyScorecardForm = {
    technical: 3,
    communication: 3,
    cultural: 3,
    notes: "",
    recommendation: "Maybe" as "Hire" | "Maybe" | "No Hire",
  };
  const [scorecardForm, setScorecardForm] = useState(emptyScorecardForm);

  const [teamSearchQuery, setTeamSearchQuery] = useState("");
  const [scheduleCalendarCursor, setScheduleCalendarCursor] = useState(() => new Date());
  const [inviteEmailSubject, setInviteEmailSubject] = useState("");
  const [inviteEmailBody, setInviteEmailBody] = useState("");

  const [calendarCursor, setCalendarCursor] = useState(() => new Date());
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<string | null>(null);

  const { user } = useAuth();
  // Only HR Admin / Super Admin can open a requisition directly or review one
  // sitting in "Pending Approval"; Recruiters get read-only visibility here.
  const canManageRequisitions = user?.role === "SUPER_ADMIN" || user?.role === "HR_ADMIN";

  const { data: requisitions = [], isLoading: requisitionsLoading } = useJobRequisitions();
  const { data: departments = [] } = useDepartments();
  const createDepartment = useCreateDepartment();
  const { data: locations = [] } = useLocations();
  const createLocation = useCreateLocation();
  const { data: directory = [] } = useDirectory();
  const createRequisition = useCreateJobRequisition();
  const approveRequisition = useApproveJobRequisition();
  const rejectRequisition = useRejectJobRequisition();
  const deleteRequisitionMutation = useDeleteJobRequisition();

  const { data: candidates = [] } = useCandidates();
  const createCandidate = useCreateCandidate();
  const updateCandidateStatus = useUpdateCandidateStatus();
  const sendCandidateMessage = useSendCandidateMessage();
  const { data: interviews = [] } = useInterviews();
  const scheduleInterview = useScheduleInterview();
  const submitScorecard = useSubmitScorecard();
  const { data: offers = [] } = useOffers();
  const createOffer = useCreateOffer();
  const sendOffer = useSendOffer();
  const respondToOffer = useRespondToOffer();

  // The candidate list only carries base fields — timeline/interviews/scorecards
  // are joined server-side per candidate, so hydrate the full record once one
  // is selected. `candidateDetail` falls back to the lightweight list row
  // while this is in flight so the header renders immediately.
  const { data: fullSelectedCandidate } = useCandidate(selectedCandidate?.id ?? null);
  const candidateDetail: Candidate | null = selectedCandidate
    ? { ...selectedCandidate, ...(fullSelectedCandidate || {}) }
    : null;
  const { data: recruitmentReport } = useRecruitmentReport();

  const scorecardSummary = useMemo(() => {
    const entries = (candidateDetail?.interviews || []).flatMap((i: any) => i.scorecards || []);
    const avg = (key: "technical" | "communication" | "cultural") => {
      const vals = entries.map((s: any) => s[key]).filter((v: any) => v != null) as number[];
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    };
    const recCounts: Record<string, number> = {};
    for (const s of entries) {
      if (s.recommendation === "Hire" || s.recommendation === "Maybe" || s.recommendation === "No Hire") {
        recCounts[s.recommendation] = (recCounts[s.recommendation] || 0) + 1;
      }
    }
    const overallRecommendation =
      Object.entries(recCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    return {
      entries,
      count: entries.length,
      technical: avg("technical"),
      communication: avg("communication"),
      cultural: avg("cultural"),
      overallRecommendation,
    };
  }, [candidateDetail]);

  const candidatesById = useMemo(
    () => new Map(candidates.map((c: Candidate) => [c.id, c])),
    [candidates],
  );

  const todayIso = new Date().toISOString().slice(0, 10);

  const calendarDays = useMemo(() => {
    const year = calendarCursor.getFullYear();
    const month = calendarCursor.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday-first grid
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: { date: Date | null; iso: string | null; interviewCount: number }[] = [];
    for (let i = 0; i < startOffset; i++) days.push({ date: null, iso: null, interviewCount: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const interviewCount = interviews.filter((it: Interview) => it.dateTime?.slice(0, 10) === iso).length;
      days.push({ date, iso, interviewCount });
    }
    return days;
  }, [calendarCursor, interviews]);

  const interviewerConflicts = useMemo(() => {
    if (!scheduleForm.dateTime || scheduleForm.interviewerIds.length === 0) return [];
    const start = new Date(scheduleForm.dateTime).getTime();
    if (!Number.isFinite(start)) return [];
    const end = start + scheduleForm.durationMinutes * 60000;
    const conflicts: { name: string; time: string }[] = [];
    const seen = new Set<string>();
    for (const it of interviews) {
      if (it.status === "Cancelled" || !it.dateTime) continue;
      const itStart = new Date(it.dateTime).getTime();
      const itEnd = itStart + (it.durationMinutes || 60) * 60000;
      if (start >= itEnd || end <= itStart) continue;
      for (const iid of it.interviewerIds || []) {
        if (!scheduleForm.interviewerIds.includes(iid)) continue;
        const person = directory.find((d: any) => d.id === iid);
        const time = new Date(it.dateTime).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
        const key = `${iid}-${it.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        conflicts.push({ name: person?.name || "An interviewer", time });
      }
    }
    return conflicts;
  }, [scheduleForm.dateTime, scheduleForm.durationMinutes, scheduleForm.interviewerIds, interviews, directory]);

  const timeSlotOptions = useMemo(() => {
    const slots = ["09:00", "11:00", "14:00", "16:00"];
    const day = scheduleForm.dateTime ? scheduleForm.dateTime.slice(0, 10) : null;
    if (!day) return [];
    return slots.map((time) => {
      const start = new Date(`${day}T${time}`).getTime();
      const end = start + scheduleForm.durationMinutes * 60000;
      const busy = interviews.some((it: Interview) => {
        if (it.status === "Cancelled" || !it.dateTime) return false;
        if (!(it.interviewerIds || []).some((id) => scheduleForm.interviewerIds.includes(id))) return false;
        const itStart = new Date(it.dateTime).getTime();
        const itEnd = itStart + (it.durationMinutes || 60) * 60000;
        return start < itEnd && end > itStart;
      });
      const label = new Date(`${day}T${time}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      return { time, label, busy };
    });
  }, [scheduleForm.dateTime, scheduleForm.durationMinutes, scheduleForm.interviewerIds, interviews]);

  const calendarPanelInterviews = useMemo(() => {
    if (selectedCalendarDay) {
      return interviews
        .filter((it: Interview) => it.dateTime?.slice(0, 10) === selectedCalendarDay)
        .sort((a: Interview, b: Interview) => (a.dateTime || "").localeCompare(b.dateTime || ""));
    }
    return interviews
      .filter((it: Interview) => it.status === "Scheduled")
      .sort((a: Interview, b: Interview) => (a.dateTime || "").localeCompare(b.dateTime || ""))
      .slice(0, 5);
  }, [interviews, selectedCalendarDay]);

  const dashboardStats = useMemo(() => {
    const now = new Date();
    const openReqs = requisitions.filter((r) => r.status === "Open");
    const urgentOpen = openReqs.filter((r) => r.priority === "High").length;

    const appliedThisMonth = candidates.filter((c: Candidate) => {
      if (!c.appliedDate) return false;
      const d = new Date(c.appliedDate);
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth()
      );
    }).length;

    const todayStr = now.toISOString().slice(0, 10);
    const interviewsToday = interviews.filter(
      (i: Interview) => i.dateTime?.slice(0, 10) === todayStr,
    ).length;

    const pendingOffers = offers.filter((o: any) => o.status === "sent");
    const expiringSoon = pendingOffers.filter((o: any) => {
      if (!o.expiryDate) return false;
      const daysLeft =
        (new Date(o.expiryDate).getTime() - now.getTime()) / 86400000;
      return daysLeft >= 0 && daysLeft <= 7;
    }).length;

    const hiredCount = candidates.filter(
      (c: Candidate) => c.status === "hired",
    ).length;
    const conversionRate = candidates.length
      ? Math.round((hiredCount / candidates.length) * 100)
      : 0;

    return {
      openPositions: openReqs.length,
      urgentOpen,
      totalApplicants: candidates.length,
      appliedThisMonth,
      interviewsTotal: interviews.length,
      interviewsToday,
      offersPending: pendingOffers.length,
      expiringSoon,
      hiredCount,
      conversionRate,
    };
  }, [requisitions, candidates, interviews, offers]);

  const funnelData = useMemo(() => {
    const stages: { key: Candidate["status"]; name: string; fill: string }[] = [
      { key: "applied", name: "Applied", fill: CHART.primary },
      { key: "screening", name: "Screening", fill: CHART.primary },
      { key: "interview", name: "Interview", fill: CHART.warning },
      { key: "offer", name: "Offer", fill: CHART.positive },
      { key: "hired", name: "Hired", fill: CHART.primary },
    ];
    return stages.map((s) => ({
      name: s.name,
      fill: s.fill,
      value: candidates.filter((c: Candidate) => c.status === s.key).length,
    }));
  }, [candidates]);

  const sourceData = useMemo(() => {
    const total = candidates.length;
    if (!total) return [];
    const counts = candidates.reduce((acc: Record<string, number>, c: Candidate) => {
      acc[c.source] = (acc[c.source] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, count]) => ({
      name,
      value: Math.round(((count as number) / total) * 100),
    }));
  }, [candidates]);

  const openScheduleModal = () => {
    setScheduleForm({ ...emptyScheduleForm, candidateId: selectedCandidate?.id || "" });
    setScheduleFormError(null);
    setScheduleStep(1);
    setInviteEmailSubject("");
    setInviteEmailBody("");
    setShowScheduleModal(true);
  };

  const buildDefaultInviteEmail = (kind: "Standard Invite" | "Technical Prep" | "Casual Chat" = "Standard Invite") => {
    const candidate = candidates.find((c: Candidate) => c.id === scheduleForm.candidateId);
    const firstName = candidate?.name?.split(" ")[0] || "there";
    const roleTitle = currentJob?.title || "the role";
    const when = scheduleForm.dateTime
      ? new Date(scheduleForm.dateTime).toLocaleString("en-NG", { dateStyle: "full", timeStyle: "short" })
      : "a time we'll confirm shortly";
    const where = scheduleForm.meetingLink ? `\n\nDetails: ${scheduleForm.meetingLink}` : "";
    const intros: Record<string, string> = {
      "Standard Invite": `We'd like to schedule a ${scheduleForm.stage} interview with you for ${roleTitle} on ${when}.`,
      "Technical Prep": `Ahead of your ${scheduleForm.stage} interview for ${roleTitle} on ${when}, please come ready to walk through your recent work — no need to prepare slides.`,
      "Casual Chat": `Let's find some time to chat about ${roleTitle}. We've set up a relaxed ${scheduleForm.stage.toLowerCase()} conversation for ${when}.`,
    };
    setInviteEmailSubject(`Interview Invitation: ${roleTitle}`);
    setInviteEmailBody(`Hi ${firstName},\n\n${intros[kind]}${where}\n\nLooking forward to speaking with you.`);
  };

  const handleSendInvites = () => {
    if (!scheduleForm.candidateId) {
      setScheduleFormError("Pick a candidate for this interview.");
      return;
    }
    if (!scheduleForm.dateTime) {
      setScheduleFormError("Pick a date & time.");
      return;
    }
    setScheduleFormError(null);
    scheduleInterview.mutate(
      { ...scheduleForm, emailSubject: inviteEmailSubject, emailBody: inviteEmailBody },
      {
        onSuccess: () => setShowScheduleModal(false),
        onError: (err: any) => setScheduleFormError(err.message || "Failed to schedule interview."),
      },
    );
  };

  useEffect(() => {
    if (scheduleStep === 5 && !inviteEmailSubject && !inviteEmailBody) {
      buildDefaultInviteEmail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleStep]);

  const openOfferModal = () => {
    setOfferForm({
      ...emptyOfferForm,
      candidateId: selectedCandidate?.id || "",
      title: selectedCandidate?.currentTitle || "",
    });
    setOfferFormError(null);
    setOfferStep(1);
    setShowOfferModal(true);
  };

  const handleSendOffer = () => {
    if (!offerForm.candidateId || !offerForm.title.trim() || !offerForm.salary) {
      setOfferFormError("Candidate, title and salary are required.");
      return;
    }
    setOfferFormError(null);
    createOffer.mutate(
      {
        candidateId: offerForm.candidateId,
        title: offerForm.title.trim(),
        department: offerForm.department || undefined,
        salary: Number(String(offerForm.salary).replace(/[^\d.]/g, "")),
        startDate: offerForm.startDate || undefined,
        expiryDate: offerForm.expiryDate || undefined,
      },
      {
        onSuccess: (created: any) => {
          sendOffer.mutate(created.id, {
            onSuccess: () => setShowOfferModal(false),
            onError: (err: any) => setOfferFormError(err.message || "Offer created but failed to send."),
          });
        },
        onError: (err: any) => setOfferFormError(err.message || "Failed to create offer."),
      },
    );
  };

  const handleSubmitRequisition = () => {
    if (!reqForm.title.trim() || !reqForm.department || !reqForm.location) {
      setReqFormError("Job title, department and location are required.");
      return;
    }
    setReqFormError(null);

    const budgetRange =
      reqForm.salaryMin || reqForm.salaryMax
        ? `₦${Number(reqForm.salaryMin || 0).toLocaleString()} - ₦${Number(reqForm.salaryMax || 0).toLocaleString()}`
        : undefined;

    createRequisition.mutate(
      {
        title: reqForm.title.trim(),
        department: reqForm.department,
        location: reqForm.location,
        employmentType: reqForm.employmentType as JobRequisition["employmentType"],
        priority: reqForm.priority,
        targetHireDate: reqForm.targetHireDate || undefined,
        justification: reqForm.justification.trim() || undefined,
        budgetRange,
        isPubliclyListed: reqChannels.includes("Career Page"),
        channels: reqChannels,
      },
      {
        onSuccess: () => {
          setShowJobPostingModal(false);
          setReqForm(emptyReqForm);
          setShowAddDept(false);
          setShowAddLoc(false);
          setReqChannels(["Career Page"]);
        },
        onError: (err: any) => setReqFormError(err.message || "Failed to submit requisition."),
      },
    );
  };

  const handleAddDepartment = () => {
    if (!newDeptName.trim()) return;
    createDepartment.mutate(
      { name: newDeptName.trim() },
      {
        onSuccess: (created: any) => {
          setReqForm((f) => ({ ...f, department: created?.name || newDeptName.trim() }));
          setNewDeptName("");
          setShowAddDept(false);
        },
      },
    );
  };

  const handleAddLocation = () => {
    if (!newLocName.trim() || !newLocAddress.trim()) return;
    createLocation.mutate(
      { name: newLocName.trim(), address: newLocAddress.trim() },
      {
        onSuccess: (created: any) => {
          setReqForm((f) => ({ ...f, location: created?.name || newLocName.trim() }));
          setNewLocName("");
          setNewLocAddress("");
          setShowAddLoc(false);
        },
      },
    );
  };

  const candidateStageOrder = ["applied", "screening", "interview", "offer", "hired"] as const;

  const advanceCandidateStage = (candidate: Candidate) => {
    const idx = candidateStageOrder.indexOf(candidate.status as any);
    const next = candidateStageOrder[idx + 1];
    if (next) updateCandidateStatus.mutate({ id: candidate.id, status: next });
  };

  const openAddCandidateModal = () => {
    setCandidateForm(emptyCandidateForm);
    setCandidateFormError(null);
    setShowAddCandidateModal(true);
  };

  const handleAddCandidate = () => {
    if (!candidateForm.name.trim() || !candidateForm.email.trim()) {
      setCandidateFormError("Name and email are required.");
      return;
    }
    setCandidateFormError(null);
    createCandidate.mutate(
      {
        name: candidateForm.name.trim(),
        email: candidateForm.email.trim(),
        phone: candidateForm.phone.trim() || undefined,
        currentTitle: candidateForm.currentTitle.trim() || undefined,
        source: candidateForm.source,
        requisitionId: currentJob?.id || undefined,
      },
      {
        onSuccess: () => {
          setShowAddCandidateModal(false);
          setCandidateForm(emptyCandidateForm);
        },
        onError: (err: any) => setCandidateFormError(err.message || "Failed to add candidate."),
      },
    );
  };

  const handleSendMessage = () => {
    if (!candidateDetail) return;
    if (!messageSubject.trim() || !messageBody.trim()) {
      setMessageError("Subject and message are required.");
      return;
    }
    setMessageError(null);
    sendCandidateMessage.mutate(
      { id: candidateDetail.id, subject: messageSubject.trim(), body: messageBody.trim() },
      {
        onSuccess: () => {
          setMessageSubject("");
          setMessageBody("");
        },
        onError: (err: any) => setMessageError(err.message || "Failed to send message."),
      },
    );
  };

  const handleSubmitScorecard = (interviewId: string) => {
    submitScorecard.mutate(
      { interviewId, ...scorecardForm },
      {
        onSuccess: () => {
          setScoringInterviewId(null);
          setScorecardForm(emptyScorecardForm);
        },
      },
    );
  };

  const teamMembers = directory.slice(0, 3);
  const filteredTeamMembers = useMemo(
    () =>
      directory
        .filter((m: any) => m.name.toLowerCase().includes(teamSearchQuery.toLowerCase()))
        .slice(0, 9),
    [directory, teamSearchQuery],
  );
  const currentJob = requisitions.find((r) => r.id === activeJobId) || requisitions[0];

  const formatCurrency = (val: number | string) => {
    const num =
      typeof val === "string" ? parseFloat(val.replace(/[^\d.]/g, "")) : val;
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
    }).format(num);
  };

  const renderDashboard = () => (
    <div className="space-y-6 pb-12">
      {/* Metrics Cards */}
      <StatStrip
        items={[
          {
            label: "Open Positions",
            val: String(dashboardStats.openPositions),
            sub: `${dashboardStats.urgentOpen} Urgent`,
          },
          {
            label: "Total Applicants",
            val: String(dashboardStats.totalApplicants),
            sub:
              dashboardStats.appliedThisMonth > 0
                ? `+${dashboardStats.appliedThisMonth} this mo`
                : "No new applicants",
          },
          {
            label: "Interviews",
            val: String(dashboardStats.interviewsTotal),
            sub: `Today: ${dashboardStats.interviewsToday}`,
          },
          {
            label: "Offers Pending",
            val: String(dashboardStats.offersPending),
            sub:
              dashboardStats.expiringSoon > 0
                ? `${dashboardStats.expiringSoon} Expiring`
                : "None expiring",
          },
          {
            label: "Time to Hire",
            val:
              recruitmentReport?.summary?.avgTimeToFill != null
                ? `${recruitmentReport.summary.avgTimeToFill}d`
                : "—",
            sub:
              recruitmentReport?.summary?.avgDaysOpen != null
                ? `Open Avg: ${recruitmentReport.summary.avgDaysOpen}d`
                : "—",
          },
          {
            label: "Conv. Rate",
            val: `${dashboardStats.conversionRate}%`,
            sub: `${dashboardStats.hiredCount} Hired`,
          },
        ].map((s) => ({ label: s.label, value: s.val, hint: s.sub }))}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Analytics Funnel */}
        <section className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Candidates by stage
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                Where candidates are now.
              </p>
            </div>
            
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={funnelData}
                layout="vertical"
                margin={{ left: 40, right: 40 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke={CHART.grid}
                />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={axisTick}
                />
                <Tooltip
                  cursor={{ fill: "#f8fafc" }}
                  contentStyle={tooltipStyle}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                  {funnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Source Breakdown */}
        <section className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 mb-6">
            Where candidates come from
          </h3>
          {sourceData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center min-h-[250px] text-center">
              <p className="text-xs font-medium text-slate-400">
                No candidates yet
              </p>
            </div>
          ) : (
            <div className="flex-1 min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {sourceData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          CHART_SERIES[index % CHART_SERIES.length]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="space-y-4 mt-6">
            {sourceData.map((s, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: CHART_SERIES[i % CHART_SERIES.length],
                    }}
                  />
                  <span className="text-xs font-medium text-slate-500">
                    {s.name}
                  </span>
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  {s.value}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );

  const [reqFilters, setReqFilters] = useState({
    dept: "All",
    loc: "All",
    prio: "All",
  });

  const filteredRequisitions = requisitions.filter((req) => {
    return (
      (reqFilters.dept === "All" || req.department === reqFilters.dept) &&
      (reqFilters.loc === "All" || req.location === reqFilters.loc) &&
      (reqFilters.prio === "All" || req.priority === reqFilters.prio)
    );
  });

  const renderRequisitions = () => (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-lg transition-all ${viewMode === "grid" ? "bg-indigo-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-2 rounded-lg transition-all ${viewMode === "list" ? "bg-indigo-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}
          >
            <List size={16} />
          </button>
          <button
            onClick={() => setViewMode("kanban")}
            className={`p-2 rounded-lg transition-all ${viewMode === "kanban" ? "bg-indigo-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}
          >
            <LayoutTemplate size={16} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-600 transition-colors"
              size={16}
            />
            <input
              type="text"
              placeholder="Search REQs..."
              className="field pl-12 w-48"
            />
          </div>

          <select
            value={reqFilters.dept}
            onChange={(e) =>
              setReqFilters({ ...reqFilters, dept: e.target.value })
            }
            className="field pr-12 w-auto"
            style={{ backgroundImage: "none" }}
          >
            <option value="All">All Depts</option>
            {departments.map((d: any) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={reqFilters.prio}
            onChange={(e) =>
              setReqFilters({ ...reqFilters, prio: e.target.value })
            }
            className="field pr-12 w-auto"
          >
            <option value="All">All Priority</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {canManageRequisitions && (
            <button
              onClick={() => setShowJobPostingModal(true)}
              className="btn btn-primary"
            >
              <FilePlus size={16} />{" "}
              <span className="hidden sm:inline">New Req</span>
            </button>
          )}
        </div>
      </div>

      {requisitionsLoading ? (
        <div className="p-6 text-center bg-white rounded-xl border border-dashed border-slate-200">
          <p className="text-xs font-medium text-slate-500">
            Loading requisitions…
          </p>
        </div>
      ) : viewMode === "kanban" ? (
        <div className="flex gap-6 overflow-x-auto pb-6 scrollbar-hide px-2">
          {["Pending Approval", "Open", "On Hold", "Filled", "Cancelled", "Rejected"].map((status) => {
            const statusColor =
              status === "Open"
                ? "emerald"
                : status === "On Hold"
                  ? "amber"
                  : status === "Filled"
                    ? "indigo"
                    : status === "Pending Approval"
                      ? "sky"
                      : status === "Rejected"
                        ? "rose"
                        : "slate";
            const items = filteredRequisitions.filter(
              (r) => r.status === status,
            );

            return (
              <div key={status} className="shrink-0 w-80 flex flex-col gap-6">
                <div className="flex justify-between items-center px-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full bg-${statusColor}-500`}
                    />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {status}
                    </h3>
                  </div>
                  <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-semibold">
                    {items.length}
                  </span>
                </div>

                <div className="flex-1 space-y-4 min-h-[500px] p-2 bg-slate-50/50 rounded-xl border-2 border-dashed border-slate-200">
                  {items.map((req) => (
                    <motion.div
                      layoutId={req.id}
                      key={req.id}
                      className="bg-white p-6 rounded-xl border border-slate-200 group hover:border-indigo-400 transition-all relative overflow-hidden"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <span
                          className={`px-2 py-1 rounded-lg text-xs font-medium ${req.priority === "High" ? "bg-rose-50 text-rose-600" : "bg-slate-50 text-slate-500"}`}
                        >
                          {humanize(req.priority)}
                        </span>
                        <button
                          onClick={() => {
                            setActiveJobId(req.id);
                            setActiveTab("pipeline");
                          }}
                          className="text-slate-400 hover:text-indigo-600"
                          title="View pipeline"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 mb-1">
                        {req.title}
                      </h4>
                      <p className="text-xs font-medium text-slate-500 mb-6">
                        {req.department}
                      </p>

                      <div className="flex items-center gap-2 mb-6">
                        <div className="flex -space-x-2">
                          {[1, 2, 3].map((i) => (
                            <div
                              key={i}
                              className="w-6 h-6 rounded-full bg-slate-100 border-2 border-white"
                            />
                          ))}
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          +{" "}
                          {req.applicantsByStage.applied +
                            req.applicantsByStage.screening +
                            req.applicantsByStage.interview}{" "}
                          Candidates
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                        <div className="flex items-center gap-2">
                          <Avatar name={req.hiringManager || "Hiring Manager"} src={req.managerAvatar} size="sm" />
                          <span className="text-xs font-semibold text-slate-500">
                            {req.hiringManager.split(" ")[0]}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-semibold ${req.daysOpen > 30 ? "text-rose-600" : "text-emerald-700"}`}
                        >
                          {req.daysOpen}d
                        </span>
                      </div>

                      {status === "Pending Approval" && canManageRequisitions && (
                        <div className="flex gap-2 mt-4 pt-4 border-t border-slate-200">
                          <button
                            disabled={rejectRequisition.isPending}
                            onClick={() => {
                              const reason = window.prompt("Reason for rejecting this requisition? (optional)") || undefined;
                              rejectRequisition.mutate({ id: req.id, reason });
                            }}
                            className="btn btn-secondary flex-1"
                          >
                            Reject
                          </button>
                          <button
                            disabled={approveRequisition.isPending}
                            onClick={() => approveRequisition.mutate(req.id)}
                            className="btn btn-primary flex-1"
                          >
                            Approve
                          </button>
                        </div>
                      )}

                      {req.status === "Rejected" && req.rejectionReason && (
                        <p className="mt-4 pt-4 border-t border-slate-200 text-xs font-medium text-rose-600">
                          "{req.rejectionReason}"
                        </p>
                      )}
                    </motion.div>
                  ))}
                  {items.length === 0 && (
                    <p className="text-center text-xs font-medium text-slate-400 py-6">
                      Nothing here
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRequisitions.map((req) => (
            <motion.div
              key={req.id}
              layout
              className="bg-white rounded-xl p-6 border border-slate-200 relative group overflow-hidden"
            >
              <div className="flex justify-between items-start mb-6">
                <span
                  className={`px-4 py-2 rounded-lg text-xs font-medium ${
                    req.priority === "High"
                      ? "bg-rose-50 text-rose-600"
                      : "bg-slate-50 text-slate-500"
                  }`}
                >
                  {humanize(req.priority)} Priority
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-medium ${
                      req.status === "Open"
                        ? "text-emerald-700"
                        : req.status === "Pending Approval"
                          ? "text-indigo-600"
                          : req.status === "Rejected"
                            ? "text-rose-600"
                            : "text-amber-700"
                    }`}
                  >
                    {humanize(req.status)}
                  </span>
                  <button
                    onClick={() => {
                      setActiveJobId(req.id);
                      setActiveTab("pipeline");
                    }}
                    className="btn btn-ghost btn-icon btn-sm"
                    title="View pipeline"
                  >
                    <MoreHorizontal size={20} />
                  </button>
                </div>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                {req.title}
              </h3>
              <p className="text-xs font-medium text-slate-500 mb-6">
                {req.department} • {req.location}
              </p>

              {/* Pipeline Breakdown */}
              <div className="grid grid-cols-5 gap-2 mb-6">
                {[
                  { l: "App", v: req.applicantsByStage.applied, c: "indigo" },
                  { l: "Scr", v: req.applicantsByStage.screening, c: "sky" },
                  { l: "Int", v: req.applicantsByStage.interview, c: "amber" },
                  { l: "Off", v: req.applicantsByStage.offer, c: "emerald" },
                  { l: "Hir", v: req.applicantsByStage.hired, c: "violet" },
                ].map((s, i) => (
                  <div
                    key={i}
                    className={`py-4 bg-${s.c}-50 rounded-lg text-center border border-${s.c}-100/50`}
                  >
                    <p className="text-xs font-medium text-slate-500 mb-1">
                      {s.l}
                    </p>
                    <p className={`text-base font-semibold text-${s.c}-600`}>
                      {s.v}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar name={req.hiringManager || "Hiring Manager"} src={req.managerAvatar} size="sm" />
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white" />
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    HM: {req.hiringManager}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-medium ${req.daysOpen > 45 ? "text-rose-600" : "text-slate-500"}`}
                  >
                    {req.daysOpen}d Open
                  </span>
                  <button
                    onClick={() => {
                      setActiveJobId(req.id);
                      setActiveTab("pipeline");
                    }}
                    className="btn btn-primary btn-icon"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {req.status === "Pending Approval" && canManageRequisitions && (
                <div className="flex gap-3 mt-6 pt-6 border-t border-slate-200">
                  <button
                    disabled={rejectRequisition.isPending}
                    onClick={() => {
                      const reason = window.prompt("Reason for rejecting this requisition? (optional)") || undefined;
                      rejectRequisition.mutate({ id: req.id, reason });
                    }}
                    className="btn btn-secondary flex-1"
                  >
                    Reject
                  </button>
                  <button
                    disabled={approveRequisition.isPending}
                    onClick={() => approveRequisition.mutate(req.id)}
                    className="btn btn-primary flex-1"
                  >
                    Approve
                  </button>
                </div>
              )}
              {req.status === "Rejected" && req.rejectionReason && (
                <p className="mt-6 pt-6 border-t border-slate-200 text-xs font-medium text-rose-600">
                  "{req.rejectionReason}"
                </p>
              )}
            </motion.div>
          ))}
          {filteredRequisitions.length === 0 && (
            <div className="col-span-full p-6 text-center bg-white rounded-xl border border-dashed border-slate-200">
              <Briefcase className="mx-auto w-14 h-14 text-slate-400 mb-4" />
              <h4 className="text-slate-500 font-semibold text-sm">
                No requisitions yet
              </h4>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 text-xs font-medium text-slate-500 border-b">
              <tr>
                <th className="px-6 py-3 w-12">
                  <div className="w-4 h-4 border-2 border-slate-200 rounded-sm" />
                </th>
                <th className="px-6 py-3">Requisition Info</th>
                <th className="px-6 py-3">Manager</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-center">Pipeline (Total)</th>
                <th className="px-6 py-3">Priority</th>
                <th className="px-6 py-3">Time Open</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRequisitions.map((req) => (
                <tr
                  key={req.id}
                  className="group hover:bg-slate-50/30 transition-all"
                >
                  <td className="px-6 py-3">
                    <div className="w-4 h-4 border-2 border-slate-200 rounded-sm group-hover:border-indigo-400" />
                  </td>
                  <td className="px-6 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {req.title}
                      </p>
                      <p className="text-xs text-slate-500 font-medium">
                        {req.id} • {req.location}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={req.hiringManager || "Hiring Manager"} src={req.managerAvatar} size="sm" />
                      <span className="text-xs font-medium text-slate-700">
                        {req.hiringManager}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        req.status === "Open"
                          ? "bg-emerald-50 text-emerald-700"
                          : req.status === "Pending Approval"
                            ? "bg-indigo-50 text-indigo-600"
                            : req.status === "Rejected"
                              ? "bg-rose-50 text-rose-600"
                              : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {humanize(req.status)}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <span className="text-sm font-semibold text-indigo-600">
                        {req.applicantsByStage.applied +
                          req.applicantsByStage.screening +
                          req.applicantsByStage.interview +
                          req.applicantsByStage.offer}
                      </span>
                      <Users size={16} className="text-slate-400" />
                    </div>
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${req.priority === "High" ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-500"}`}
                    >
                      {humanize(req.priority)}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${req.daysOpen > 30 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700"}`}
                    >
                      {req.daysOpen} Days
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      {req.status === "Pending Approval" && canManageRequisitions && (
                        <>
                          <button
                            disabled={rejectRequisition.isPending}
                            onClick={() => {
                              const reason = window.prompt("Reason for rejecting this requisition? (optional)") || undefined;
                              rejectRequisition.mutate({ id: req.id, reason });
                            }}
                            className="btn btn-danger-quiet"
                          >
                            Reject
                          </button>
                          <button
                            disabled={approveRequisition.isPending}
                            onClick={() => approveRequisition.mutate(req.id)}
                            className="btn btn-primary"
                          >
                            Approve
                          </button>
                        </>
                      )}
                      {canManageRequisitions && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete requisition "${req.title}"? This can't be undone.`)) {
                              deleteRequisitionMutation.mutate(req.id);
                            }
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setActiveJobId(req.id);
                          setActiveTab("pipeline");
                        }}
                        className="btn btn-ghost btn-icon btn-sm"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRequisitions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-xs font-medium text-slate-400">
                    No requisitions yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderPipeline = () => {
    const columns = [
      { id: "applied", label: "New Apps", color: "indigo" },
      { id: "screening", label: "Screening", color: "sky" },
      { id: "interview", label: "Interview", color: "amber" },
      { id: "offer", label: "Offer", color: "emerald" },
      { id: "hired", label: "Hired", color: "violet" },
      { id: "rejected", label: "Rejected", color: "rose" },
    ];

    return (
      <div className="space-y-6 pb-12 overflow-x-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center gap-6">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
              <Briefcase size={24} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">
                Active Pipeline
              </p>
              <div className="flex items-center gap-3">
                <select
                  value={currentJob?.id || ""}
                  onChange={(e) => setActiveJobId(e.target.value)}
                  className="text-2xl font-semibold text-slate-900 bg-transparent border-none p-0 cursor-pointer"
                >
                  {requisitions.map((r) => (
                    <option key={r.id} value={r.id} className="text-sm font-medium">
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex -space-x-3">
              {teamMembers.map((m) => (
                <Avatar key={m.id} name={m.name} src={m.avatar} />
              ))}
              {directory.length > teamMembers.length && (
                <div className="w-10 h-10 bg-indigo-600 rounded-lg border-4 border-white flex items-center justify-center text-white text-xs font-semibold">
                  +{directory.length - teamMembers.length}
                </div>
              )}
            </div>
          </div>
        </div>

        {(() => {
          const pipelineCandidates = currentJob?.id
            ? candidates.filter((c: Candidate) => c.requisitionId === currentJob.id)
            : candidates;
          return (
            <div className="flex gap-6 overflow-x-auto pb-6 scrollbar-hide px-2">
              {columns.map((col) => (
                <div key={col.id} className="shrink-0 w-80 flex flex-col gap-6">
                  <div className="flex justify-between items-center px-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full bg-${col.color}-500`}
                      />
                      <h3 className="text-sm font-semibold text-slate-900">
                        {col.label}
                      </h3>
                    </div>
                    <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-semibold">
                      {pipelineCandidates.filter((c: Candidate) => c.status === col.id).length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-4 min-h-[600px] p-2 bg-slate-50/50 rounded-xl border-2 border-dashed border-slate-200">
                    {pipelineCandidates
                      .filter((c: Candidate) => c.status === col.id)
                      .map((cand: Candidate) => (
                  <motion.div
                    key={cand.id}
                    layoutId={cand.id}
                    drag
                    dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                    dragElastic={0.2}
                    onDragEnd={(e, info) => {
                      const idx = columns.findIndex((c2) => c2.id === col.id);
                      const nextCol =
                        info.offset.x > 100
                          ? columns[idx + 1]
                          : info.offset.x < -100
                            ? columns[idx - 1]
                            : null;
                      if (nextCol) {
                        updateCandidateStatus.mutate({ id: cand.id, status: nextCol.id });
                      }
                    }}
                    whileHover={{
                      scale: 1.02,
                      y: -4,
                      boxShadow:
                        "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
                      zIndex: 10,
                    }}
                    whileDrag={{
                      scale: 1.1,
                      zIndex: 50,
                      cursor: "grabbing",
                      boxShadow: "0 25px 50px -12px rgb(0 0 0 / 0.25)",
                    }}
                    onClick={() => setSelectedCandidate(cand)}
                    className="bg-white p-6 rounded-xl border border-slate-200 cursor-grab active:cursor-grabbing group hover:border-indigo-400 transition-all relative overflow-hidden"
                  >
                    <div
                      className={`absolute top-0 right-0 w-12 h-12 bg-${col.color}-50 rounded-bl-xl -mr-6 -mt-6 transition-transform`}
                    />
                    <div className="flex items-center gap-4 mb-6">
                      <div className="relative">
                        <Avatar name={cand.name} src={cand.avatar} />
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-lg flex items-center justify-center">
                          <Star
                            size={16}
                            fill={CHART.warning}
                            className="text-amber-700"
                          />
                        </div>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors pointer-events-none">
                          {cand.name}
                        </h4>
                        <p className="text-xs text-slate-500 font-medium mt-1 pointer-events-none">
                          {daysAgoLabel(cand.appliedDate)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4 pointer-events-none">
                      <p className="text-xs font-medium text-slate-600 truncate">
                        {cand.currentTitle}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {cand.skills.slice(0, 3).map((s) => (
                          <span
                            key={s}
                            className="px-2 py-1 bg-slate-50 text-slate-500 text-xs font-medium rounded-sm"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-200">
                      <div className="flex items-center gap-2 pointer-events-none">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${(cand.experienceYears || 0) > 5 ? "bg-indigo-500" : "bg-slate-300"}`}
                        />
                        <span className="text-xs font-medium text-slate-500">
                          {cand.source}
                        </span>
                      </div>
                      <div
                        className="flex gap-1 relative z-10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => {
                            window.location.href = `mailto:${cand.email}`;
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                          title={`Email ${cand.name}`}
                        >
                          <Mail size={16} />
                        </button>
                        <button
                          onClick={() => advanceCandidateStage(cand)}
                          disabled={cand.status === "hired" || cand.status === "rejected"}
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Advance to next stage"
                        >
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
                {col.id === "applied" && (
                  <button
                    onClick={openAddCandidateModal}
                    className="w-full py-6 border-2 border-dashed border-slate-200 text-slate-400 hover:border-indigo-200 hover:text-indigo-600 rounded-xl font-medium text-xs transition-all flex flex-col items-center justify-center gap-2 group"
                  >
                    <Plus
                      size={20}
                      className="transition-transform"
                    />
                    Add Candidate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        );
      })()}
      </div>
    );
  };

  const renderOffers = () => (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Offer Ledger
          </h2>
          <p className="text-sm text-slate-500 font-medium">
            Tracking extensions, negotiations, and formal sign-offs.
          </p>
        </div>
        <button
          onClick={openOfferModal}
          className="btn btn-primary"
        >
          <Plus size={16} /> Generate Offer Letter
        </button>
      </div>

      {offers.length === 0 ? (
        <div className="py-12 text-center text-slate-500 font-medium text-sm">
          No offers yet. Move a candidate to the pipeline and generate one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((offer: any) => {
            const candidate = candidatesById.get(offer.candidateId);
            const color =
              offer.status === "accepted" ? "emerald" : offer.status === "declined" || offer.status === "rescinded" ? "rose" : "amber";
            return (
              <motion.div
                key={offer.id}
                className="bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden group"
              >
                <div
                  className={`absolute top-0 right-0 w-16 h-16 bg-${color}-50 rounded-full -mr-6 -mt-6 transition-transform`}
                />
                <div className="flex justify-between items-start mb-6">
                  <div className="w-14 h-14 bg-slate-50 rounded-lg flex items-center justify-center">
                    <Zap size={24} className={`text-${color}-500`} fill="currentColor" />
                  </div>
                  <span
                    className={`px-4 py-2 rounded-lg text-xs font-medium border ${
                      offer.status === "accepted"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                    }`}
                  >
                    {humanize(offer.status)}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 mb-1">{candidate?.name || "Unknown candidate"}</h3>
                <p className="text-xs font-medium text-indigo-600 mb-6">{offer.title}</p>
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-xs font-medium">
                    <span className="text-slate-500">Annual Package</span>
                    <span className="text-slate-900">{formatCurrency(offer.salary)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-medium">
                    <span className="text-slate-500">Expires</span>
                    <span className="font-semibold text-slate-900">{offer.expiryDate || "—"}</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-6">
                  {offer.status === "sent" ? (
                    <>
                      <button
                        onClick={() => respondToOffer.mutate({ id: offer.id, decision: "accepted" })}
                        className="btn btn-secondary flex-1"
                      >
                        Mark Accepted
                      </button>
                      <button
                        onClick={() => respondToOffer.mutate({ id: offer.id, decision: "declined" })}
                        className="btn btn-secondary flex-1"
                      >
                        Mark Declined
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => candidate && setSelectedCandidate(candidate)}
                      className="btn btn-secondary flex-1"
                    >
                      View Candidate
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Recruiter Master Header */}
      <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
        <div className="flex items-center gap-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">
              Recruitment
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {dashboardStats.totalApplicants > 0
                ? `${dashboardStats.totalApplicants} applicants, ${dashboardStats.hiredCount} hired`
                : "No applicants yet."}
            </p>
          </div>
        </div>

        <div className="tabs">
          {[
            {
              id: "dashboard",
              name: "Overview",
              icon: <LayoutPanelLeft size={16} />,
            },
            {
              id: "requisitions",
              name: "Open positions",
              icon: <Briefcase size={16} />,
            },
            { id: "pipeline", name: "Pipeline", icon: <LayoutGrid size={16} /> },
            {
              id: "interviews",
              name: "Interviews",
              icon: <Calendar size={16} />,
            },
            { id: "offers", name: "Offers", icon: <Award size={16} /> },
            {
              id: "analytics",
              name: "Analytics",
              icon: <TrendingUp size={16} />,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`tab ${activeTab === tab.id ? "tab-active" : ""}`}
            >
              {tab.icon} {tab.name}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.4 }}
        >
          {activeTab === "dashboard" && renderDashboard()}
          {activeTab === "requisitions" && renderRequisitions()}
          {activeTab === "pipeline" && renderPipeline()}
          {activeTab === "offers" && renderOffers()}
          {activeTab === "analytics" && <RecruitmentAnalyticsBody />}
          {activeTab === "interviews" && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3 bg-white p-6 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base font-semibold text-slate-900">
                    Global Interview Calendar
                  </h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCalendarCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                      className="btn btn-ghost btn-icon btn-sm"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <span className="px-6 py-3 bg-slate-900 text-white rounded-lg font-medium text-xs">
                      {calendarCursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </span>
                    <button
                      onClick={() => setCalendarCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                      className="btn btn-ghost btn-icon btn-sm"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-4">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                    (d) => (
                      <div
                        key={d}
                        className="text-center text-xs font-medium text-slate-400 pb-4"
                      >
                        {d}
                      </div>
                    ),
                  )}
                  {calendarDays.map((day, i) => {
                    const isToday = day.iso === todayIso;
                    const isSelected = day.iso && day.iso === selectedCalendarDay;
                    return (
                      <div
                        key={i}
                        onClick={() => day.iso && setSelectedCalendarDay(isSelected ? null : day.iso)}
                        className={`h-24 rounded-xl border flex flex-col p-3 transition-all relative group ${
                          !day.iso
                            ? "border-transparent"
                            : isSelected
                              ? "border-indigo-600 bg-indigo-50 ring-4 ring-indigo-500/10 cursor-pointer"
                              : isToday
                                ? "border-indigo-600 bg-indigo-50/20 ring-4 ring-indigo-500/5 cursor-pointer"
                                : "border-slate-200 hover:bg-slate-50 cursor-pointer"
                        }`}
                      >
                        {day.date && (
                          <>
                            <span className="text-xs font-semibold text-slate-500">
                              {day.date.getDate()}
                            </span>
                            {day.interviewCount > 0 && (
                              <div className="mt-auto space-y-1">
                                <div className="px-2 py-1 bg-indigo-600 text-white rounded-lg text-xs font-medium truncate">
                                  Interview ({day.interviewCount})
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-6">
                <section className="card p-6 relative text-slate-900">
                  <h4 className="text-base font-semibold mb-6 text-indigo-600 flex items-center gap-3">
                    <Video size={20} />{" "}
                    {selectedCalendarDay
                      ? new Date(selectedCalendarDay).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                      : "Upcoming Syncs"}
                  </h4>
                  <div className="space-y-6">
                    {calendarPanelInterviews.length === 0 && (
                      <p className="text-xs text-slate-500 font-medium">
                        {selectedCalendarDay ? "No interviews on this day." : "No interviews scheduled yet."}
                      </p>
                    )}
                    {calendarPanelInterviews.map((it: Interview) => (
                      <div
                        key={it.id}
                        className="p-6 bg-slate-50 border border-slate-200 rounded-xl group hover:bg-slate-50 transition-all cursor-pointer"
                        onClick={() => {
                          const c = candidatesById.get(it.candidateId);
                          if (c) setSelectedCandidate(c);
                        }}
                      >
                        <p className="text-xs font-medium text-indigo-600 mb-1">
                          {humanize(it.stage)} Round
                        </p>
                        <p className="text-sm font-semibold mb-6">
                          {candidatesById.get(it.candidateId)?.name || "Candidate"}
                        </p>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <Clock size={16} className="text-slate-500" />
                            <span className="text-xs font-medium text-slate-500">
                              {it.dateTime ? new Date(it.dateTime).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) : "TBD"}
                            </span>
                          </div>
                          <button className="btn btn-primary btn-icon">
                            <ArrowRight size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={openScheduleModal}
                    className="btn btn-primary w-full mt-6"
                  >
                    <Plus size={16} /> New Interview
                  </button>
                </section>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Candidate Detail Slide-over */}
      <AnimatePresence>
        {candidateDetail && (
          <div className="fixed inset-0 z-[150] overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCandidate(null)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 200 }}
              className="absolute right-0 top-0 h-full w-full max-w-4xl bg-white shadow-xl flex flex-col"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <Avatar name={candidateDetail.name} src={candidateDetail.avatar} size="lg" />
                    <div className="absolute -bottom-1 -right-1 w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-lg border-2 border-indigo-50 ring-4 ring-white">
                      <span className="text-xs font-semibold text-indigo-600">
                        {candidateDetail.rating}
                      </span>
                    </div>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">
                      {candidateDetail.name}
                    </h2>
                    <p className="text-sm font-medium text-indigo-600">
                      {candidateDetail.currentTitle} •{" "}
                      {candidateDetail.experienceYears || 0}y Experience
                    </p>
                    <div className="flex items-center gap-3 mt-4">
                      <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-medium">
                        {humanize(candidateDetail.status)}
                      </span>
                      <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium">
                        {candidateDetail.source}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  {candidateDetail.resumeFileKey && (
                    <button
                      onClick={() =>
                        downloadAuthenticatedBlob(
                          candidateResumeUrl(candidateDetail.id),
                          `${candidateDetail.name.replace(/\s+/g, "_")}_Resume`,
                        )
                      }
                      className="btn btn-ghost btn-icon btn-sm"
                      title="Download resume"
                    >
                      <Download size={20} />
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedCandidate(null)}
                    className="btn btn-ghost btn-icon btn-sm"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="px-6 border-b border-slate-200 flex gap-6 shrink-0">
                {[
                  {
                    id: "profile",
                    label: "Full Profile",
                    icon: <User size={16} />,
                  },
                  {
                    id: "evaluation",
                    label: "Evaluation",
                    icon: <Target size={16} />,
                  },
                  {
                    id: "interviews",
                    label: "Interviews",
                    icon: <Calendar size={16} />,
                  },
                  {
                    id: "timeline",
                    label: "Timeline",
                    icon: <History size={16} />,
                  },
                  {
                    id: "message",
                    label: "Comm Thread",
                    icon: <Mail size={16} />,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setCandidateDetailTab(tab.id as any)}
                    className={`py-6 text-xs font-medium relative flex items-center gap-2 transition-all ${candidateDetailTab === tab.id ? "text-indigo-600" : "text-slate-500 hover:text-slate-600"}`}
                  >
                    {tab.icon} {tab.label}
                    {candidateDetailTab === tab.id && (
                      <motion.div
                        layoutId="candTab"
                        className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-full"
                      />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={candidateDetailTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    {candidateDetailTab === "profile" && (
                      <div className="space-y-6">
                        <section className="grid grid-cols-2 gap-6">
                          <div className="space-y-6">
                            <h3 className="text-sm font-semibold text-slate-500">
                              Contact Information
                            </h3>
                            <div className="space-y-6">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-slate-50 text-slate-500 rounded-lg flex items-center justify-center">
                                  <Mail size={20} />
                                </div>
                                <span className="text-sm font-medium text-slate-700">
                                  {candidateDetail.email}
                                </span>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-slate-50 text-slate-500 rounded-lg flex items-center justify-center">
                                  <Phone size={20} />
                                </div>
                                <span className="text-sm font-medium text-slate-700">
                                  {candidateDetail.phone}
                                </span>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-slate-50 text-slate-500 rounded-lg flex items-center justify-center">
                                  <MapPin size={20} />
                                </div>
                                <span className="text-sm font-medium text-slate-700">
                                  {candidateDetail.location}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="space-y-6">
                            <h3 className="text-sm font-semibold text-slate-500">
                              Social Footprint
                            </h3>
                            <div className="grid grid-cols-3 gap-4">
                              <button
                                onClick={() => openExternalUrl(candidateDetail.linkedinUrl)}
                                disabled={!candidateDetail.linkedinUrl}
                                className="p-6 bg-slate-50 border border-slate-200 rounded-xl hover:border-indigo-200 transition-all group text-center disabled:opacity-30 disabled:pointer-events-none"
                              >
                                <Linkedin
                                  size={24}
                                  className="mx-auto mb-3 text-slate-400 group-hover:text-indigo-600"
                                />
                                <span className="text-xs font-medium text-slate-500">
                                  LinkedIn
                                </span>
                              </button>
                              <button
                                onClick={() => openExternalUrl(candidateDetail.githubUrl)}
                                disabled={!candidateDetail.githubUrl}
                                className="p-6 bg-slate-50 border border-slate-200 rounded-xl hover:border-indigo-200 transition-all group text-center disabled:opacity-30 disabled:pointer-events-none"
                              >
                                <Github
                                  size={24}
                                  className="mx-auto mb-3 text-slate-400 group-hover:text-slate-900"
                                />
                                <span className="text-xs font-medium text-slate-500">
                                  GitHub
                                </span>
                              </button>
                              <button
                                onClick={() => openExternalUrl(candidateDetail.portfolioUrl)}
                                disabled={!candidateDetail.portfolioUrl}
                                className="p-6 bg-slate-50 border border-slate-200 rounded-xl hover:border-indigo-200 transition-all group text-center disabled:opacity-30 disabled:pointer-events-none"
                              >
                                <Globe
                                  size={24}
                                  className="mx-auto mb-3 text-slate-400 group-hover:text-emerald-700"
                                />
                                <span className="text-xs font-medium text-slate-500">
                                  Web
                                </span>
                              </button>
                            </div>
                          </div>
                        </section>

                        <section className="card p-6 relative text-slate-900">
                          <div className="absolute top-0 right-0 p-6 text-slate-500 rotate-12">
                            <Rocket size={24} />
                          </div>
                          <h3 className="text-sm font-semibold text-indigo-600 mb-6">
                            Technical Skill Match
                          </h3>
                          <div className="flex flex-wrap gap-4 relative z-10">
                            {candidateDetail.skills.map((s) => (
                              <span
                                key={s}
                                className="px-6 py-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                              >
                                {s}
                              </span>
                            ))}
                            <button className="btn btn-ghost btn-icon btn-sm">
                              <Plus size={20} />
                            </button>
                          </div>
                        </section>

                        <section className="space-y-6">
                          <div className="flex justify-between items-center">
                            <h3 className="text-sm font-semibold text-slate-500">
                              Resume
                            </h3>
                            {candidateDetail.resumeFileKey && (
                              <button
                                type="button"
                                onClick={() => downloadAuthenticatedBlob(candidateResumeUrl(candidateDetail.id), `${candidateDetail.name.replace(/\s+/g, '_')}_Resume`)}
                                className="btn-link"
                              >
                                <Download size={16} /> Download Document
                              </button>
                            )}
                          </div>
                          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 min-h-[200px] relative flex items-center justify-center">
                            {candidateDetail.resumeFileKey ? (
                              <button
                                type="button"
                                onClick={() => downloadAuthenticatedBlob(candidateResumeUrl(candidateDetail.id), `${candidateDetail.name.replace(/\s+/g, '_')}_Resume`)}
                                className="btn btn-primary"
                              >
                                <Download size={16} /> Download Resume
                              </button>
                            ) : (
                              <p className="text-sm font-medium text-slate-500">No resume on file for this candidate.</p>
                            )}
                          </div>
                        </section>
                      </div>
                    )}

                    {candidateDetailTab === "evaluation" && (
                      <div className="space-y-6">
                        <section className="bg-white p-6 rounded-xl border border-slate-200 overflow-hidden relative">
                          <div className="flex items-center justify-between mb-6">
                            <h3 className="text-base font-semibold text-slate-900">
                              Interview Scorecard
                            </h3>
                            <button
                              onClick={() => setCandidateDetailTab("interviews")}
                              className="btn btn-ghost btn-icon btn-sm"
                              title="Log feedback for an interview"
                            >
                              <Edit3 size={20} />
                            </button>
                          </div>
                          {scorecardSummary.count === 0 ? (
                            <p className="text-sm text-slate-500 font-medium">
                              No scorecards submitted yet. Log feedback from the Interviews tab once a round is complete.
                            </p>
                          ) : (
                            <div className="space-y-6">
                              {[
                                { l: "Technical", v: scorecardSummary.technical, c: "indigo" },
                                { l: "Communication", v: scorecardSummary.communication, c: "emerald" },
                                { l: "Cultural Fit", v: scorecardSummary.cultural, c: "violet" },
                              ].map((m, i) => (
                                <div key={i} className="space-y-4">
                                  <div className="flex justify-between items-center text-xs font-medium">
                                    <span className="text-slate-500">{m.l}</span>
                                    <span className={`text-${m.c}-600 font-mono`}>
                                      {m.v != null ? `${m.v.toFixed(1)} / 5.0` : "No ratings yet"}
                                    </span>
                                  </div>
                                  <div className="h-3 bg-slate-50 rounded-full overflow-hidden p-1">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{ width: `${((m.v || 0) / 5) * 100}%` }}
                                      className={`h-full rounded-full bg-${m.c}-500 `}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </section>

                        {scorecardSummary.count > 0 && (
                          <section className="space-y-6">
                            <h4 className="text-sm font-semibold text-slate-500">
                              Interviewer Feedback
                            </h4>
                            {scorecardSummary.entries.map((sc: any) => (
                              <div
                                key={sc.id}
                                className="p-6 bg-white rounded-xl border border-slate-200 space-y-3"
                              >
                                <div className="flex justify-between items-center">
                                  <span className="text-sm font-semibold text-slate-900">
                                    {sc.interviewerName || "Unknown interviewer"}
                                  </span>
                                  {sc.recommendation && (
                                    <span
                                      className={`px-3 py-1 rounded-lg text-xs font-medium ${
                                        sc.recommendation === "Hire"
                                          ? "bg-emerald-50 text-emerald-700"
                                          : sc.recommendation === "No Hire"
                                            ? "bg-rose-50 text-rose-600"
                                            : "bg-amber-50 text-amber-700"
                                      }`}
                                    >
                                      {sc.recommendation}
                                    </span>
                                  )}
                                </div>
                                {sc.notes && (
                                  <p className="text-xs text-slate-500 font-medium">
                                    "{sc.notes}"
                                  </p>
                                )}
                              </div>
                            ))}
                          </section>
                        )}

                        <div className="card p-6 text-center relative group text-slate-900">
                          <Award
                            size={24}
                            className="mx-auto mb-6 text-amber-700"
                          />
                          <h3 className="text-base font-semibold mb-2">
                            {scorecardSummary.overallRecommendation
                              ? `Recommendation: ${scorecardSummary.overallRecommendation}`
                              : "No recommendation yet"}
                          </h3>
                          <p className="text-indigo-600 text-sm font-medium mb-6 max-w-sm mx-auto">
                            {scorecardSummary.count > 0
                              ? `Based on ${scorecardSummary.count} interviewer scorecard${scorecardSummary.count === 1 ? "" : "s"}.`
                              : "Log interview feedback to build a recommendation."}
                          </p>
                          <div className="flex gap-4 max-w-md mx-auto">
                            <button
                              onClick={openOfferModal}
                              className="btn btn-primary flex-1"
                            >
                              Extend Offer (₦)
                            </button>
                            <button
                              onClick={() => setSelectedCandidate(null)}
                              className="btn btn-secondary flex-1"
                            >
                              Keep in Pool
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {candidateDetailTab === "message" && (
                      <div className="space-y-6">
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col h-[550px]">
                          <div className="p-6 bg-slate-50 border-b border-slate-200">
                            <h3 className="text-sm font-semibold text-slate-500">
                              Email Log
                            </h3>
                            <p className="text-xs text-slate-500 font-medium mt-1">
                              Outbound only — sent via {candidateDetail.email}'s inbox has no reply channel here yet.
                            </p>
                          </div>
                          <div className="flex-1 p-6 space-y-6 overflow-y-auto scrollbar-hide">
                            {(candidateDetail.timeline || []).filter((t) => t.event.startsWith("Email sent:")).length === 0 && (
                              <p className="text-sm text-slate-500 font-medium text-center py-6">
                                No emails sent to this candidate yet.
                              </p>
                            )}
                            {(candidateDetail.timeline || [])
                              .filter((t) => t.event.startsWith("Email sent:"))
                              .map((t, i) => (
                                <div
                                  key={t.id || i}
                                  className="bg-slate-50 border border-slate-200 p-6 rounded-xl"
                                >
                                  <p className="text-sm font-semibold text-slate-900 mb-2">
                                    {t.event.replace(/^Email sent:\s*/, "").replace(/^"|"$/g, "")}
                                  </p>
                                  {t.note && (
                                    <p className="text-sm font-medium text-slate-600 whitespace-pre-wrap">
                                      {t.note}
                                    </p>
                                  )}
                                  <p className="text-xs font-medium text-slate-500 mt-4 pt-4 border-t border-slate-200">
                                    {t.actorName || "System"} •{" "}
                                    {t.createdAt ? new Date(t.createdAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) : ""}
                                  </p>
                                </div>
                              ))}
                          </div>
                          <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-3">
                            {messageError && (
                              <p className="text-xs font-medium text-rose-600">{messageError}</p>
                            )}
                            <input
                              type="text"
                              value={messageSubject}
                              onChange={(e) => setMessageSubject(e.target.value)}
                              placeholder="Subject"
                              className="field"
                            />
                            <div className="flex gap-4">
                              <textarea
                                rows={2}
                                value={messageBody}
                                onChange={(e) => setMessageBody(e.target.value)}
                                placeholder="Write your message…"
                                className="field flex-1 resize-none"
                              />
                              <button
                                onClick={handleSendMessage}
                                disabled={sendCandidateMessage.isPending}
                                className="btn btn-primary btn-icon"
                              >
                                <Send size={20} fill="currentColor" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {candidateDetailTab === "timeline" && (
                      <div className="space-y-6 relative">
                        {(candidateDetail.timeline || []).length === 0 && (
                          <p className="text-sm text-slate-500 font-medium">No activity logged yet.</p>
                        )}
                        <div className="absolute left-10 top-0 bottom-0 w-1 bg-slate-50" />
                        {(candidateDetail.timeline || []).map((item, i) => (
                          <motion.div
                            key={item.id || i}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="relative pl-12"
                          >
                            <div className="absolute left-4 top-1 w-12 h-12 bg-white rounded-lg border-4 border-slate-200 shadow-lg flex items-center justify-center z-10 group hover:border-indigo-100 transition-all">
                              <Zap
                                size={20}
                                className="text-indigo-600 group-hover:animate-pulse"
                              />
                            </div>
                            <div className="bg-slate-50/50 p-6 rounded-xl border border-slate-200 group hover:border-indigo-100 hover:bg-white transition-all">
                              <div className="flex justify-between items-center mb-2">
                                <h4 className="text-base font-semibold text-slate-900">
                                  {item.event}
                                </h4>
                                <p className="text-xs font-medium text-slate-500">
                                  {item.createdAt ? new Date(item.createdAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) : ""}
                                </p>
                              </div>
                              {item.note && (
                                <p className="text-sm text-slate-500 font-medium">
                                  "{item.note}"
                                </p>
                              )}
                              {item.actorName && (
                                <p className="text-xs font-medium text-slate-500 mt-3">
                                  — {item.actorName}
                                </p>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {candidateDetailTab === "interviews" && (
                      <div className="space-y-6">
                        <h3 className="text-sm font-semibold text-slate-500">
                          Interview History
                        </h3>
                        <div className="space-y-6">
                          {(candidateDetail.interviews || []).length === 0 && (
                            <p className="text-sm text-slate-500 font-medium">No interviews logged yet.</p>
                          )}
                          {(candidateDetail.interviews || []).map((it: Interview) => (
                            <div
                              key={it.id}
                              className="bg-white p-6 rounded-xl border border-slate-200"
                            >
                              <div className="flex flex-col md:flex-row gap-6">
                                <div className="flex-1 space-y-6">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <p className="text-xs font-medium text-indigo-600 mb-1">
                                        {humanize(it.stage)} Round
                                      </p>
                                      <h4 className="text-base font-semibold text-slate-900">
                                        {humanize(it.type)} Interview
                                      </h4>
                                    </div>
                                    <span
                                      className={`px-4 py-2 rounded-lg text-xs font-medium border ${
                                        it.status === "Completed"
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                          : it.status === "Cancelled"
                                            ? "bg-rose-50 text-rose-600 border-rose-100"
                                            : "bg-amber-50 text-amber-700 border-amber-100"
                                      }`}
                                    >
                                      {humanize(it.status)}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-6">
                                    <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center text-slate-500">
                                        <Calendar size={20} />
                                      </div>
                                      <div>
                                        <p className="text-xs font-medium text-slate-500">
                                          Date & Time
                                        </p>
                                        <p className="text-sm font-medium text-slate-700">
                                          {it.dateTime ? new Date(it.dateTime).toLocaleString() : "TBD"}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center text-slate-500">
                                        <Users size={20} />
                                      </div>
                                      <div>
                                        <p className="text-xs font-medium text-slate-500">
                                          Interviewers
                                        </p>
                                        <p className="text-sm font-medium text-slate-700">
                                          {(it.interviewerIds || []).length} assigned
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    if (scoringInterviewId === it.id) {
                                      setScoringInterviewId(null);
                                    } else {
                                      setScoringInterviewId(it.id);
                                      setScorecardForm(emptyScorecardForm);
                                    }
                                  }}
                                  className="w-full md:w-64 p-6 bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center justify-center text-center hover:border-indigo-200 transition-all"
                                >
                                  <p className="text-xs font-medium text-slate-500 mb-4">
                                    Internal Scorecard
                                  </p>
                                  <div className="w-20 h-20 bg-white rounded-xl flex items-center justify-center mb-4">
                                    {(it.scorecards || []).length > 0 ? (
                                      <CheckCircle2 size={24} className="text-emerald-700" />
                                    ) : (
                                      <Clock size={24} className="text-slate-400" />
                                    )}
                                  </div>
                                  <span className="text-xs font-medium text-slate-500">
                                    {(it.scorecards || []).length > 0
                                      ? `${it.scorecards!.length} scorecard${it.scorecards!.length === 1 ? "" : "s"} — add yours`
                                      : "Log feedback"}
                                  </span>
                                </button>
                              </div>

                              {scoringInterviewId === it.id && (
                                <div className="mt-6 pt-6 border-t border-slate-200 space-y-6">
                                  {(
                                    [
                                      ["technical", "Technical"],
                                      ["communication", "Communication"],
                                      ["cultural", "Cultural Fit"],
                                    ] as const
                                  ).map(([key, label]) => (
                                    <div key={key} className="space-y-2">
                                      <div className="flex justify-between text-xs font-medium text-slate-500">
                                        <span>{label}</span>
                                        <span>{scorecardForm[key]} / 5</span>
                                      </div>
                                      <input
                                        type="range"
                                        min={1}
                                        max={5}
                                        value={scorecardForm[key]}
                                        onChange={(e) =>
                                          setScorecardForm((f) => ({ ...f, [key]: Number(e.target.value) }))
                                        }
                                        className="w-full accent-indigo-600"
                                      />
                                    </div>
                                  ))}
                                  <div className="space-y-2">
                                    <label className="label">
                                      Recommendation
                                    </label>
                                    <div className="flex gap-3">
                                      {(["Hire", "Maybe", "No Hire"] as const).map((r) => (
                                        <button
                                          key={r}
                                          type="button"
                                          onClick={() => setScorecardForm((f) => ({ ...f, recommendation: r }))}
                                          className={`flex-1 py-3 rounded-lg text-xs font-medium transition-all ${
                                            scorecardForm.recommendation === r
                                              ? "bg-indigo-600 text-white"
                                              : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                                          }`}
                                        >
                                          {r}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <div className="space-y-2">
                                    <label className="label">
                                      Notes
                                    </label>
                                    <textarea
                                      rows={3}
                                      value={scorecardForm.notes}
                                      onChange={(e) => setScorecardForm((f) => ({ ...f, notes: e.target.value }))}
                                      placeholder="What stood out in this round?"
                                      className="field resize-none"
                                    />
                                  </div>
                                  <div className="flex justify-end gap-3">
                                    <button
                                      type="button"
                                      onClick={() => setScoringInterviewId(null)}
                                      className="btn btn-secondary"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      disabled={submitScorecard.isPending}
                                      onClick={() => handleSubmitScorecard(it.id)}
                                      className="btn btn-primary"
                                    >
                                      {submitScorecard.isPending ? "Submitting…" : "Submit Scorecard"}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Fixed Footer Actions */}
              <div className="p-6 border-t border-slate-200 bg-white flex gap-4 shrink-0">
                <button
                  onClick={() => {
                    updateCandidateStatus.mutate({ id: candidateDetail.id, status: "rejected" });
                    setSelectedCandidate(null);
                  }}
                  className="btn btn-danger-quiet"
                >
                  <Trash size={16} /> Reject
                </button>
                <div className="flex-1" />
                <button
                  onClick={openScheduleModal}
                  className="btn btn-secondary"
                >
                  <Calendar size={16} /> Schedule
                </button>
                <button
                  onClick={() => advanceCandidateStage(candidateDetail)}
                  disabled={candidateDetail.status === "hired" || candidateDetail.status === "rejected"}
                  className="btn btn-primary"
                >
                  Advance Stage <ArrowRight size={16} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Job Posting Modal */}
      <AnimatePresence>
        {showJobPostingModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowJobPostingModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-4xl max-h-[90vh] rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">
                    Draft Requisition
                  </h2>
                  <p className="text-indigo-600 text-sm font-medium">
                    Define role parameters and sourcing strategy.
                  </p>
                </div>
                <button
                  onClick={() => setShowJobPostingModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
                {reqFormError && (
                  <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-medium">
                    {reqFormError}
                  </div>
                )}
                <section className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="label">
                      Job Title
                    </label>
                    <input
                      type="text"
                      value={reqForm.title}
                      onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                      placeholder="e.g. Senior Frontend Engineer"
                      className="field"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="label">
                      Department
                    </label>
                    <select
                      value={reqForm.department}
                      onChange={(e) => setReqForm({ ...reqForm, department: e.target.value })}
                      className="field"
                    >
                      <option value="">
                        {departments.length === 0 ? "No departments yet" : "Select department"}
                      </option>
                      {departments.map((d: any) => (
                        <option key={d.id} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                    {showAddDept ? (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          autoFocus
                          value={newDeptName}
                          onChange={(e) => setNewDeptName(e.target.value)}
                          placeholder="New department name"
                          className="field flex-1"
                        />
                        <button
                          type="button"
                          disabled={createDepartment.isPending || !newDeptName.trim()}
                          onClick={handleAddDepartment}
                          className="btn btn-primary"
                        >
                          {createDepartment.isPending ? "Adding…" : "Add"}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowAddDept(false); setNewDeptName(""); }}
                          className="btn btn-secondary"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowAddDept(true)}
                        className="btn-link"
                      >
                        + Add new department
                      </button>
                    )}
                  </div>
                </section>

                <section className="grid grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="label">
                      Location
                    </label>
                    <select
                      value={reqForm.location}
                      onChange={(e) => setReqForm({ ...reqForm, location: e.target.value })}
                      className="field"
                    >
                      <option value="">
                        {locations.length === 0 ? "No locations yet" : "Select location"}
                      </option>
                      {locations.map((l: any) => (
                        <option key={l.id} value={l.name}>{l.name}</option>
                      ))}
                    </select>
                    {showAddLoc ? (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          autoFocus
                          value={newLocName}
                          onChange={(e) => setNewLocName(e.target.value)}
                          placeholder="Location name (e.g. Lagos HQ)"
                          className="field"
                        />
                        <input
                          type="text"
                          value={newLocAddress}
                          onChange={(e) => setNewLocAddress(e.target.value)}
                          placeholder="Address"
                          className="field"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={createLocation.isPending || !newLocName.trim() || !newLocAddress.trim()}
                            onClick={handleAddLocation}
                            className="btn btn-primary flex-1"
                          >
                            {createLocation.isPending ? "Adding…" : "Add Location"}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowAddLoc(false); setNewLocName(""); setNewLocAddress(""); }}
                            className="btn btn-secondary"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowAddLoc(true)}
                        className="btn-link"
                      >
                        + Add new location
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="label">
                      Priority
                    </label>
                    <select
                      value={reqForm.priority}
                      onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value as any })}
                      className="field"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="label">
                      Target Hire Date
                    </label>
                    <input
                      type="date"
                      value={reqForm.targetHireDate}
                      onChange={(e) => setReqForm({ ...reqForm, targetHireDate: e.target.value })}
                      className="field"
                    />
                  </div>
                </section>

                <section className="space-y-2">
                  <label className="label">
                    Target Salary Range (Annual ₦)
                  </label>
                  <div className="grid grid-cols-2 gap-6">
                    <input
                      type="number"
                      value={reqForm.salaryMin}
                      onChange={(e) => setReqForm({ ...reqForm, salaryMin: e.target.value })}
                      placeholder="Min (₦)"
                      className="field"
                    />
                    <input
                      type="number"
                      value={reqForm.salaryMax}
                      onChange={(e) => setReqForm({ ...reqForm, salaryMax: e.target.value })}
                      placeholder="Max (₦)"
                      className="field"
                    />
                  </div>
                </section>

                <section className="space-y-2">
                  <label className="label">
                    Job Description / Justification
                  </label>
                  <textarea
                    rows={6}
                    value={reqForm.justification}
                    onChange={(e) => setReqForm({ ...reqForm, justification: e.target.value })}
                    placeholder="Describe the role responsibilities and requirements..."
                    className="field resize-none"
                  />
                </section>

                <section className="p-6 bg-slate-50 rounded-xl border border-slate-200">
                  <h4 className="text-sm font-semibold text-slate-500 mb-2">
                    Publish To Channels
                  </h4>
                  <p className="text-xs text-slate-500 font-medium mb-6">
                    Career Page lists it on your public careers site; Internal Board posts an announcement to Slack, if connected.
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    {["Career Page", "Internal Board"].map((channel) => (
                      <label
                        key={channel}
                        className="flex items-center gap-3 p-4 bg-white rounded-lg border border-slate-200 cursor-pointer hover:border-indigo-300 transition-all"
                      >
                        <input
                          type="checkbox"
                          checked={reqChannels.includes(channel)}
                          onChange={(e) =>
                            setReqChannels((chs) =>
                              e.target.checked ? [...chs, channel] : chs.filter((c) => c !== channel),
                            )
                          }
                          className="w-4 h-4 rounded-sm border-slate-300 text-indigo-600"
                        />
                        <span className="text-xs font-semibold text-slate-700">
                          {channel}
                        </span>
                      </label>
                    ))}
                  </div>
                </section>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4 shrink-0">
                <button
                  onClick={() => {
                    setShowJobPostingModal(false);
                    setReqForm(emptyReqForm);
                    setReqFormError(null);
                    setShowAddDept(false);
                    setNewDeptName("");
                    setShowAddLoc(false);
                    setNewLocName("");
                    setNewLocAddress("");
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  disabled={createRequisition.isPending}
                  onClick={handleSubmitRequisition}
                  className="btn btn-primary"
                >
                  <Megaphone size={16} /> {createRequisition.isPending ? "Publishing…" : "Publish Requisition"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Candidate Modal */}
      <AnimatePresence>
        {showAddCandidateModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddCandidateModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">
                    Add Candidate
                  </h2>
                  <p className="text-indigo-600 text-sm font-medium">
                    {currentJob ? `Adding to ${currentJob.title}` : "Adding to the talent pool"}
                  </p>
                </div>
                <button
                  onClick={() => setShowAddCandidateModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {candidateFormError && (
                  <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-medium">
                    {candidateFormError}
                  </div>
                )}
                <div className="space-y-2">
                  <label className="label">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={candidateForm.name}
                    onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
                    placeholder="e.g. Amaka Obi"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Email
                  </label>
                  <input
                    type="email"
                    value={candidateForm.email}
                    onChange={(e) => setCandidateForm({ ...candidateForm, email: e.target.value })}
                    placeholder="candidate@example.com"
                    className="field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="label">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={candidateForm.phone}
                      onChange={(e) => setCandidateForm({ ...candidateForm, phone: e.target.value })}
                      placeholder="Optional"
                      className="field"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="label">
                      Current Title
                    </label>
                    <input
                      type="text"
                      value={candidateForm.currentTitle}
                      onChange={(e) => setCandidateForm({ ...candidateForm, currentTitle: e.target.value })}
                      placeholder="Optional"
                      className="field"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Source
                  </label>
                  <select
                    value={candidateForm.source}
                    onChange={(e) => setCandidateForm({ ...candidateForm, source: e.target.value as Candidate["source"] })}
                    className="field"
                  >
                    <option value="Career Page">Career Page</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Referral">Referral</option>
                    <option value="Job Board">Job Board</option>
                  </select>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4 shrink-0">
                <button
                  onClick={() => setShowAddCandidateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  disabled={createCandidate.isPending}
                  onClick={handleAddCandidate}
                  className="btn btn-primary"
                >
                  <Plus size={16} /> {createCandidate.isPending ? "Adding…" : "Add Candidate"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interview Scheduling Wizard Modal */}
      <AnimatePresence>
        {showScheduleModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowScheduleModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-5xl max-h-[90vh] rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-slate-50 rounded-lg flex items-center justify-center">
                    <Calendar size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold mb-1">
                      Schedule Interview
                    </h2>
                    <p className="text-indigo-600 text-sm font-medium">
                      Orchestrate the perfect meeting panel.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="px-12 py-6 bg-slate-50 border-b border-slate-200 flex gap-4 shrink-0 overflow-x-auto">
                {[
                  { s: 1, l: "Logistics", i: <Settings size={16} /> },
                  { s: 2, l: "The Panel", i: <Users size={16} /> },
                  { s: 3, l: "Timing", i: <Clock size={16} /> },
                  { s: 4, l: "Venue", i: <MapPin size={16} /> },
                  { s: 5, l: "Invites", i: <Mail size={16} /> },
                ].map((step) => (
                  <div
                    key={step.s}
                    className={`flex items-center gap-3 px-6 py-3 rounded-lg transition-all ${scheduleStep === step.s ? "bg-indigo-600 text-white" : scheduleStep > step.s ? "bg-emerald-50 text-emerald-700" : "bg-white text-slate-400"}`}
                  >
                    {scheduleStep > step.s ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <span className="font-semibold text-xs bg-white/20 px-2 rounded-sm">
                        {step.s}
                      </span>
                    )}
                    <span className="text-xs font-medium flex items-center gap-2">
                      {step.i} {step.l}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={scheduleStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    {scheduleStep === 1 && (
                      <section className="grid grid-cols-2 gap-6">
                        <div className="col-span-2 space-y-4">
                          <label className="label block">
                            Candidate
                          </label>
                          <select
                            value={scheduleForm.candidateId}
                            onChange={(e) => setScheduleForm((f) => ({ ...f, candidateId: e.target.value }))}
                            className="field"
                          >
                            <option value="">Select a candidate…</option>
                            {candidates.map((c: Candidate) => (
                              <option key={c.id} value={c.id}>
                                {c.name} — {c.currentTitle || "Candidate"}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="label mb-1 block">
                            Interview Type
                          </label>
                          <div className="grid grid-cols-2 gap-4">
                            {(
                              [
                                { label: "Video Call", value: "Video" },
                                { label: "In-Person", value: "In-person" },
                                { label: "Phoner", value: "Phone" },
                                { label: "Panel", value: "Panel" },
                              ] as { label: string; value: Interview["type"] }[]
                            ).map((t) => (
                              <button
                                key={t.value}
                                type="button"
                                onClick={() => setScheduleForm((f) => ({ ...f, type: t.value }))}
                                className={`p-6 border rounded-xl transition-all text-left group ${
                                  scheduleForm.type === t.value
                                    ? "bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500"
                                    : "bg-slate-50 border-slate-200 hover:border-indigo-500 hover:ring-1 hover:ring-indigo-500"
                                }`}
                              >
                                <Video
                                  size={20}
                                  className={`mb-4 ${scheduleForm.type === t.value ? "text-indigo-600" : "text-slate-400 group-hover:text-indigo-600"}`}
                                />
                                <span className="text-sm font-semibold text-slate-700 block">{t.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-6">
                          <div>
                            <label className="label mb-1 block">
                              Stage Context
                            </label>
                            <select
                              value={scheduleForm.stage}
                              onChange={(e) => setScheduleForm((f) => ({ ...f, stage: e.target.value as Interview["stage"] }))}
                              className="field"
                            >
                              <option value="Technical">Technical Deep Dive</option>
                              <option value="Cultural">Culture Fit</option>
                              <option value="Screening">Hiring Manager Screen</option>
                              <option value="Final">Executive Final</option>
                            </select>
                          </div>
                          <div>
                            <label className="label mb-1 block">
                              Duration
                            </label>
                            <div className="flex gap-4">
                              {[30, 45, 60, 90].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => setScheduleForm((f) => ({ ...f, durationMinutes: d }))}
                                  className={`flex-1 py-3 border rounded-lg text-xs font-semibold transition-all ${
                                    scheduleForm.durationMinutes === d
                                      ? "bg-indigo-600 border-indigo-600 text-white"
                                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  {d}m
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label className="label mb-1 block">
                              Date & Time
                            </label>
                            <input
                              type="datetime-local"
                              value={scheduleForm.dateTime}
                              onChange={(e) => setScheduleForm((f) => ({ ...f, dateTime: e.target.value }))}
                              className="field"
                            />
                          </div>
                        </div>
                      </section>
                    )}

                    {scheduleStep === 2 && (
                      <section className="space-y-6">
                        <div className="relative">
                          <Search
                            className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500"
                            size={20}
                          />
                          <input
                            type="text"
                            value={teamSearchQuery}
                            onChange={(e) => setTeamSearchQuery(e.target.value)}
                            placeholder="Search team members..."
                            className="field pl-12"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-6">
                          {filteredTeamMembers.length === 0 && (
                            <p className="col-span-3 text-sm text-slate-500 font-medium text-center py-6">
                              No team members match "{teamSearchQuery}".
                            </p>
                          )}
                          {filteredTeamMembers.map((m: any) => (
                            <label
                              key={m.id}
                              className="flex items-center gap-4 p-4 bg-white border border-slate-200 rounded-xl cursor-pointer hover:border-indigo-200 transition-all group"
                            >
                              <input
                                type="checkbox"
                                checked={scheduleForm.interviewerIds.includes(m.id)}
                                onChange={(e) =>
                                  setScheduleForm((f) => ({
                                    ...f,
                                    interviewerIds: e.target.checked
                                      ? [...f.interviewerIds, m.id]
                                      : f.interviewerIds.filter((id) => id !== m.id),
                                  }))
                                }
                                className="w-5 h-5 rounded-lg border-slate-300 text-indigo-600"
                              />
                              <Avatar name={m.name} src={m.avatar} />
                              <div>
                                <p className="text-sm font-semibold text-slate-900">
                                  {m.name}
                                </p>
                                <p className="text-xs font-medium text-slate-500">
                                  {humanize(m.role)}
                                </p>
                              </div>
                            </label>
                          ))}
                        </div>
                        {interviewerConflicts.length > 0 && (
                          <div className="p-6 bg-amber-50 rounded-xl border border-amber-100 flex items-start gap-4">
                            <AlertCircle
                              className="text-amber-700 shrink-0 mt-1"
                              size={20}
                            />
                            <div className="space-y-1">
                              <h4 className="text-sm font-semibold text-amber-800 mb-1">
                                Availability Conflict
                              </h4>
                              {interviewerConflicts.map((c, i) => (
                                <p key={i} className="text-xs text-amber-700 font-medium">
                                  {c.name} already has an interview around {c.time}.
                                </p>
                              ))}
                            </div>
                          </div>
                        )}
                      </section>
                    )}

                    {scheduleStep === 3 && (
                      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                          <div className="flex justify-between items-center mb-6">
                            <h4 className="text-sm font-semibold text-slate-900">
                              {scheduleCalendarCursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                            </h4>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setScheduleCalendarCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                                className="btn btn-ghost btn-icon btn-sm"
                              >
                                <ChevronLeft size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setScheduleCalendarCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                                className="btn btn-ghost btn-icon btn-sm"
                              >
                                <ChevronRight size={16} />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-slate-500 mb-2">
                            {["S", "M", "T", "W", "T", "F", "S"].map((d) => (
                              <div key={d}>{d}</div>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 gap-2">
                            {(() => {
                              const year = scheduleCalendarCursor.getFullYear();
                              const month = scheduleCalendarCursor.getMonth();
                              const startOffset = new Date(year, month, 1).getDay();
                              const daysInMonth = new Date(year, month + 1, 0).getDate();
                              const selectedIso = scheduleForm.dateTime ? scheduleForm.dateTime.slice(0, 10) : null;
                              const cells: React.ReactNode[] = [];
                              for (let i = 0; i < startOffset; i++) cells.push(<div key={`pad-${i}`} />);
                              for (let d = 1; d <= daysInMonth; d++) {
                                const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                                const isSelected = iso === selectedIso;
                                cells.push(
                                  <button
                                    key={iso}
                                    type="button"
                                    onClick={() => {
                                      const time = scheduleForm.dateTime ? scheduleForm.dateTime.slice(11, 16) : "09:00";
                                      setScheduleForm((f) => ({ ...f, dateTime: `${iso}T${time}` }));
                                    }}
                                    className={`h-10 w-10 rounded-lg flex items-center justify-center text-xs font-medium transition-all ${isSelected ? "bg-indigo-600 text-white" : "hover:bg-white text-slate-600"}`}
                                  >
                                    {d}
                                  </button>,
                                );
                              }
                              return cells;
                            })()}
                          </div>
                        </div>
                        <div className="space-y-4">
                          <label className="label">
                            {scheduleForm.dateTime ? "Time" : "Pick a day first"}
                          </label>
                          {scheduleForm.dateTime &&
                            timeSlotOptions.map((slot) => (
                              <button
                                key={slot.time}
                                type="button"
                                onClick={() =>
                                  setScheduleForm((f) => ({ ...f, dateTime: `${f.dateTime.slice(0, 10)}T${slot.time}` }))
                                }
                                className={`w-full p-4 border rounded-lg text-left transition-all flex justify-between items-center group ${
                                  scheduleForm.dateTime.slice(11, 16) === slot.time
                                    ? "bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500"
                                    : "bg-white border-slate-200 hover:border-indigo-500 hover:ring-1 hover:ring-indigo-500"
                                }`}
                              >
                                <span className="font-semibold text-sm text-slate-700">{slot.label}</span>
                                <span
                                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                                    slot.busy ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700"
                                  }`}
                                >
                                  {slot.busy ? "Conflict" : "Free"}
                                </span>
                              </button>
                            ))}
                        </div>
                      </section>
                    )}

                    {scheduleStep === 4 && (
                      <section className="space-y-6">
                        <div className="p-6 bg-indigo-50 rounded-xl border border-indigo-100 flex items-center gap-6">
                          <div className="w-16 h-16 bg-white text-indigo-600 rounded-lg flex items-center justify-center">
                            <Video size={24} />
                          </div>
                          <div className="flex-1">
                            <h4 className="text-base font-semibold text-indigo-900 mb-1">
                              {scheduleForm.type === "In-person" ? "Location" : "Meeting Link"}
                            </h4>
                            <p className="text-sm font-medium text-indigo-700">
                              {scheduleForm.type === "In-person"
                                ? "Add the room or office address below."
                                : "Paste your video call link below — it'll be included in the invite."}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <label className="label">
                            Meeting Link / Location
                          </label>
                          <input
                            type="text"
                            value={scheduleForm.meetingLink}
                            onChange={(e) => setScheduleForm((f) => ({ ...f, meetingLink: e.target.value }))}
                            placeholder="e.g. https://meet.google.com/... or Glass Room 3, Lagos HQ"
                            className="field"
                          />
                        </div>
                      </section>
                    )}

                    {scheduleStep === 5 && (
                      <section className="space-y-6">
                        <div className="flex gap-4 overflow-x-auto pb-4">
                          {(["Standard Invite", "Technical Prep", "Casual Chat"] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => buildDefaultInviteEmail(t)}
                              className="btn btn-secondary"
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-4">
                          <div className="flex gap-4 border-b border-slate-200 pb-4 items-center">
                            <span className="text-xs font-semibold text-slate-500 w-16">
                              To:
                            </span>
                            <span className="text-sm font-medium text-slate-900">
                              {candidates.find((c: Candidate) => c.id === scheduleForm.candidateId)?.email || "No candidate selected"}
                            </span>
                          </div>
                          <div className="flex gap-4 border-b border-slate-200 pb-4 items-center">
                            <span className="text-xs font-semibold text-slate-500 w-16">
                              Subject:
                            </span>
                            <input
                              type="text"
                              value={inviteEmailSubject}
                              onChange={(e) => setInviteEmailSubject(e.target.value)}
                              className="flex-1 bg-transparent border-none text-sm font-medium text-slate-900"
                            />
                          </div>
                          <textarea
                            value={inviteEmailBody}
                            onChange={(e) => setInviteEmailBody(e.target.value)}
                            className="w-full h-40 bg-transparent border-none font-medium text-sm text-slate-600 resize-none"
                          />
                        </div>
                      </section>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="p-6 bg-white border-t border-slate-200 flex flex-col gap-4 shrink-0">
                {scheduleFormError && (
                  <p className="text-xs font-medium text-rose-600 text-center">{scheduleFormError}</p>
                )}
                <div className="flex justify-between items-center">
                  <button
                    onClick={() =>
                      scheduleStep > 1
                        ? setScheduleStep((s) => s - 1)
                        : setShowScheduleModal(false)
                    }
                    className="btn btn-secondary"
                  >
                    {scheduleStep === 1 ? "Cancel" : "Back"}
                  </button>
                  <button
                    disabled={scheduleInterview.isPending}
                    onClick={() => (scheduleStep < 5 ? setScheduleStep((s) => s + 1) : handleSendInvites())}
                    className="btn btn-primary"
                  >
                    {scheduleStep === 5 ? (scheduleInterview.isPending ? "Sending…" : "Send Invites") : "Continue"}{" "}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Offer Creation Wizard Modal */}
      <AnimatePresence>
        {showOfferModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOfferModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-5xl max-h-[90vh] rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-emerald-700 p-6 text-white flex justify-between items-start shrink-0">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-white/10 rounded-lg flex items-center justify-center">
                    <Zap size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold mb-1">
                      Extend Job Offer
                    </h2>
                    <p className="text-emerald-100 text-sm font-medium">
                      Draft, approve, and send the formal offer.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowOfferModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="px-12 py-6 bg-slate-50 border-b border-slate-200 flex gap-4 shrink-0 justify-center">
                {[
                  { s: 1, l: "Terms & Comp", i: <Briefcase size={16} /> },
                  { s: 2, l: "Approval Chain", i: <ShieldCheck size={16} /> },
                  { s: 3, l: "Letter Preview", i: <FileText size={16} /> },
                ].map((step) => (
                  <div
                    key={step.s}
                    className={`flex items-center gap-3 px-6 py-3 rounded-lg transition-all ${offerStep === step.s ? "bg-emerald-700 text-white" : offerStep > step.s ? "bg-emerald-50 text-emerald-700" : "bg-white text-slate-400"}`}
                  >
                    {offerStep > step.s ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <span className="font-semibold text-xs bg-white/20 px-2 rounded-sm">
                        {step.s}
                      </span>
                    )}
                    <span className="text-xs font-medium flex items-center gap-2">
                      {step.i} {step.l}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={offerStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    {offerStep === 1 && (
                      <section className="grid grid-cols-2 gap-6">
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="label">
                              Candidate
                            </label>
                            <select
                              value={offerForm.candidateId}
                              onChange={(e) => setOfferForm((f) => ({ ...f, candidateId: e.target.value }))}
                              className="field"
                            >
                              <option value="">Select a candidate…</option>
                              {candidates.map((c: Candidate) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                            <label className="label block mt-4">
                              Role Title
                            </label>
                            <input
                              type="text"
                              value={offerForm.title}
                              onChange={(e) => setOfferForm((f) => ({ ...f, title: e.target.value }))}
                              placeholder="e.g. Senior React Developer"
                              className="field"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="label">
                              Start Date
                            </label>
                            <input
                              type="date"
                              value={offerForm.startDate}
                              onChange={(e) => setOfferForm((f) => ({ ...f, startDate: e.target.value }))}
                              className="field"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="label">
                              Offer Expires
                            </label>
                            <input
                              type="date"
                              value={offerForm.expiryDate}
                              onChange={(e) => setOfferForm((f) => ({ ...f, expiryDate: e.target.value }))}
                              className="field"
                            />
                          </div>
                        </div>
                        <div className="space-y-6">
                          <div className="p-6 bg-indigo-50 rounded-xl border border-indigo-100 space-y-6">
                            <h4 className="text-sm font-semibold text-indigo-900 flex items-center gap-2">
                              <Wallet size={16} /> Compensation
                            </h4>
                            <div className="space-y-4">
                              <div>
                                <label className="label mb-1 block">
                                  Annual Gross Salary
                                </label>
                                <div className="relative">
                                  <span className="absolute left-6 top-1/2 -translate-y-1/2 text-indigo-300 font-semibold">
                                    ₦
                                  </span>
                                  <input
                                    type="text"
                                    value={offerForm.salary}
                                    onChange={(e) => setOfferForm((f) => ({ ...f, salary: e.target.value }))}
                                    placeholder="14,500,000"
                                    className="field pl-12"
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="label mb-1 block">
                                    Stock Options
                                  </label>
                                  <input
                                    type="text"
                                    defaultValue="1,500"
                                    className="field"
                                  />
                                </div>
                                <div>
                                  <label className="label mb-1 block">
                                    Sign-on Bonus
                                  </label>
                                  <input
                                    type="text"
                                    defaultValue="500,000"
                                    className="field"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}

                    {offerStep === 2 && (
                      <section className="space-y-6">
                        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                          <h4 className="text-sm font-semibold text-slate-500 mb-6 text-center">
                            Required Approvals
                          </h4>
                          <div className="flex items-center justify-center relative">
                            <div className="absolute top-1/2 left-20 right-20 h-1 bg-slate-200 -z-10" />
                            {[
                              {
                                r: "Hiring Manager",
                                s: "Approved",
                                n: "Tunde Bakare",
                              },
                              { r: "Finance", s: "Pending", n: "Ngozi Okonjo" },
                              {
                                r: "HR Director",
                                s: "Waiting",
                                n: "Funke Akindele",
                              },
                            ].map((a, i) => (
                              <div
                                key={i}
                                className="flex-1 flex flex-col items-center gap-4"
                              >
                                <div
                                  className={`w-12 h-12 rounded-full border-4 flex items-center justify-center bg-white ${a.s === "Approved" ? "border-emerald-500 text-emerald-700" : a.s === "Pending" ? "border-amber-500 text-amber-700" : "border-slate-200 text-slate-400"}`}
                                >
                                  {a.s === "Approved" ? (
                                    <CheckCircle2 size={20} />
                                  ) : a.s === "Pending" ? (
                                    <Clock size={20} />
                                  ) : (
                                    <User size={20} />
                                  )}
                                </div>
                                <div className="text-center">
                                  <p className="text-xs font-medium text-slate-900">
                                    {a.r}
                                  </p>
                                  <p className="text-xs font-medium text-slate-500">
                                    {a.n}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-8 text-center">
                            <button className="btn btn-primary">
                              Trigger Approval Request
                            </button>
                          </div>
                        </div>
                      </section>
                    )}

                    {offerStep === 3 && (
                      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[500px]">
                        <div className="lg:col-span-2 bg-slate-50 p-6 rounded-xl border border-slate-200 overflow-y-auto scrollbar-hide">
                          <div className="bg-white p-6 min-h-[800px] max-w-2xl mx-auto">
                            <div className="flex justify-between items-center mb-6">
                              <div className="w-12 h-12 bg-indigo-600 rounded-lg" />
                              <p className="text-xs font-medium text-slate-500">
                                May 24, 2024
                              </p>
                            </div>
                            <h1 className="text-2xl font-serif font-semibold text-slate-900 mb-6">
                              Employment Offer
                            </h1>
                            <div className="space-y-6 text-sm text-slate-600 font-serif">
                              <p>
                                Dear {candidatesById.get(offerForm.candidateId)?.name || "Candidate"},
                              </p>
                              <p>
                                We are pleased to offer you the position of{" "}
                                <strong>{offerForm.title || "the role"}</strong> at ZenHR.
                              </p>
                              <p>
                                Your starting annual compensation will be{" "}
                                <strong>₦{Number(String(offerForm.salary).replace(/[^\d.]/g, "")) ? Number(String(offerForm.salary).replace(/[^\d.]/g, "")).toLocaleString() : "—"}</strong>
                                {offerForm.startDate ? `, starting ${offerForm.startDate}` : ""}.
                              </p>
                              <p>
                                We believe your skills and experience will be an
                                ideal fit for our creative team.
                              </p>
                            </div>
                            <div className="mt-12 pt-6 border-t border-slate-200 grid grid-cols-2 gap-6">
                              <div>
                                <div className="h-10 border-b border-slate-800 mb-2" />
                                <p className="text-xs font-serif">
                                  For: ZenHR Systems
                                </p>
                              </div>
                              <div>
                                <div className="h-10 border-b border-slate-800 mb-2" />
                                <p className="text-xs font-serif">
                                  Accepted By:{" "}
                                  {candidatesById.get(offerForm.candidateId)?.name || "Candidate"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-6">
                          <h4 className="text-sm font-semibold text-slate-500">
                            Settings
                          </h4>
                          <div className="space-y-4">
                            <div className="flex justify-between items-center p-4 bg-white border border-slate-200 rounded-xl">
                              <span className="text-xs font-medium text-slate-700">
                                Expiry Date
                              </span>
                              <span className="text-xs font-semibold text-slate-500">
                                {offerForm.expiryDate || "Not set"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center p-4 bg-white border border-slate-200 rounded-xl">
                              <span className="text-xs font-medium text-slate-700">
                                Allow Negotiation
                              </span>
                              <div className="w-10 h-6 bg-emerald-500 rounded-full relative">
                                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                              </div>
                            </div>
                          </div>
                          <button className="btn btn-secondary w-full">
                            <Download size={16} /> Download PDF
                          </button>
                        </div>
                      </section>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="p-6 bg-white border-t border-slate-200 flex flex-col gap-4 shrink-0">
                {offerFormError && <p className="text-xs font-medium text-rose-600 text-center">{offerFormError}</p>}
                <div className="flex justify-between items-center">
                  <button
                    onClick={() =>
                      offerStep > 1
                        ? setOfferStep((s) => s - 1)
                        : setShowOfferModal(false)
                    }
                    className="btn btn-secondary"
                  >
                    {offerStep === 1 ? "Cancel" : "Back"}
                  </button>
                  <button
                    disabled={createOffer.isPending || sendOffer.isPending}
                    onClick={() => (offerStep < 3 ? setOfferStep((s) => s + 1) : handleSendOffer())}
                    className="btn btn-primary"
                  >
                    {offerStep === 3 ? (createOffer.isPending || sendOffer.isPending ? "Sending…" : "Send Offer") : "Continue"}{" "}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const LayoutPanelLeft = ({ size }: { size: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
  </svg>
);

export default Recruitment;

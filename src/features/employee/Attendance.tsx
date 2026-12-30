import { EmptyNote, PageHeader, Section } from '../../components/ui';
import { humanize } from '../../utils/humanize';
import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  MapPin,
  Calendar as CalendarIcon,
  ChevronRight,
  Plus,
  Download,
  Sun,
  ChevronLeft,
  History,
  Timer,
  BadgeCheck,
  X,
  FileText,
  CalendarDays,
  TrendingUp,
  WifiOff,
  PartyPopper,
} from "lucide-react";
import { useMyAttendance, useClockIn, useClockOut, useOvertimeRequests, useSubmitOvertime } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

const Attendance: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    "clock" | "calendar" | "overtime" | "reports"
  >("clock");
  const { data: attendanceData, isLoading } = useMyAttendance();
  const clockInMutation = useClockIn();
  const clockOutMutation = useClockOut();

  const activeSession = attendanceData?.activeSession;
  const todaySessions = attendanceData?.todaySessions || [];
  const totalWorkHours = attendanceData?.totalWorkHours || 0;
  const isClockedIn = !!activeSession;

  const [currentTime, setCurrentTime] = useState(new Date());
  const [timer, setTimer] = useState(0);
  const [showClockModal, setShowClockModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [location, setLocation] = useState<{
    lat: number;
    lng: number;
    address: string;
  } | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<any[]>([]);
  const [showConfetti, setShowConfetti] = useState(false);

  // Overtime State & Hooks
  const { data: overtimeRequestsData } = useOvertimeRequests();
  const submitOvertimeMutation = useSubmitOvertime();
  const overtimeRequests = overtimeRequestsData || [];

  const [otDate, setOtDate] = useState("");
  const [otFrom, setOtFrom] = useState("");
  const [otTo, setOtTo] = useState("");
  const [otReason, setOtReason] = useState("");
  const [otDeliverable, setOtDeliverable] = useState("");

  const handleOvertimeSubmit = () => {
    if (!otDate || !otFrom || !otTo || !otReason) return;
    
    // Calculate simple difference in hours
    const start = new Date(`${otDate}T${otFrom}`);
    const end = new Date(`${otDate}T${otTo}`);
    let diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (diffHours < 0) diffHours += 24; // Handle overnight

    submitOvertimeMutation.mutate({
      date: otDate,
      startTime: otFrom,
      endTime: otTo,
      hours: Number(diffHours.toFixed(1)),
      reason: otReason,
      deliverable: otDeliverable
    }, {
      onSuccess: () => {
        setOtDate("");
        setOtFrom("");
        setOtTo("");
        setOtReason("");
        setOtDeliverable("");
      }
    });
  };

  const { user: me } = useAuth();
  const noteRef = useRef<HTMLTextAreaElement>(null);

  // Stats calculation
  const history = attendanceData?.history || [];
  const statsMonth = new Date().getMonth();
  const statsYear = new Date().getFullYear();

  const monthlyHistory = history.filter((record: any) => {
    const d = new Date(record.date);
    return d.getMonth() === statsMonth && d.getFullYear() === statsYear;
  });

  const totalMonthlyHours = monthlyHistory.reduce((sum: number, r: any) => sum + (r.workHours || 0), 0);
  const totalMonthlyOvertime = monthlyHistory.reduce((sum: number, r: any) => sum + (r.overtime || 0), 0);

  let lateEntries = 0;
  let totalArrivalMinutes = 0;
  let arrivalCount = 0;
  let presentDaysThisMonth = 0;

  monthlyHistory.forEach((r: any) => {
    if (r.clockIn) {
      presentDaysThisMonth++;
      const clockInTime = new Date(r.clockIn);
      const hours = clockInTime.getHours();
      const minutes = clockInTime.getMinutes();

      totalArrivalMinutes += (hours * 60 + minutes);
      arrivalCount++;

      // Server tags the record "late" against the company's configured
      // grace period at clock-in time (see attendance.service.ts policy).
      if (r.status === 'late') {
        lateEntries++;
      }
    }
  });

  const avgArrivalMinutes = arrivalCount > 0 ? Math.round(totalArrivalMinutes / arrivalCount) : 0;
  const avgArrivalHours = Math.floor(avgArrivalMinutes / 60);
  const avgArrivalMins = avgArrivalMinutes % 60;
  const avgArrivalAmPm = avgArrivalHours >= 12 ? 'PM' : 'AM';
  const displayAvgArrivalHours = avgArrivalHours > 12 ? avgArrivalHours - 12 : (avgArrivalHours === 0 ? 12 : avgArrivalHours);
  const formattedAvgArrival = arrivalCount > 0 ? `${displayAvgArrivalHours.toString().padStart(2, '0')}:${avgArrivalMins.toString().padStart(2, '0')} ${avgArrivalAmPm}` : 'N/A';

  // Working (Mon–Fri) days elapsed so far this month, used as the denominator
  // for the "Present This Month" stat card.
  const workingDaysElapsedThisMonth = (() => {
    const now = new Date();
    const lastDay = now.getDate();
    let count = 0;
    for (let day = 1; day <= lastDay; day++) {
      const dow = new Date(statsYear, statsMonth, day).getDay();
      if (dow !== 0 && dow !== 6) count++;
    }
    return count;
  })();

  useEffect(() => {
    const ticker = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(ticker);
  }, []);

  // Timer logic
  useEffect(() => {
    let interval: any;
    const previousSeconds = Math.floor(totalWorkHours * 3600);

    if (isClockedIn && activeSession?.clockIn) {
      const startMs = new Date(activeSession.clockIn).getTime();
      interval = setInterval(() => {
        setTimer(previousSeconds + Math.floor((Date.now() - startMs) / 1000));
      }, 1000);
    } else {
      setTimer(previousSeconds);
    }
    return () => clearInterval(interval);
  }, [isClockedIn, activeSession, totalWorkHours]);

  // Network Status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (offlineQueue.length > 0) {
        // Mock sync
        console.log("Syncing offline data...", offlineQueue);
        setOfflineQueue([]);
        // Optional: show toast "Synced X records"
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [offlineQueue]);

  // Geolocation
  useEffect(() => {
    if (showClockModal && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
              headers: {
                'Accept-Language': 'en-US,en;q=0.9'
              }
            });
            const data = await response.json();
            setLocation({
              lat,
              lng,
              address: data.display_name || "Location verified",
            });
          } catch (e) {
            setLocation({
              lat,
              lng,
              address: "Location verified",
            });
          }
        },
        async (error) => {
          // If browser GPS fails, fallback to IP-based Geolocation to guarantee a location
          try {
            const ipResponse = await fetch('https://ipapi.co/json/');
            const ipData = await ipResponse.json();
            
            if (ipData && ipData.latitude && ipData.longitude) {
              setLocation({
                lat: ipData.latitude,
                lng: ipData.longitude,
                address: `${ipData.city}, ${ipData.region} (IP Approx)`,
              });
            } else {
              throw new Error("IP data invalid");
            }
          } catch (ipError) {
            setLocation({
              lat: 0,
              lng: 0,
              address: "Location Unknown (Check Network)",
            });
          }
        },
        { timeout: 15000, enableHighAccuracy: false, maximumAge: Infinity }
      );
    } else if (showClockModal) {
      setLocation({
        lat: 0,
        lng: 0,
        address: "Geolocation not supported by browser",
      });
    }
  }, [showClockModal]);

  const handleClockAction = (note: string) => {
    const actionData = {
      location: location?.address || "Unknown Location",
      latitude: location?.lat || null,
      longitude: location?.lng || null,
      notes: note
    };
    const action = isClockedIn ? "clock-out" : "clock-in";
    const timestamp = new Date().toISOString();
    if (!isClockedIn) {
      clockInMutation.mutate(actionData, {
        onSuccess: () => {
          setShowConfetti(true);
          if (window.navigator && window.navigator.vibrate) navigator.vibrate([200, 100, 200]);
          setTimeout(() => setShowConfetti(false), 3000);
          setShowClockModal(false);
        }
      });
    } else {
      clockOutMutation.mutate(actionData, {
        onSuccess: () => setShowClockModal(false)
      });
    }
  };

  const formatTimer = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m worked`;
  };

  const formatHoursDecimal = (hours: number | undefined | null) => {
    const total = hours || 0;
    const h = Math.floor(total);
    const m = Math.round((total - h) * 60);
    return `${h}h ${m}m`;
  };

  const handleExportMonthlyCsv = () => {
    const rows = [
      ["Date", "Status", "Clock In", "Clock Out", "Work Hours", "Overtime", "Notes"],
      ...monthlyHistory.map((r: any) => [
        r.date,
        r.status || "",
        r.clockIn ? new Date(r.clockIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "",
        r.clockOut ? new Date(r.clockOut).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "",
        (r.workHours || 0).toFixed(2),
        (r.overtime || 0).toFixed(2),
        (r.note || "").replace(/"/g, '""'),
      ]),
    ];
    const csv = rows.map((row) => row.map((cell: string) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-report-${new Date().toISOString().slice(0, 7)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const clockTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const renderClock = () => (
    <div className="grid grid-cols-1 items-start gap-6 pb-12 lg:grid-cols-3">
      <section className="card flex flex-col items-center p-6 text-center lg:col-span-2">
        <p className="mt-6 text-sm text-slate-500">
          {currentTime.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">
          {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </p>
        <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
          <span className={`h-2 w-2 rounded-full ${isClockedIn ? "bg-emerald-600" : "bg-slate-300"}`} />
          {isClockedIn && activeSession?.clockIn
            ? `Clocked in since ${clockTime(activeSession.clockIn)}, ${formatTimer(timer)}`
            : "Not clocked in"}
        </p>
        <button
          onClick={() => setShowClockModal(true)}
          className={`btn mt-6 h-12 w-full max-w-xs ${isClockedIn ? "btn-danger" : "btn-primary"}`}
        >
          <Clock size={16} />
          {isClockedIn ? "Clock out" : "Clock in"}
        </button>
        <p className="mb-6 mt-3 flex items-center gap-1 text-xs text-slate-500">
          {isOnline ? <MapPin size={16} /> : <WifiOff size={16} className="text-rose-600" />}
          {isOnline ? (location ? location.address : "Finding your location…") : "You’re offline"}
        </p>
      </section>

      <div className="space-y-6">
        <Section title="Today">
          {todaySessions.length === 0 && <EmptyNote>No clock-ins yet.</EmptyNote>}
          <ul className="space-y-3 text-sm">
            {todaySessions.map((session: any) => (
              <React.Fragment key={session.id}>
                <li className="flex justify-between gap-4">
                  <span>
                    <span className="block font-medium text-slate-900">Clocked in</span>
                    <span className="text-slate-500">{session.locationIn || "Unknown location"}</span>
                  </span>
                  <span className="tabular-nums text-slate-900">{clockTime(session.clockIn)}</span>
                </li>
                {session.clockOut && (
                  <li className="flex justify-between gap-4">
                    <span>
                      <span className="block font-medium text-slate-900">Clocked out</span>
                      <span className="text-slate-500">{session.workHours}h worked</span>
                    </span>
                    <span className="tabular-nums text-slate-900">{clockTime(session.clockOut)}</span>
                  </li>
                )}
              </React.Fragment>
            ))}
          </ul>
        </Section>

        <Section title="This month">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Days present</dt>
              <dd className="font-medium tabular-nums text-slate-900">
                {presentDaysThisMonth} / {workingDaysElapsedThisMonth}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Average arrival</dt>
              <dd className="font-medium tabular-nums text-slate-900">{formattedAvgArrival}</dd>
            </div>
          </dl>
        </Section>
      </div>
    </div>
  );

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const currentMonthStr = currentMonth.toString().padStart(2, '0');
  const monthName = new Date().toLocaleString('default', { month: 'long' });
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

  // Helper to get status for a date
  const getDayData = (dateStr: string) => {
    return attendanceData?.history?.find((r: any) => r.date === dateStr) || null;
  };

  const getStatusForDate = (day: number) => {
    const dateStr = `${currentYear}-${currentMonthStr}-${day.toString().padStart(2, "0")}`;
    const entry = getDayData(dateStr);
    if (entry) return entry.status;

    // Fallback logic
    const dateObj = new Date(currentYear, currentMonth - 1, day);
    const dayOfWeek = dateObj.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) return "weekend";
    return dateObj > new Date() ? "weekend" : "absent";
  };

  const selectedDayData = getDayData(selectedDate);

  const renderCalendar = () => (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Attendance Calendar
              </h2>
              <p className="text-sm text-slate-500 font-medium">
                {monthName} {currentYear}
              </p>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-ghost btn-icon btn-sm">
                <ChevronLeft size={20} />
              </button>
              <button className="btn btn-ghost btn-icon btn-sm">
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-4 mb-6">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <div
                key={day}
                className="text-center text-xs font-medium text-slate-400"
              >
                {day}
              </div>
            ))}
            {(() => {
              const startDayOfWeek = (new Date(currentYear, currentMonth - 1, 1).getDay() + 6) % 7;
              return Array.from({ length: startDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="h-16" />
              ));
            })()}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = `${currentYear}-${currentMonthStr}-${day.toString().padStart(2, "0")}`;
              const status = getStatusForDate(day);
              const isSelected = selectedDate === dateStr;

              const colors: any = {
                present: "bg-emerald-50 text-emerald-700 border-emerald-100",
                "present-half":
                  "bg-emerald-50 text-emerald-300 border-emerald-50",
                absent: "bg-rose-50 text-rose-600 border-rose-100",
                leave: "bg-indigo-50 text-indigo-600 border-indigo-100",
                late: "bg-amber-50 text-amber-700 border-amber-100",
                holiday: "bg-indigo-50 text-indigo-600 border-indigo-100",
                weekend: "bg-slate-50 text-slate-400 border-slate-200",
              };

              return (
                <motion.button
                  key={day}
                  whileHover={{ scale: 1.1 }}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`h-16 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all ${colors[status]} ${isSelected ? "ring-4 ring-indigo-100 z-10 scale-110" : ""}`}
                >
                  <span className="text-sm font-semibold">{day}</span>
                  <div
                    className={`w-1 h-1 rounded-full ${status === "absent" ? "bg-rose-500" : "bg-current opacity-30"}`}
                  />
                </motion.button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-6 pt-6 border-t border-slate-200">
            {[
              { label: "Present", color: "bg-emerald-500" },
              { label: "Late", color: "bg-amber-500" },
              { label: "Absent", color: "bg-rose-500" },
              { label: "Leave", color: "bg-indigo-500" },
              { label: "Holiday", color: "bg-indigo-500" },
            ].map((l) => (
              <div key={l.label} className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${l.color}`} />
                <span className="text-xs font-medium text-slate-500">
                  {l.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Detail Panel */}
        <div className="space-y-6">
          <section className="bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden transition-all">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Date Insight
              </h3>
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg">
                {selectedDate}
              </span>
            </div>

            {selectedDayData ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs font-medium text-slate-500 mb-2">
                      Clock In
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {selectedDayData.clockIn
                        ? new Date(selectedDayData.clockIn).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" },
                          )
                        : "--:--"}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs font-medium text-slate-500 mb-2">
                      Clock Out
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {selectedDayData.clockOut
                        ? new Date(selectedDayData.clockOut).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" },
                          )
                        : "Active"}
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-xs font-medium">
                    <span className="text-slate-500">
                      Status
                    </span>
                    <span className="text-slate-900">
                      {humanize(selectedDayData.status) || "Present"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-medium">
                    <span className="text-slate-500">
                      Total Work Hours
                    </span>
                    <span className="text-slate-900">
                      {formatHoursDecimal(selectedDayData.workHours)}
                    </span>
                  </div>
                  {selectedDayData.overtime > 0 && (
                    <div className="flex justify-between items-center text-xs font-medium">
                      <span className="text-slate-500">
                        Overtime
                      </span>
                      <span className="text-indigo-600">
                        {formatHoursDecimal(selectedDayData.overtime)}
                      </span>
                    </div>
                  )}
                </div>
                {selectedDayData.note && (
                  <div className="p-6 bg-indigo-50/50 rounded-xl border border-indigo-100 flex items-start gap-4">
                    <FileText size={16} className="text-indigo-600 mt-1" />
                    <div>
                      <p className="text-xs font-medium text-indigo-600 mb-1">
                        Entry Notes
                      </p>
                      <p className="text-xs font-medium text-indigo-800">
                        "{selectedDayData.note}"
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-6 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-lg flex items-center justify-center mx-auto mb-4 text-slate-400">
                  <CalendarIcon size={20} />
                </div>
                <p className="text-slate-500 text-xs font-medium">
                  No attendance record found for this date.
                </p>
              </div>
            )}
          </section>

          <section className="card p-6 relative text-slate-900">
            <h4 className="text-base font-semibold mb-6 text-indigo-600">
              Monthly Stats
            </h4>
            <div className="space-y-6">
              {[
                {
                  label: "Avg Arrival",
                  val: formattedAvgArrival,
                  color: "text-amber-700",
                },
                {
                  label: "Total Hours",
                  val: `${totalMonthlyHours.toFixed(1)}h`,
                  color: "text-emerald-700",
                },
                { label: "Overtime", val: `${totalMonthlyOvertime.toFixed(1)}h`, color: "text-indigo-600" },
                {
                  label: "Late Entries",
                  val: `${lateEntries} Times`,
                  color: "text-rose-600",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="flex justify-between items-center border-b border-slate-200 pb-4 last:border-0"
                >
                  <span className="text-xs font-medium text-slate-500">
                    {s.label}
                  </span>
                  <span className={`text-base font-semibold ${s.color}`}>
                    {s.val}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  const renderOvertime = () => (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Overtime & Extensions
          </h2>
          <p className="text-sm text-slate-500 font-medium">
            Log additional work hours for approval and compensation.
          </p>
        </div>
        <button className="btn btn-primary">
          <Plus size={20}  /> Log New Request
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Overtime Form */}
        <section className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
          <h3 className="text-sm font-semibold text-slate-500 mb-4">
            Request Overtime
          </h3>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="label">
                Date
              </label>
              <input
                type="date"
                value={otDate}
                onChange={(e) => setOtDate(e.target.value)}
                className="field"
              />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="label">
                  From
                </label>
                <input
                  type="time"
                  value={otFrom}
                  onChange={(e) => setOtFrom(e.target.value)}
                  className="field"
                />
              </div>
              <div className="space-y-2">
                <label className="label">
                  To
                </label>
                <input
                  type="time"
                  value={otTo}
                  onChange={(e) => setOtTo(e.target.value)}
                  className="field"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="label">
                Reason / Project
              </label>
              <textarea
                rows={3}
                value={otReason}
                onChange={(e) => setOtReason(e.target.value)}
                placeholder="e.g. Critical bug fix for V2 release..."
                className="field resize-none"
              />
            </div>
            <div className="space-y-2">
              <label className="label">
                Expected Deliverable
              </label>
              <input
                type="text"
                value={otDeliverable}
                onChange={(e) => setOtDeliverable(e.target.value)}
                placeholder="e.g. Merged PR #829"
                className="field"
              />
            </div>
            <button 
              onClick={handleOvertimeSubmit}
              disabled={submitOvertimeMutation.isPending}
              className="btn btn-primary w-full">
              {submitOvertimeMutation.isPending ? "Submitting..." : "Submit for Approval"}
            </button>
          </div>
        </section>

        {/* History / Status */}
        <section className="space-y-6">
          <h3 className="text-sm font-semibold text-slate-500 mb-4">
            My Requests
          </h3>
          <div className="space-y-4">
            {overtimeRequests.map((ot) => (
              <div
                key={ot.id}
                className="bg-white p-6 rounded-xl border border-slate-200 relative group"
              >
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">
                      {ot.date}
                    </p>
                    <h4 className="text-base font-semibold text-slate-900">
                      {ot.hours} Hours Logged
                    </h4>
                  </div>
                  <span
                    className={`px-4 py-2 rounded-lg text-xs font-medium ${
                      ot.status === "approved"
                        ? "bg-emerald-50 text-emerald-700"
                        : ot.status === "rejected"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {humanize(ot.status)}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-500 mb-6">
                  "{ot.reason}"
                </p>
                <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                  <div className="flex-1 min-w-0">
                    {ot.status === "pending" ? (
                      <p className="text-xs font-medium text-amber-700 flex items-center gap-2">
                        <Clock size={16} /> Awaiting manager review
                      </p>
                    ) : (
                      <p className="text-xs font-medium text-slate-500 truncate">
                        {ot.managerComment
                          ? `"${ot.managerComment}"`
                          : ot.status === "approved"
                            ? "Approved by your manager"
                            : "Declined by your manager"}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {overtimeRequests.length === 0 && (
              <div className="p-6 text-center bg-white rounded-xl border border-dashed border-slate-200">
                <p className="text-xs font-medium text-slate-500">
                  No overtime requests yet.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6">
        <PageHeader title="Attendance" />

        <div className="tabs">
          {[
            { id: "clock", name: "Today", icon: <Clock size={16} /> },
            {
              id: "calendar",
              name: "Calendar",
              icon: <CalendarDays size={16} />,
            },
            {
              id: "overtime",
              name: "Overtime",
              icon: <TrendingUp size={16} />,
            },
            { id: "reports", name: "Reports", icon: <FileText size={16} /> },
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
          {activeTab === "clock" && renderClock()}
          {activeTab === "calendar" && renderCalendar()}
          {activeTab === "overtime" && renderOvertime()}
          {activeTab === "reports" && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col items-center justify-center text-center">
              <div className="w-32 h-32 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-300 mb-6">
                <FileText size={24}  />
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-4">
                Attendance Analytics
              </h3>
              <p className="text-slate-500 max-w-sm font-medium text-base">
                {monthName} {currentYear} summary for reimbursement or audit
                purposes.
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8 w-full max-w-2xl">
                {[
                  { label: "Present Days", val: presentDaysThisMonth },
                  { label: "Total Hours", val: `${totalMonthlyHours.toFixed(1)}h` },
                  { label: "Overtime", val: `${totalMonthlyOvertime.toFixed(1)}h` },
                  { label: "Late Entries", val: lateEntries },
                ].map((s) => (
                  <div key={s.label} className="bg-slate-50 p-6 rounded-xl text-center">
                    <p className="text-2xl font-semibold text-slate-900">{s.val}</p>
                    <p className="text-xs font-medium text-slate-500 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-4 mt-8">
                <button
                  onClick={handleExportMonthlyCsv}
                  disabled={monthlyHistory.length === 0}
                  className="btn btn-primary"
                >
                  <Download size={20} /> Export Monthly CSV
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Action Modal */}
      <AnimatePresence>
        {showClockModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowClockModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-xl shadow-xl overflow-hidden text-center"
            >
              <div
                className={`p-6 text-white ${isClockedIn ? "bg-rose-600" : "bg-emerald-700"}`}
              >
                <div className="w-20 h-20 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                  <BadgeCheck size={24} className="text-white" />
                </div>
                <h2 className="text-xl font-semibold mb-1">
                  Confirm {isClockedIn ? "Clock Out" : "Clock In"}
                </h2>
                <p className="text-white/70 text-sm font-medium">
                  {currentTime.toLocaleTimeString()} at ZenHR HQ
                </p>
              </div>
              <div className="p-6 space-y-6">
                <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-4">
                  <MapPin className="text-indigo-600" />
                  <div className="text-left">
                    <p className="text-xs font-medium text-slate-500">
                      Detected Location
                    </p>
                    <p className="text-xs font-medium text-slate-700">
                      {location
                        ? `${location.lat.toFixed(4)}° N, ${location.lng.toFixed(4)}° E`
                        : "Acquiring location..."}
                    </p>
                    <p className="text-xs text-emerald-700 font-medium">
                      {location?.address}
                    </p>
                  </div>
                </div>
                <textarea
                  rows={3}
                  id="clock-note"
                  placeholder="Add a note (e.g. Working from client site...)"
                  className="field resize-none"
                  ref={noteRef}
                />
                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      handleClockAction(
                        noteRef.current?.value || "Regular entry",
                      );
                    }}
                    className={`flex-1 py-4 rounded-xl font-medium text-sm transition-all ${
                      isClockedIn
                        ? "bg-rose-600 text-white"
                        : "bg-emerald-700 text-white"
                    }`}
                  >
                    Confirm Action
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Celebration Overlay */}
      <AnimatePresence>
        {showConfetti && (
          <div className="fixed inset-0 z-[150] pointer-events-none flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white/90 p-6 rounded-xl border border-white/50 text-center relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-indigo-500/10" />
              <motion.div
                className="mb-6 relative z-10"
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
              >
                <div className="w-24 h-24 bg-gradient-to-tr from-amber-400 to-amber-500 rounded-full flex items-center justify-center mx-auto text-white">
                  <PartyPopper size={24}  />
                </div>
              </motion.div>
              <h2 className="text-xl font-semibold text-slate-900 mb-2 relative z-10">
                Awesome Work!
              </h2>
              <p className="text-slate-500 font-semibold relative z-10">
                You're all set for today.
              </p>
              <div className="absolute inset-0 z-0">
                {/* Simple CSS particle simulation could go here, or just rely on the modal vibe */}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Attendance;

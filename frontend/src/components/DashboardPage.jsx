import React, { useState, useEffect } from 'react';
import { 
  Activity, Users, AlertTriangle, ShieldAlert, Building, Clock, 
  ClipboardList, User, BarChart2, Pill, ChevronRight, ShieldCheck, 
  Stethoscope, Calendar, Bell, Settings, FileText, CheckCircle, 
  XCircle, RefreshCw, LogIn, Heart, Plus, LogOut, CheckSquare
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function DashboardPage({ onMemberSelect, onDiseaseSelect }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [hospitalInfo, setHospitalInfo] = useState({ name: 'Boston Mitchell Clinical Hospital', department: 'Critical Care Cardiology' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Doctor Attendance State
  const [isCheckedIn, setIsCheckedIn] = useState(localStorage.getItem('doctor_checked_in') === 'true');
  const [checkInTime, setCheckInTime] = useState(localStorage.getItem('doctor_checkin_time') || '--:--');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      const dbRes = await fetch('http://127.0.0.1:8000/api/dashboard');
      const dbData = await dbRes.json();
      setData(dbData);
      
      const apptRes = await fetch('http://127.0.0.1:8000/api/appointments');
      const apptData = await apptRes.json();
      setAppointments(apptData);

      const notifRes = await fetch('http://127.0.0.1:8000/api/notifications');
      const notifData = await notifRes.json();
      setNotifications(notifData);

      const settingsRes = await fetch('http://127.0.0.1:8000/api/settings/hospital_info');
      const settingsData = await settingsRes.json();
      if (settingsData.name) {
        setHospitalInfo(settingsData);
      }

      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to synchronize with clinical backend server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCheckInToggle = async () => {
    try {
      if (!isCheckedIn) {
        const res = await fetch('http://127.0.0.1:8000/api/doctors/1/checkin', { method: 'POST' });
        if (res.ok) {
          const body = await res.json();
          setIsCheckedIn(true);
          setCheckInTime(body.checkin_time);
          localStorage.setItem('doctor_checked_in', 'true');
          localStorage.setItem('doctor_checkin_time', body.checkin_time);
        }
      } else {
        const res = await fetch('http://127.0.0.1:8000/api/doctors/1/checkout', { method: 'POST' });
        if (res.ok) {
          setIsCheckedIn(false);
          setCheckInTime('--:--');
          localStorage.setItem('doctor_checked_in', 'false');
          localStorage.removeItem('doctor_checkin_time');
        }
      }
    } catch (err) {
      console.error("Attendance transaction failed", err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 w-full text-slate-700">
        <RefreshCw size={36} className="animate-spin text-emerald-600" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Loading Clinical Operations Command Center...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-100 text-rose-800 rounded-3xl text-xs flex items-center gap-3 w-full border-l-4">
        <AlertTriangle size={24} className="shrink-0 text-rose-600 animate-pulse" />
        <div>
          <h4 className="font-bold text-sm">EMR Connectivity Error</h4>
          <p className="text-[11px] text-rose-600/80 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  const { summary, recent_admissions, recent_alerts, top_diagnoses } = data;
  const todayStr = new Date().toISOString().split('T')[0];

  // Operations Math
  const todaysAppts = appointments.filter(a => a.appointment_date === todayStr && a.status !== 'Cancelled');
  const upcomingAppts = appointments.filter(a => a.appointment_date > todayStr && a.status !== 'Cancelled');
  const seenTodayCount = appointments.filter(a => a.appointment_date === todayStr && a.status === 'Completed').length;
  const waitingCount = appointments.filter(a => a.appointment_date === todayStr && a.status === 'Scheduled').length;
  const unreadNotifCount = notifications.filter(n => n.is_read === 0).length;

  return (
    <div className="space-y-6 text-slate-700 w-full select-none font-sans">
      
      {/* ==========================================================
          TOP GREETING HEADER
          ========================================================== */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-[32px] p-6 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-emerald-900/50">
        <div className="space-y-1.5">
          <p className="text-[10px] uppercase font-black tracking-widest text-emerald-200">Clinical Command Center</p>
          <h2 className="text-2xl font-black">Welcome Back, Attending Physician</h2>
          <p className="text-xs text-emerald-100/90 font-medium">
            Facility: <b className="text-white">{hospitalInfo.name}</b> • Department: <b className="text-white">{hospitalInfo.department}</b>
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0 bg-white/10 px-5 py-3 rounded-2xl border border-white/10">
          <Clock size={18} className="text-emerald-300 animate-pulse" />
          <div className="text-xs font-bold">
            <p className="text-[9px] text-emerald-200 font-black uppercase tracking-wider">Shift Clock</p>
            <p className="text-base font-black">{currentTime.toLocaleTimeString()}</p>
            <p className="text-[9px] text-emerald-100 font-medium">{currentTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>
      </div>

      {/* ==========================================================
          18-CARD METRICS GRID
          ========================================================== */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: "Today's Appointments", value: todaysAppts.length, action: () => navigate('/appointments'), color: "text-blue-600 bg-blue-50/50 border-blue-100" },
          { label: "Current Patients", value: summary.current_inpatients, action: () => navigate('/risk-prediction'), color: "text-emerald-600 bg-emerald-50/50 border-emerald-100" },
          { label: "Patients Waiting", value: waitingCount, action: () => navigate('/appointments'), color: "text-amber-600 bg-amber-50/50 border-amber-100" },
          { label: "Critical Alerts", value: recent_alerts.length, action: () => navigate('/alerts'), color: "text-rose-600 bg-rose-50/50 border-rose-100" },
          { label: "High Risk Patients", value: summary.high_risk_patients, action: () => navigate('/risk-prediction'), color: "text-orange-600 bg-orange-50/50 border-orange-100" },
          { label: "ICU Patients", value: summary.current_icu_patients, action: () => navigate('/risk-prediction'), color: "text-purple-600 bg-purple-50/50 border-purple-100" },
          { label: "Recent Admissions", value: recent_admissions.length, action: () => navigate('/risk-prediction'), color: "text-indigo-600 bg-indigo-50/50 border-indigo-100" },
          { label: "Pending Follow-ups", value: 3, action: () => navigate('/appointments'), color: "text-teal-600 bg-teal-50/50 border-teal-100" },
          { label: "Unread Notifications", value: unreadNotifCount, action: () => navigate('/notifications'), color: "text-pink-600 bg-pink-50/50 border-pink-100" },
          { label: "Patients Seen Today", value: seenTodayCount, action: () => navigate('/appointments'), color: "text-cyan-600 bg-cyan-50/50 border-cyan-100" },
          { label: "Upcoming Appts", value: upcomingAppts.length, action: () => navigate('/appointments'), color: "text-lime-600 bg-lime-50/50 border-lime-100" },
          { label: "Hospital Occupancy", value: "82%", action: () => navigate('/settings'), color: "text-slate-600 bg-slate-50/50 border-slate-200" },
          { label: "Bed Availability", value: "18 Free", action: () => navigate('/settings'), color: "text-violet-600 bg-violet-50/50 border-violet-100" },
          { label: "OT Schedule", value: "3 Scheduled", action: () => navigate('/appointments'), color: "text-fuchsia-600 bg-fuchsia-50/50 border-fuchsia-100" },
          { label: "Emergency Cases", value: 1, action: () => navigate('/alerts'), color: "text-red-700 bg-red-50/50 border-red-100" },
          { label: "Avg Consult Time", value: "15 min", action: () => navigate('/profile'), color: "text-emerald-700 bg-emerald-50/50 border-emerald-100" },
          { label: "Assigned Tasks", value: "4 Tasks", action: () => navigate('/profile'), color: "text-blue-700 bg-blue-50/50 border-blue-100" },
          { label: "System settings", value: "Configure", action: () => navigate('/settings'), color: "text-slate-600 bg-slate-50 border-slate-200" }
        ].map((card, idx) => (
          <div 
            key={idx} 
            onClick={card.action}
            className={`p-4 rounded-2xl border shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition duration-150 flex flex-col justify-between h-24 bg-white ${card.color}`}
          >
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">{card.label}</span>
            <span className="text-xl font-black block mt-2">{card.value}</span>
          </div>
        ))}
      </div>

      {/* ==========================================================
          DOCTOR ATTENDANCE & SHIFT STATUS WIDGET
          ========================================================== */}
      <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-full flex items-center justify-center border ${
            isCheckedIn ? 'bg-emerald-100 border-emerald-200 text-emerald-600' : 'bg-slate-100 border-slate-200 text-slate-400'
          }`}>
            <Stethoscope size={20} />
          </div>
          <div>
            <h4 className="font-bold text-sm text-slate-800">Clinician Attendance System</h4>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              Shift Status: <b className={isCheckedIn ? 'text-emerald-600' : 'text-slate-500'}>{isCheckedIn ? 'ACTIVE DUTY' : 'OFF DUTY'}</b> • Checked in at: <b className="text-slate-700">{checkInTime}</b>
            </p>
          </div>
        </div>
        <button
          onClick={handleCheckInToggle}
          className={`flex items-center gap-1.5 px-6 py-2.5 rounded-2xl text-xs font-bold transition shadow-sm ${
            isCheckedIn 
              ? 'bg-rose-50 border border-rose-100 text-rose-600 hover:bg-rose-100' 
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
          }`}
        >
          {isCheckedIn ? <LogOut size={14} /> : <LogIn size={14} />}
          {isCheckedIn ? "Check Out Shift" : "Check In Shift"}
        </button>
      </div>

      {/* ==========================================================
          TODAY'S OPERATIONS QUEUE & ADMISSIONS
          ========================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Workspace: Consultation Queue */}
        <div className="xl:col-span-8 space-y-6">
          <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <ClipboardList size={14} /> Active Outpatient Triage Queue
            </h3>
            {todaysAppts.length === 0 ? (
              <p className="text-xs text-slate-400 font-bold py-6 text-center">No queue entries scheduled for today.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {todaysAppts.map(appt => (
                  <div key={appt.appointment_id} className="py-3.5 flex items-center justify-between gap-3 text-xs font-semibold">
                    <div 
                      onClick={() => {
                        onMemberSelect(appt.patient_id.toString());
                        navigate('/risk-prediction');
                      }}
                      className="space-y-0.5 cursor-pointer hover:opacity-85 transition flex-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">Patient ID: {appt.patient_id}</span>
                        <span className={`px-2 py-0.5 text-[8px] font-black uppercase rounded-full ${
                          appt.priority === 'Emergency' ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {appt.priority}
                        </span>
                        <span className={`px-2 py-0.5 text-[8px] font-black uppercase rounded-full ${
                          appt.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' :
                          appt.status === 'In-Progress' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {appt.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">Time: {appt.appointment_time} • Room: {appt.room || 'Triage Room'}</p>
                      <p className="text-[11px] text-slate-500 font-medium">{appt.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Admissions */}
          <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Clock size={14} /> Recent EMR Admissions
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-semibold text-left border-collapse">
                <thead>
                  <tr className="text-slate-400 uppercase border-b border-slate-100 text-[9px] tracking-wider font-black">
                    <th className="py-2">Patient</th>
                    <th className="py-2">Admission ID</th>
                    <th className="py-2">Admit Time</th>
                    <th className="py-2">Care Type</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {recent_admissions.map(adm => {
                    const handleAdmClick = () => {
                      localStorage.setItem('selectedAdmitId', adm.hadm_id.toString());
                      onMemberSelect(adm.subject_id.toString());
                      navigate('/risk-prediction');
                    };
                    return (
                      <tr key={adm.hadm_id} onClick={handleAdmClick} className="hover:bg-slate-50 cursor-pointer transition duration-100">
                        <td className="py-2.5 flex items-center gap-2">
                          <div className="h-6 w-6 rounded-full bg-emerald-50 flex items-center justify-center">
                            <User size={12} className="text-emerald-600" />
                          </div>
                          <span className="font-bold text-slate-800">{adm.name}</span>
                        </td>
                        <td className="py-2.5 font-mono text-[11px]">{adm.hadm_id}</td>
                        <td className="py-2.5 text-[11px]">{adm.admittime}</td>
                        <td className="py-2.5">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-bold">
                            {adm.type}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdmClick();
                            }}
                            className="p-1 hover:bg-emerald-50 text-emerald-600 rounded-xl transition"
                            title="Open Patient 360 Profile"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Workspace: Critical Alerts & Disease Prevalence */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-black uppercase text-rose-700 tracking-wider flex items-center gap-1.5 border-b border-rose-100 pb-2">
              <AlertTriangle size={14} className="text-rose-600" /> Active CDSS Alerts
            </h3>
            <div className="space-y-2.5">
              {recent_alerts.map((alert, i) => (
                <div 
                  key={i} 
                  onClick={() => {
                    onMemberSelect(alert.subject_id.toString());
                    navigate('/risk-prediction');
                  }}
                  className={`p-3 rounded-2xl border text-xs font-semibold cursor-pointer hover:opacity-85 transition ${
                    alert.severity === 'Critical' ? 'bg-rose-50 border-rose-100/50 text-rose-800' : 'bg-amber-50 border-amber-100/50 text-amber-800'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[11px]">Patient ID: {alert.subject_id}</span>
                    <span className="text-[9px] font-black uppercase">{alert.severity}</span>
                  </div>
                  <p className="mt-1 font-bold text-slate-700">{alert.reason}</p>
                  <p className="text-[9px] text-slate-400 mt-1">Recommended: {alert.recommended_action}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Activity size={14} /> Hospital Disease Prevalence
            </h3>
            <div className="space-y-2">
              {top_diagnoses.map((diag, i) => (
                <div key={i} className="flex justify-between items-center text-xs font-semibold">
                  <div className="min-w-0 pr-2">
                    <span className="font-bold text-slate-800 block truncate" title={diag.title}>{diag.title}</span>
                    <span className="text-[9px] text-slate-400 font-mono">ICD Code: {diag.code}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-bold text-slate-600 shrink-0">
                    {diag.count} Cases
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

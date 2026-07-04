import React, { useState, useEffect } from 'react';
import { 
  Calendar, Clock, User, Plus, FileText, CheckCircle, 
  XCircle, AlertCircle, RefreshCw, Layers, ShieldAlert, 
  MapPin, UserCheck, Stethoscope, Play, ShieldCheck, ChevronRight
} from 'lucide-react';
import { getPatients } from '../api';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Navigation / View Tabs
  const [calendarView, setCalendarView] = useState('daily'); // daily, weekly, monthly
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [showWalkinForm, setShowWalkinForm] = useState(false);

  // Form Fields for Scheduling
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState('Routine');
  const [notes, setNotes] = useState('');
  const [room, setRoom] = useState('Room 101');
  const [department, setDepartment] = useState('Cardiology');

  // Walk-in fields
  const [walkinPatientId, setWalkinPatientId] = useState('');
  const [walkinDoctorId, setWalkinDoctorId] = useState('1');
  const [walkinReason, setWalkinReason] = useState('Urgent consultation');
  const [walkinPriority, setWalkinPriority] = useState('Urgent');
  const [walkinRoom, setWalkinRoom] = useState('Triage A');
  const [walkinDept, setWalkinDept] = useState('Emergency Dept');

  // Reschedule state
  const [reschedulingId, setReschedulingId] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const apptsRes = await fetch('http://127.0.0.1:8000/api/appointments');
      const apptsData = await apptsRes.json();
      setAppointments(apptsData);

      const docsRes = await fetch('http://127.0.0.1:8000/api/doctors');
      const docsData = await docsRes.json();
      setDoctors(docsData);

      const ptsData = await getPatients(50);
      setPatients(ptsData);
    } catch (err) {
      console.error("Error fetching appointments page data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    if (!patientId || !doctorId || !date || !time) {
      alert("Please fill in all required fields.");
      return;
    }
    try {
      const res = await fetch('http://127.0.0.1:8000/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: parseInt(patientId),
          doctor_id: parseInt(doctorId),
          appointment_date: date,
          appointment_time: time,
          reason,
          priority,
          notes,
          room,
          department
        })
      });
      if (res.ok) {
        setShowScheduleForm(false);
        resetForm();
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterWalkin = async (e) => {
    e.preventDefault();
    if (!walkinPatientId) {
      alert("Please choose a patient.");
      return;
    }
    try {
      const res = await fetch('http://127.0.0.1:8000/api/appointments/walk-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: parseInt(walkinPatientId),
          doctor_id: parseInt(walkinDoctorId),
          reason: walkinReason,
          priority: walkinPriority,
          room: walkinRoom,
          department: walkinDept
        })
      });
      if (res.ok) {
        setShowWalkinForm(false);
        setWalkinPatientId('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/appointments/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRescheduleSubmit = async (e, id) => {
    e.preventDefault();
    if (!newDate || !newTime) return;
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/appointments/${id}/reschedule`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_date: newDate,
          appointment_time: newTime
        })
      });
      if (res.ok) {
        setReschedulingId(null);
        setNewDate('');
        setNewTime('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setPatientId('');
    setDoctorId('');
    setDate('');
    setTime('');
    setReason('');
    setNotes('');
  };

  // Date helpers
  const todayStr = new Date().toISOString().split('T')[0];
  const nextWeekDate = new Date();
  nextWeekDate.setDate(nextWeekDate.getDate() + 7);
  const nextWeekStr = nextWeekDate.toISOString().split('T')[0];

  const nextMonthDate = new Date();
  nextMonthDate.setDate(nextMonthDate.getDate() + 30);
  const nextMonthStr = nextMonthDate.toISOString().split('T')[0];

  // Calendar views filters
  const viewFilteredAppointments = appointments.filter(a => {
    if (calendarView === 'daily') {
      return a.appointment_date === todayStr;
    } else if (calendarView === 'weekly') {
      return a.appointment_date >= todayStr && a.appointment_date <= nextWeekStr;
    } else {
      return a.appointment_date >= todayStr && a.appointment_date <= nextMonthStr;
    }
  });

  return (
    <div className="space-y-6 text-slate-700 w-full select-none font-sans">
      
      {/* Appointment Center Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm">
          <span className="text-[9px] uppercase font-bold text-slate-400 block">Today's Total Queue</span>
          <p className="text-2xl font-black text-slate-800 mt-1">
            {appointments.filter(a => a.appointment_date === todayStr && a.status !== 'Cancelled').length}
          </p>
        </div>
        <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm">
          <span className="text-[9px] uppercase font-bold text-slate-400 block">In-Progress Consultations</span>
          <p className="text-2xl font-black text-blue-600 mt-1">
            {appointments.filter(a => a.status === 'In-Progress').length}
          </p>
        </div>
        <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm">
          <span className="text-[9px] uppercase font-bold text-slate-400 block">Completed Today</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            {appointments.filter(a => a.appointment_date === todayStr && a.status === 'Completed').length}
          </p>
        </div>
        <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm">
          <span className="text-[9px] uppercase font-bold text-slate-400 block">Emergency Admissions</span>
          <p className="text-2xl font-black text-rose-600 mt-1">
            {appointments.filter(a => a.priority === 'Emergency' && a.status !== 'Completed').length}
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Main Workstation Queue/Calendar List */}
        <div className="flex-1 bg-white border border-emerald-100 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-100 pb-4 gap-4">
            
            {/* View selectors */}
            <div className="flex gap-1 bg-slate-50 border rounded-2xl p-1">
              {[
                { id: 'daily', label: "Daily Queue" },
                { id: 'weekly', label: "Weekly View" },
                { id: 'monthly', label: "Monthly View" }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setCalendarView(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    calendarView === tab.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowWalkinForm(true);
                  setShowScheduleForm(false);
                }}
                className="flex items-center gap-1 px-4 py-2.5 border border-emerald-600 hover:bg-emerald-50 text-emerald-700 text-xs font-bold rounded-2xl transition"
              >
                <UserCheck size={14} /> Walk-in Intake
              </button>
              <button
                onClick={() => {
                  setShowScheduleForm(true);
                  setShowWalkinForm(false);
                }}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-2xl transition shadow-md"
              >
                <Plus size={14} /> Schedule Visit
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-10">
              <RefreshCw size={24} className="animate-spin text-emerald-600 mx-auto" />
              <p className="text-xs text-slate-400 mt-2 font-bold">Querying appointments from SQLite...</p>
            </div>
          ) : viewFilteredAppointments.length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-bold text-xs uppercase tracking-wider">
              No appointments found in the selected {calendarView} range.
            </div>
          ) : (
            <div className="space-y-3">
              {viewFilteredAppointments.map(appt => (
                <div key={appt.appointment_id} className="border border-slate-100 rounded-2xl p-4 hover:bg-slate-50/50 transition">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-sm">Patient ID: {appt.patient_id}</span>
                        <span className={`px-2 py-0.5 text-[8px] font-black uppercase rounded-full ${
                          appt.priority === 'Emergency' ? 'bg-red-100 text-red-700 border border-red-200 animate-pulse' :
                          appt.priority === 'Urgent' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'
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
                      <p className="text-xs font-semibold text-slate-600">Reason: {appt.reason}</p>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-400 text-[10px] font-bold">
                        <span className="flex items-center gap-0.5"><Calendar size={12} /> {appt.appointment_date}</span>
                        <span className="flex items-center gap-0.5"><Clock size={12} /> {appt.appointment_time}</span>
                        <span className="flex items-center gap-0.5"><MapPin size={12} /> Room: {appt.room || 'Room 101'} ({appt.department})</span>
                        <span className="flex items-center gap-0.5"><Stethoscope size={12} /> Attending: {appt.doctor_name || 'Dr. Helen Vance'}</span>
                      </div>
                      
                      {appt.checkin_time && (
                        <p className="text-[10px] text-slate-500 font-bold">
                          Check-in: <b className="text-slate-700">{appt.checkin_time}</b> {appt.checkout_time && <>• Check-out: <b className="text-slate-700">{appt.checkout_time}</b></>}
                        </p>
                      )}
                    </div>

                    {/* Interaction Buttons */}
                    <div className="flex flex-row sm:flex-col gap-2 shrink-0 w-full sm:w-auto justify-end">
                      {appt.status === 'Scheduled' && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(appt.appointment_id, 'In-Progress')}
                            className="flex items-center justify-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold rounded-xl transition shadow-sm"
                          >
                            <Play size={10} /> Check-In / Start
                          </button>
                          <button
                            onClick={() => setReschedulingId(appt.appointment_id)}
                            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] font-bold rounded-xl transition"
                          >
                            Reschedule
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(appt.appointment_id, 'Cancelled')}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold rounded-xl transition"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {appt.status === 'In-Progress' && (
                        <button
                          onClick={() => handleUpdateStatus(appt.appointment_id, 'Completed')}
                          className="flex items-center justify-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold rounded-xl transition shadow-sm"
                        >
                          <ShieldCheck size={10} /> Complete Consultation
                        </button>
                      )}
                    </div>
                  </div>

                  {reschedulingId === appt.appointment_id && (
                    <form onSubmit={(e) => handleRescheduleSubmit(e, appt.appointment_id)} className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                      <div className="flex-1 grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          required
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                          className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs"
                        />
                        <input
                          type="time"
                          required
                          value={newTime}
                          onChange={(e) => setNewTime(e.target.value)}
                          className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs"
                        />
                      </div>
                      <button type="submit" className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition">
                        Confirm
                      </button>
                      <button type="button" onClick={() => setReschedulingId(null)} className="px-3 py-1.5 border border-slate-200 text-slate-600 text-xs font-bold rounded-lg transition font-semibold">
                        Abort
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Form Panels */}
        {showScheduleForm && (
          <div className="w-full lg:w-96 bg-white border border-emerald-100 rounded-[32px] p-6 shadow-sm space-y-4 h-fit shrink-0">
            <h3 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-2">Schedule Outpatient Visit</h3>
            <form onSubmit={handleCreateAppointment} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Select Patient</label>
                <select
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map(p => (
                    <option key={p.subject_id} value={p.subject_id}>Patient {p.subject_id} ({p.gender}, Age {p.age})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Assign Attending Doctor</label>
                <select
                  required
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="">-- Choose Doctor --</option>
                  {doctors.map(d => (
                    <option key={d.doctor_id} value={d.doctor_id}>{d.name} ({d.department})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Time</label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Room</label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Priority Triage</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="Routine">Routine Care</option>
                  <option value="Urgent">Urgent Review</option>
                  <option value="Emergency">Emergency Priority</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Reason for Visit</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chronic chest pain review"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md"
              >
                Schedule Appointment
              </button>
            </form>
          </div>
        )}

        {showWalkinForm && (
          <div className="w-full lg:w-96 bg-white border border-emerald-100 rounded-[32px] p-6 shadow-sm space-y-4 h-fit shrink-0">
            <h3 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-2">Register Walk-in Patient</h3>
            <form onSubmit={handleRegisterWalkin} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Choose Patient ID</label>
                <select
                  required
                  value={walkinPatientId}
                  onChange={(e) => setWalkinPatientId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map(p => (
                    <option key={p.subject_id} value={p.subject_id}>Patient {p.subject_id} ({p.gender}, Age {p.age})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Triage Intake Unit</label>
                <input
                  type="text"
                  value={walkinDept}
                  onChange={(e) => setWalkinDept(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Assigned Room</label>
                  <input
                    type="text"
                    value={walkinRoom}
                    onChange={(e) => setWalkinRoom(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Triage Priority</label>
                  <select
                    value={walkinPriority}
                    onChange={(e) => setWalkinPriority(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="Routine">Routine Walk-in</option>
                    <option value="Urgent">Urgent Consultation</option>
                    <option value="Emergency">Emergency Case</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Symptoms / Chief Complaint</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acute dyspnea, elevated fever"
                  value={walkinReason}
                  onChange={(e) => setWalkinReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md"
              >
                Complete Triage Check-In
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { 
  User, Phone, Mail, Award, Clock, Plus, CheckCircle, 
  RefreshCw, Calendar, FileText, BarChart2, Coffee, 
  CheckSquare, Stethoscope, LogIn, LogOut, ChevronRight
} from 'lucide-react';

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('1');
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Selected Doctor Specific Logs
  const [schedule, setSchedule] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [stats, setStats] = useState(null);

  // Form states (Add Doctor)
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Cardiology');
  const [specialization, setSpecialization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [availability, setAvailability] = useState('Mon-Fri 9AM-5PM');

  // Form states (Leave Request)
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('Annual Medical Conference');

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/doctors');
      const data = await res.json();
      setDoctors(data);
      if (data.length > 0 && !selectedDocId) {
        setSelectedDocId(data[0].doctor_id.toString());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctorSpecificLogs = async (docId) => {
    try {
      const schedRes = await fetch(`http://127.0.0.1:8000/api/doctors/${docId}/schedule`);
      const schedData = await schedRes.json();
      setSchedule(schedData);

      const attRes = await fetch(`http://127.0.0.1:8000/api/doctors/${docId}/attendance`);
      const attData = await attRes.json();
      setAttendance(attData);

      const leaveRes = await fetch(`http://127.0.0.1:8000/api/doctors/${docId}/leaves`);
      const leaveData = await leaveRes.json();
      setLeaves(leaveData);

      const statsRes = await fetch(`http://127.0.0.1:8000/api/doctors/${docId}/stats`);
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch (err) {
      console.error("Failed to query doctor logs", err);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (selectedDocId) {
      fetchDoctorSpecificLogs(selectedDocId);
    }
  }, [selectedDocId]);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    if (!name || !specialization) {
      alert("Doctor Name and Specialization are required.");
      return;
    }
    try {
      const res = await fetch('http://127.0.0.1:8000/api/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, department, specialization, email, phone, availability })
      });
      if (res.ok) {
        setName('');
        setSpecialization('');
        setEmail('');
        setPhone('');
        setAvailability('Mon-Fri 9AM-5PM');
        setShowAddForm(false);
        fetchDoctors();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLeaveRequest = async (e) => {
    e.preventDefault();
    if (!leaveStart || !leaveEnd) {
      alert("Please fill in start and end dates.");
      return;
    }
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/doctors/${selectedDocId}/leaves`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start_date: leaveStart, end_date: leaveEnd, reason: leaveReason })
      });
      if (res.ok) {
        setLeaveStart('');
        setLeaveEnd('');
        fetchDoctorSpecificLogs(selectedDocId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const selectedDoctor = doctors.find(d => d.doctor_id.toString() === selectedDocId) || doctors[0] || {};

  return (
    <div className="space-y-6 text-slate-700 w-full select-none font-sans">
      
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Stethoscope size={22} className="text-emerald-600" /> Physician Resource Directory
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">Manage duty schedules, shift tracking, leaf management, and consultation stats.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-2xl transition shadow-md"
        >
          <Plus size={14} /> Add Physician
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Left Column: List of Doctors */}
        <div className="w-full lg:w-80 shrink-0 bg-white border border-emerald-100 rounded-3xl p-4 shadow-sm space-y-2 h-fit">
          <h3 className="text-[10px] uppercase font-black text-slate-400 tracking-wider px-2">Clinical Staff List</h3>
          
          {loading ? (
            <RefreshCw size={20} className="animate-spin text-emerald-600 mx-auto my-6" />
          ) : (
            <div className="space-y-1.5">
              {doctors.map(doc => {
                const isSel = doc.doctor_id.toString() === selectedDocId;
                return (
                  <div
                    key={doc.doctor_id}
                    onClick={() => setSelectedDocId(doc.doctor_id.toString())}
                    className={`p-3 rounded-2xl border text-xs font-bold cursor-pointer transition ${
                      isSel
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                        : 'bg-slate-50/50 border-slate-200/60 text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span>{doc.name}</span>
                      <span className="text-[8px] bg-white border px-1.5 py-0.5 rounded-full">{doc.status}</span>
                    </div>
                    <p className="text-[9px] text-slate-400 font-semibold mt-1">{doc.department}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Middle Workspace: Doctor Management Workspace */}
        {selectedDocId && (
          <div className="flex-1 space-y-6">
            
            {/* Doctor Info Card */}
            <div className="bg-white border border-emerald-100 rounded-[32px] p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="text-lg font-black text-slate-800">{selectedDoctor.name}</h3>
                  <p className="text-[10px] text-emerald-600 font-extrabold uppercase mt-0.5">{selectedDoctor.department}</p>
                  <p className="text-xs text-slate-500 font-semibold mt-1.5 flex items-center gap-1">
                    <Award size={14} className="text-slate-400" /> {selectedDoctor.specialization}
                  </p>
                </div>
                <div className="text-right text-[10px] font-bold text-slate-400 space-y-1">
                  <p className="flex items-center justify-end gap-1"><Mail size={12} /> {selectedDoctor.email}</p>
                  <p className="flex items-center justify-end gap-1"><Phone size={12} /> {selectedDoctor.phone}</p>
                </div>
              </div>

              {/* Consultation Stats Widgets */}
              {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-100 pt-4">
                  <div className="bg-slate-50/80 p-3 rounded-2xl text-xs font-semibold">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Patients Seen</span>
                    <span className="text-base font-black text-slate-800">{stats.patients_seen}</span>
                  </div>
                  <div className="bg-slate-50/80 p-3 rounded-2xl text-xs font-semibold">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Avg Consult Time</span>
                    <span className="text-base font-black text-slate-800">{stats.avg_consultation_time} min</span>
                  </div>
                  <div className="bg-slate-50/80 p-3 rounded-2xl text-xs font-semibold">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Avg Waiting Time</span>
                    <span className="text-base font-black text-slate-800">{stats.avg_waiting_time} min</span>
                  </div>
                  <div className="bg-slate-50/80 p-3 rounded-2xl text-xs font-semibold">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Pending Cases</span>
                    <span className="text-base font-black text-amber-600">{stats.pending_cases} Visits</span>
                  </div>
                </div>
              )}
            </div>

            {/* Shift Schedule & Leaves Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Shift schedule */}
              <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
                <h4 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b pb-2">
                  <Calendar size={14} /> Weekly Shift Schedules
                </h4>
                {schedule.length === 0 ? (
                  <p className="text-xs text-slate-400 font-bold py-6 text-center">No assigned shifts recorded in database.</p>
                ) : (
                  <div className="space-y-2 text-xs font-semibold">
                    {schedule.map(sch => (
                      <div key={sch.schedule_id} className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl">
                        <div>
                          <p className="font-bold text-slate-800">{sch.day_of_week}</p>
                          <p className="text-[10px] text-slate-400">Shift: {sch.shift_start} - {sch.shift_end}</p>
                        </div>
                        <span className="px-2 py-0.5 bg-white border text-[10px] font-bold rounded-lg text-slate-600">{sch.room}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Attendance Log */}
              <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
                <h4 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b pb-2">
                  <Clock size={14} /> Shift Attendance Logs
                </h4>
                {attendance.length === 0 ? (
                  <p className="text-xs text-slate-400 font-bold py-6 text-center">No recent clock-ins recorded.</p>
                ) : (
                  <div className="space-y-2 text-xs font-semibold max-h-48 overflow-y-auto pr-1">
                    {attendance.map(att => (
                      <div key={att.attendance_id} className="flex justify-between items-center p-2 bg-slate-50 rounded-xl text-[11px]">
                        <div>
                          <span className="font-bold block">{att.date}</span>
                          <span className="text-[10px] text-slate-400">In: {att.checkin_time} {att.checkout_time && <>| Out: {att.checkout_time}</>}</span>
                        </div>
                        <span className="px-2 py-0.5 bg-white border rounded text-[9px] font-black uppercase text-emerald-600">{att.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Leave management workspace */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Leave Requests Log */}
              <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
                <h4 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b pb-2">
                  <Coffee size={14} /> Leave Allocation History
                </h4>
                {leaves.length === 0 ? (
                  <p className="text-xs text-slate-400 font-bold py-6 text-center">No leave requests found.</p>
                ) : (
                  <div className="space-y-2 text-xs font-semibold">
                    {leaves.map(lv => (
                      <div key={lv.leave_id} className="p-2.5 bg-slate-50 rounded-xl">
                        <div className="flex justify-between">
                          <span className="font-bold text-slate-800">{lv.reason}</span>
                          <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded ${
                            lv.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>{lv.status}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">Range: {lv.start_date} to {lv.end_date}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Request Leave Form */}
              <div className="bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-3">
                <h4 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b pb-2">
                  <Plus size={14} /> Submit Leave Request
                </h4>
                <form onSubmit={handleLeaveRequest} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Start Date</label>
                      <input
                        type="date"
                        required
                        value={leaveStart}
                        onChange={(e) => setLeaveStart(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">End Date</label>
                      <input
                        type="date"
                        required
                        value={leaveEnd}
                        onChange={(e) => setLeaveEnd(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Reason / Description</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CME Conference, Personal Time"
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
                  >
                    Request Leave Allocation
                  </button>
                </form>
              </div>

            </div>

          </div>
        )}

        {/* Add Doctor Sidebar Form */}
        {showAddForm && (
          <div className="w-full lg:w-96 bg-white border border-emerald-100 rounded-3xl p-6 shadow-sm space-y-4 h-fit shrink-0">
            <h3 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-2">Register Attending Doctor</h3>
            <form onSubmit={handleAddDoctor} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Doctor Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Arthur Pendelton"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Department Ward</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="Cardiology">Cardiology</option>
                  <option value="Nephrology">Nephrology</option>
                  <option value="ICU Medicine">ICU Medicine</option>
                  <option value="Internal Medicine">Internal Medicine</option>
                  <option value="Pulmonology">Pulmonology</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Specialization</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Critical Care, Arrhythmia"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Professional Email</label>
                <input
                  type="email"
                  placeholder="name@mitchellhealth.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Hospital Phone Ext</label>
                <input
                  type="text"
                  placeholder="617-555-01XX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Weekly Shift Schedule</label>
                <input
                  type="text"
                  placeholder="Mon-Fri 9AM-5PM"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md"
              >
                Register Attending Physician
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

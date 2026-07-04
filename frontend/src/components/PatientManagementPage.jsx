import React, { useState, useEffect } from 'react';
import { 
  Users, UserPlus, Heart, ShieldAlert, CheckCircle, 
  RefreshCw, MapPin, ClipboardList, Send, LogOut, Link2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getPatients } from '../api';

export default function PatientManagementPage({ onMemberSelect }) {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Form selections / modes
  const [activeForm, setActiveForm] = useState('register'); // register, admit, transfer, discharge

  // 1. Registration form fields
  const [regId, setRegId] = useState('');
  const [regGender, setRegGender] = useState('M');
  const [regAge, setRegAge] = useState('45');

  // 2. Admission form fields
  const [admitId, setAdmitId] = useState('');
  const [admitWard, setAdmitWard] = useState('General Ward A');
  const [admitBed, setAdmitBed] = useState('Bed-101');
  const [admitContactName, setAdmitContactName] = useState('');
  const [admitContactPhone, setAdmitContactPhone] = useState('');
  const [admitInsurance, setAdmitInsurance] = useState('Blue Cross');
  const [admitPlan, setAdmitPlan] = useState('Standard ward admission checks.');

  // 3. Transfer fields
  const [transferId, setTransferId] = useState('');
  const [transferWard, setTransferWard] = useState('MICU');
  const [transferBed, setTransferBed] = useState('Bed-ICU-01');

  // 4. Discharge fields
  const [dischargeId, setDischargeId] = useState('');
  const [dischargePlan, setDischargePlan] = useState('Discharged to home care. Follow-up clinic in 14 days.');

  const fetchPatientsList = async () => {
    setLoading(true);
    try {
      const res = await getPatients(50);
      setPatients(res || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientsList();
  }, []);

  const triggerSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regId) return;
    try {
      const res = await fetch('http://127.0.0.1:8000/api/patients/admit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject_id: parseInt(regId),
          hadm_id: 100000 + Math.floor(Math.random() * 900000),
          bed_number: 'Unallocated',
          ward: 'Outpatient Clinic',
          emergency_contact_name: 'N/A',
          emergency_contact_phone: 'N/A',
          insurance_carrier: 'Self Pay',
          discharge_plan: 'Routine registration completed.'
        })
      });
      if (res.ok) {
        triggerSuccess(`Patient ID ${regId} registered in EMR.`);
        setRegId('');
        fetchPatientsList();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdmit = async (e) => {
    e.preventDefault();
    if (!admitId) return;
    try {
      const res = await fetch('http://127.0.0.1:8000/api/patients/admit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject_id: parseInt(admitId),
          hadm_id: 100000 + Math.floor(Math.random() * 900000),
          bed_number: admitBed,
          ward: admitWard,
          emergency_contact_name: admitContactName,
          emergency_contact_phone: admitContactPhone,
          insurance_carrier: admitInsurance,
          discharge_plan: admitPlan
        })
      });
      if (res.ok) {
        triggerSuccess(`Patient ID ${admitId} admitted to ${admitWard} (${admitBed}).`);
        setAdmitId('');
        setAdmitContactName('');
        setAdmitContactPhone('');
        fetchPatientsList();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (!transferId) return;
    try {
      const res = await fetch('http://127.0.0.1:8000/api/patients/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject_id: parseInt(transferId),
          ward: transferWard,
          bed_number: transferBed
        })
      });
      if (res.ok) {
        triggerSuccess(`Patient ID ${transferId} transferred to ${transferWard}.`);
        setTransferId('');
        fetchPatientsList();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDischarge = async (e) => {
    e.preventDefault();
    if (!dischargeId) return;
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/patients/${dischargeId}/discharge`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ discharge_plan: dischargePlan })
      });
      if (res.ok) {
        triggerSuccess(`Patient ID ${dischargeId} discharged successfully.`);
        setDischargeId('');
        fetchPatientsList();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 text-slate-700 w-full select-none font-sans">
      
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Users size={22} className="text-emerald-600" /> EMR Patient Management
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">Register new admissions, transfer wards, allocate clinical beds, and log discharge instructions.</p>
        </div>
        {successMsg && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-2xl border border-emerald-100 animate-bounce">
            <CheckCircle size={14} /> {successMsg}
          </span>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Left Form Selection Tabs & Active Form Panel */}
        <div className="flex-1 bg-white border border-emerald-100 rounded-3xl p-6 shadow-sm flex flex-col justify-between min-h-[400px]">
          <div>
            {/* Form Mode Selector tabs */}
            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 pb-4 mb-6">
              {[
                { id: 'register', label: 'Patient Registration' },
                { id: 'admit', label: 'Patient Admission & Bed Allocation' },
                { id: 'transfer', label: 'Ward Transfer' },
                { id: 'discharge', label: 'Discharge Planning' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveForm(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
                    activeForm === tab.id
                      ? 'bg-emerald-650/15 text-emerald-750 bg-emerald-100 ring-1 ring-emerald-200'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form Content: Registration */}
            {activeForm === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <h3 className="text-sm font-black text-slate-800">EMR Demographic Registry</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Subject ID (New/MIMIC)</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 10009999"
                      value={regId}
                      onChange={(e) => setRegId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Gender</label>
                    <select
                      value={regGender}
                      onChange={(e) => setRegGender(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="M">Male</option>
                      <option value="F">Female</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Age</label>
                    <input
                      type="number"
                      required
                      value={regAge}
                      onChange={(e) => setRegAge(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <button type="submit" className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md">
                  Complete Registration Check-in
                </button>
              </form>
            )}

            {/* Form Content: Admission & Bed Allocation */}
            {activeForm === 'admit' && (
              <form onSubmit={handleAdmit} className="space-y-4">
                <h3 className="text-sm font-black text-slate-800">Bed Allocation & Ward Placement</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Select Patient</label>
                    <select
                      required
                      value={admitId}
                      onChange={(e) => setAdmitId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="">-- Choose Patient --</option>
                      {patients.map(p => (
                        <option key={p.subject_id} value={p.subject_id}>Patient {p.subject_id} ({p.gender}, Age {p.age})</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Department Ward</label>
                      <select
                        value={admitWard}
                        onChange={(e) => setAdmitWard(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="General Ward A">General Ward A</option>
                        <option value="General Ward B">General Ward B</option>
                        <option value="MICU">MICU</option>
                        <option value="CCU">CCU</option>
                        <option value="SICU">SICU</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Bed Allocation</label>
                      <input
                        type="text"
                        required
                        value={admitBed}
                        onChange={(e) => setAdmitBed(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Emergency Contact Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mary Morgan"
                      value={admitContactName}
                      onChange={(e) => setAdmitContactName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Emergency Phone</label>
                    <input
                      type="text"
                      required
                      placeholder="617-555-XXXX"
                      value={admitContactPhone}
                      onChange={(e) => setAdmitContactPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Insurance Carrier</label>
                    <select
                      value={admitInsurance}
                      onChange={(e) => setAdmitInsurance(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="Medicare">Medicare</option>
                      <option value="Medicaid">Medicaid</option>
                      <option value="Blue Cross">Blue Cross</option>
                      <option value="UnitedHealth">UnitedHealth</option>
                      <option value="Aetna">Aetna</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Admitting Notes / Treatment plan</label>
                  <textarea
                    rows={2}
                    value={admitPlan}
                    onChange={(e) => setAdmitPlan(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none"
                  />
                </div>

                <button type="submit" className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md">
                  Commit Admission Triage
                </button>
              </form>
            )}

            {/* Form Content: Transfer */}
            {activeForm === 'transfer' && (
              <form onSubmit={handleTransfer} className="space-y-4">
                <h3 className="text-sm font-black text-slate-800">In-Patient Ward Transfer</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Choose Admitted Patient</label>
                    <select
                      required
                      value={transferId}
                      onChange={(e) => setTransferId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="">-- Choose Patient --</option>
                      {patients.map(p => (
                        <option key={p.subject_id} value={p.subject_id}>Patient {p.subject_id} ({p.gender})</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">New Target Ward</label>
                    <select
                      value={transferWard}
                      onChange={(e) => setTransferWard(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="MICU">MICU</option>
                      <option value="CCU">CCU</option>
                      <option value="SICU">SICU</option>
                      <option value="General Ward A">General Ward A</option>
                      <option value="General Ward B">General Ward B</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">New Bed Assignment</label>
                    <input
                      type="text"
                      required
                      value={transferBed}
                      onChange={(e) => setTransferBed(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <button type="submit" className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md">
                  Execute Ward Transfer
                </button>
              </form>
            )}

            {/* Form Content: Discharge */}
            {activeForm === 'discharge' && (
              <form onSubmit={handleDischarge} className="space-y-4">
                <h3 className="text-sm font-black text-slate-800">Discharge Planning & Brief</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Choose Patient to Discharge</label>
                    <select
                      required
                      value={dischargeId}
                      onChange={(e) => setDischargeId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="">-- Choose Patient --</option>
                      {patients.map(p => (
                        <option key={p.subject_id} value={p.subject_id}>Patient {p.subject_id} ({p.gender})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Discharge Plan & Attending Instructions</label>
                  <textarea
                    rows={3}
                    value={dischargePlan}
                    onChange={(e) => setDischargePlan(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none"
                  />
                </div>

                <button type="submit" className="px-6 py-2.5 bg-emerald-650/85 hover:bg-emerald-650 bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-md flex items-center gap-1.5">
                  <LogOut size={14} /> Authorize Clinical Release
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Inpatient Ward Occupancy Queue */}
        <div className="w-full lg:w-96 shrink-0 bg-white border border-emerald-100 rounded-3xl p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-black uppercase text-emerald-700 tracking-wider flex items-center gap-1.5 border-b pb-2">
            <ClipboardList size={14} /> Ward Occupancy Registry
          </h3>

          {loading ? (
            <RefreshCw size={20} className="animate-spin text-emerald-600 mx-auto my-6" />
          ) : (
            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {patients.map(pt => (
                <div 
                  key={pt.subject_id}
                  onClick={() => {
                    onMemberSelect(pt.subject_id.toString());
                    navigate('/risk-prediction');
                  }}
                  className="p-3 bg-slate-50/60 hover:bg-slate-100 rounded-2xl border text-xs font-semibold cursor-pointer transition flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-slate-800">Patient ID: {pt.subject_id}</span>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{pt.gender} • Age {pt.age} Years</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-white border text-[8px] font-black uppercase rounded text-indigo-600 block shadow-sm">
                      {pt.gender === 'F' ? 'MICU Bed-A' : 'CCU Bed-B'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

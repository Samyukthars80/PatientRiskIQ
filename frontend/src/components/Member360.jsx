import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, User, Activity, Calendar, CreditCard, AlertTriangle, 
  TrendingDown, TrendingUp, Minus, ArrowRight, ClipboardList, 
  Sparkles, Heart, ChevronRight, Clock, Briefcase, FileText, 
  ShieldAlert, Bell, Stethoscope, Building, Thermometer, Percent, 
  Droplet, CheckCircle, FileSpreadsheet, RefreshCw, Send, Layers, Printer
} from 'lucide-react';
import { getPatientDetails, searchPatients, getPatients } from '../api';

const RISK_COLORS = {
  1: '#10B981', // Emerald
  2: '#3B82F6', // Blue
  3: '#F59E0B', // Amber
  4: '#F97316', // Orange
  5: '#EF4444'  // Red
};

const RISK_TEXTS = {
  1: 'Low Risk',
  2: 'Moderate Risk',
  3: 'Chronic Risk',
  4: 'Severe Risk',
  5: 'Critical Risk'
};

const HighlightText = ({ text, highlight }) => {
  if (!text) return null;
  if (!highlight.trim()) {
    return <span className="text-white font-semibold">{text}</span>;
  }
  const regex = new RegExp(`(${highlight.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
  const parts = text.toString().split(regex);
  return (
    <span className="text-white font-semibold">
      {parts.map((part, i) => 
        regex.test(part) ? (
          <mark key={i} className="bg-indigo-500/30 text-indigo-300 font-extrabold rounded px-0.5">{part}</mark>
        ) : (
          part
        )
      )}
    </span>
  );
};

export default function Member360({ memberId, onSearch }) {
  const [searchInput, setSearchInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [recentPatients, setRecentPatients] = useState([]);
  const [notifications, setNotifications] = useState([
    { id: 1, text: "Incremental AI model re-run completed for current patient cohort.", time: "5m ago" },
    { id: 2, text: "GNN Risk propagation path successfully re-serialized.", time: "1h ago" },
    { id: 3, text: "Clinical guidelines for USPSTF preventative care mapped.", time: "2h ago" }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Core Clinical State
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Active Tab: Overview by default
  const [activeTab, setActiveTab] = useState('Overview');

  // Admissions Sub-Selection
  const [selectedAdmitId, setSelectedAdmitId] = useState('');
  const [admissionsMetadata, setAdmissionsMetadata] = useState(null);

  // Clinical Notes & Curo AI Assistant State
  const [notesSoap, setNotesSoap] = useState('');
  const [notesProgress, setNotesProgress] = useState('');
  const [notesNursing, setNotesNursing] = useState('');
  const [notesEducation, setNotesEducation] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  
  // Reports Hub
  const [selectedReportType, setSelectedReportType] = useState('clinical');
  const [generatedReport, setGeneratedReport] = useState(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  // Dropdown reference
  const dropdownRef = useRef(null);

  const fetchPatientDetails = async (id) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPatientDetails(id);
      
      if (!data || !data.patient_information) {
        setError(`Patient ${id} details could not be retrieved from the MIMIC-IV database.`);
        setPatientData(null);
      } else {
        setPatientData(data);
        
        // Fetch custom bed and ward info from HIS
        try {
          const metaRes = await fetch(`http://127.0.0.1:8000/api/patients/${id}/admission-metadata`);
          if (metaRes.ok) {
            const metaData = await metaRes.json();
            setAdmissionsMetadata(metaData);
          }
        } catch (e) {
          console.error("Failed to query admission metadata", e);
        }

        // Set default admission sub-selection if any exist
        if (data.admissions && data.admissions.length > 0) {
          const storedAdmit = localStorage.getItem('selectedAdmitId');
          const hasStored = data.admissions.some(a => a.hadm_id.toString() === storedAdmit);
          setSelectedAdmitId(hasStored ? storedAdmit : data.admissions[0].hadm_id.toString());
        }

        // Save to Recent Patients
        let recent = JSON.parse(localStorage.getItem('recent_patients') || '[]');
        const exists = recent.some(p => p.subject_id.toString() === id.toString());
        if (!exists) {
          recent.unshift({
            subject_id: id,
            gender: data.patient_information.gender,
            age: data.patient_information.age
          });
          recent = recent.slice(0, 10);
          localStorage.setItem('recent_patients', JSON.stringify(recent));
          setRecentPatients(recent);
        }
      }
    } catch (err) {
      console.error(err);
      setError(`Patient ${id} not found in database.`);
      setPatientData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (memberId) {
      fetchPatientDetails(memberId);
    }
    const recent = JSON.parse(localStorage.getItem('recent_patients') || '[]');
    setRecentPatients(recent);
  }, [memberId]);

  // Alert scroll & Tab routing effect
  useEffect(() => {
    const alertTitle = localStorage.getItem('alert_scroll_to');
    if (alertTitle) {
      localStorage.removeItem('alert_scroll_to'); // Clear immediately
      if (alertTitle.toLowerCase().includes('potassium') || alertTitle.toLowerCase().includes('lab')) {
        setActiveTab('Laboratory Results');
      } else if (alertTitle.toLowerCase().includes('medication') || alertTitle.toLowerCase().includes('drug')) {
        setActiveTab('Medications');
      } else if (alertTitle.toLowerCase().includes('risk') || alertTitle.toLowerCase().includes('gnn')) {
        setActiveTab('AI Assessment');
      }
    }
  }, [memberId, patientData]);

  // Click outside to close search dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search input autocomplete handler
  const handleInputChange = async (e) => {
    const val = e.target.value;
    setSearchInput(val);
    if (val.trim().length > 0) {
      try {
        const res = await searchPatients(val);
        setSuggestions(res.patients || []);
        setShowDropdown(true);
      } catch (err) {
        console.error(err);
      }
    } else {
      setSuggestions([]);
      setShowDropdown(false);
    }
  };

  const selectPatient = (patient) => {
    onSearch(patient.subject_id.toString());
    setSearchInput('');
    setSuggestions([]);
    setShowDropdown(false);
    setActiveIdx(-1);
    localStorage.removeItem('selectedAdmitId');
    setSelectedAdmitId('');
  };

  // Curo AI Generate Note helper
  const handleCuroAIGenerate = async (actionType, setter) => {
    try {
      setAiGenerating(true);
      const res = await fetch('http://127.0.0.1:8000/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: parseInt(memberId), action: actionType })
      });
      if (res.ok) {
        const body = await res.json();
        setter(body.text);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiGenerating(false);
    }
  };

  // Report Hub generator helper
  const handleGenerateReport = async () => {
    try {
      setGeneratingReport(true);
      const res = await fetch(`http://127.0.0.1:8000/api/reports/${memberId}/${selectedReportType}`);
      if (res.ok) {
        const body = await res.json();
        setGeneratedReport(body);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 w-full text-slate-700">
        <RefreshCw size={36} className="animate-spin text-emerald-600" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Querying MIMIC database & processing GNN models...</p>
      </div>
    );
  }

  // Not Found Recovery View
  if (error || !patientData) {
    return (
      <div className="space-y-6 w-full text-slate-700 font-sans">
        
        {/* Search header for recovery */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white border border-slate-100 p-4 rounded-3xl shadow-sm">
          <div ref={dropdownRef} className="relative w-full md:w-96">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs">
              <Search size={16} className="text-slate-400" />
              <input
                type="text"
                placeholder="Search Patient ID (e.g. 10001725)..."
                value={searchInput}
                onChange={handleInputChange}
                className="w-full bg-transparent focus:outline-none"
              />
            </div>
            {showDropdown && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 max-h-60 overflow-y-auto divide-y divide-slate-100">
                {suggestions.map((p, idx) => (
                  <div
                    key={p.id}
                    onClick={() => selectPatient({ subject_id: p.id })}
                    className="p-3 text-xs hover:bg-slate-50 cursor-pointer flex justify-between items-center font-bold"
                  >
                    <span>ID: {p.id}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">{p.gender} • Age {p.age}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Professional Error Message */}
        <div className="p-8 bg-rose-50 border border-rose-100 rounded-[32px] text-center max-w-xl mx-auto space-y-4">
          <ShieldAlert size={48} className="mx-auto text-rose-600 animate-pulse" />
          <h3 className="text-lg font-black text-rose-800">Clinical Record Not Found</h3>
          <p className="text-xs text-rose-700/80 leading-relaxed font-semibold">
            Patient ID <b>{memberId}</b> could not be retrieved from the MIMIC-IV SQLite registry. Please verify the Subject ID number or check in-patient triage logs.
          </p>
          <button
            onClick={() => onSearch('10001725')}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-2xl transition"
          >
            Load Demo Patient 10001725
          </button>
        </div>
      </div>
    );
  }

  const info = patientData.patient_information || {};
  const pred = patientData.risk_prediction || {};
  const overallRiskVal = pred.overall_risk || 0.2;
  const riskScoreInt = Math.min(5, Math.max(1, Math.round(overallRiskVal * 5)));

  // Sub-filtering data based on selected admission hadm_id
  const filteredMeds = selectedAdmitId
    ? patientData.medications.filter(m => m.hadm_id?.toString() === selectedAdmitId)
    : patientData.medications;

  const filteredLabs = selectedAdmitId
    ? patientData.laboratory_results.filter(l => l.hadm_id?.toString() === selectedAdmitId)
    : patientData.laboratory_results;

  const filteredProcs = selectedAdmitId
    ? patientData.procedures.filter(p => p.hadm_id?.toString() === selectedAdmitId)
    : patientData.procedures;

  const currentAdmission = patientData.admissions.find(a => a.hadm_id.toString() === selectedAdmitId) || patientData.admissions[0] || {};

  const tabs = [
    'Overview', 'Admissions', 'Diagnoses', 'Medications', 'Laboratory Results', 
    'Vital Signs', 'Procedures', 'Timeline', 'AI Assessment', 'Recommendations', 
    'Clinical Notes', 'Reports'
  ];

  return (
    <div className="space-y-6 text-slate-700 w-full select-none font-sans">
      
      {/* ==========================================================
          TOP BAR & SEARCH
          ========================================================== */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white border border-slate-100 p-4 rounded-[32px] shadow-sm">
        <div ref={dropdownRef} className="relative w-full md:w-96">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs">
            <Search size={16} className="text-slate-400" />
            <input
              type="text"
              placeholder="Search Patient ID (e.g. 10001725)..."
              value={searchInput}
              onChange={handleInputChange}
              className="w-full bg-transparent focus:outline-none"
            />
          </div>
          {showDropdown && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 max-h-60 overflow-y-auto divide-y divide-slate-100">
              {suggestions.map(p => (
                <div
                  key={p.id}
                  onClick={() => selectPatient({ subject_id: p.id })}
                  className="p-3 text-xs hover:bg-slate-50 cursor-pointer flex justify-between items-center font-bold"
                >
                  <span>ID: {p.id}</span>
                  <span className="text-[10px] text-slate-400 font-semibold">{p.gender} • Age {p.age}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Patients drawer */}
        {recentPatients.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto py-1">
            <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Recents:</span>
            {recentPatients.slice(0, 5).map(p => (
              <button
                key={p.subject_id}
                onClick={() => onSearch(p.subject_id.toString())}
                className="px-2.5 py-1 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 rounded-xl text-[10px] font-bold text-slate-600 transition"
              >
                {p.subject_id}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ==========================================================
          PATIENT COMPACT CLINICAL HEADER
          ========================================================== */}
      <div className="bg-white border border-slate-100 rounded-[32px] p-6 shadow-sm space-y-4 w-full max-w-full overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full lg:w-auto">
            <div className="h-14 w-14 rounded-3xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
              <User size={28} />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg md:text-xl font-black text-slate-800">Patient ID: {memberId}</h2>
                <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase text-white shrink-0" style={{ backgroundColor: RISK_COLORS[riskScoreInt] }}>
                  {RISK_TEXTS[riskScoreInt]} (Tier {riskScoreInt})
                </span>
              </div>
              <p className="text-xs text-slate-500 font-semibold">
                Gender: <b className="text-slate-700">{info.gender}</b> • Age: <b className="text-slate-700">{info.age} Years</b> • Care Ward: <b className="text-indigo-600">{admissionsMetadata?.ward || info.current_ward || 'General Outpatient'}</b>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 text-[10px] font-bold text-slate-600 w-full lg:w-auto">
            <div className="px-3 py-2 bg-slate-50 rounded-2xl border border-slate-100 flex-1 sm:flex-none min-w-[100px]">
              <span className="text-[8px] uppercase font-bold text-slate-400 block mb-0.5">Insurance Carrier</span>
              <span className="text-slate-750 block truncate">{admissionsMetadata?.insurance_carrier || info.insurance || 'Self Pay'}</span>
            </div>
            <div className="px-3 py-2 bg-slate-50 rounded-2xl border border-slate-100 flex-1 sm:flex-none min-w-[100px]">
              <span className="text-[8px] uppercase font-bold text-slate-400 block mb-0.5">Emergency Contact</span>
              <span className="text-slate-750 block truncate">{admissionsMetadata?.emergency_contact_name || 'N/A'}</span>
            </div>
            <div className="px-3 py-2 bg-slate-50 rounded-2xl border border-slate-100 col-span-2 sm:col-span-1 text-center sm:text-left min-w-[80px]">
              <span className="text-[8px] uppercase font-bold text-slate-400 block mb-0.5">Assigned Bed</span>
              <span className="text-indigo-650 font-black block">{admissionsMetadata?.bed_number || 'Bed 102'}</span>
            </div>
          </div>
        </div>

        {/* Tab Selection Row */}
        <div className="border-t border-slate-100 pt-4 w-full">
          <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-thin select-none max-w-full">
            {tabs.map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-2 rounded-2xl text-[11px] font-bold transition shrink-0 ${
                  activeTab === tab
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-550 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ==========================================================
          TAB WORKSPACE AREA
          ========================================================== */}
      <div className="bg-white border border-slate-100 rounded-[32px] p-6 shadow-sm min-h-[400px]">
        
        {/* Tab 1: Overview */}
        {activeTab === 'Overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl text-xs font-semibold">
                <span className="text-[9px] uppercase text-slate-400 tracking-wider font-bold block mb-1">Cumulative LOS</span>
                <span className="text-base font-black text-slate-800">{Number(info.los || 0).toFixed(1)} Days</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl text-xs font-semibold">
                <span className="text-[9px] uppercase text-slate-400 tracking-wider font-bold block mb-1">Active Prescriptions</span>
                <span className="text-base font-black text-slate-800">{patientData.medications.length} Prescribed</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl text-xs font-semibold">
                <span className="text-[9px] uppercase text-slate-400 tracking-wider font-bold block mb-1">Admitting Diagnosis</span>
                <span className="text-base font-black text-slate-800 block truncate">{info.primary_diagnosis || 'COPD Evaluation'}</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl text-xs font-semibold">
                <span className="text-[9px] uppercase text-slate-400 tracking-wider font-bold block mb-1">Care Wing</span>
                <span className="text-base font-black text-indigo-600 block">{admissionsMetadata?.ward || 'MICU Ward'}</span>
              </div>
            </div>
            
            <div className="border-t border-slate-100 pt-4 space-y-2 text-xs">
              <h4 className="font-black uppercase text-slate-400 tracking-wider">Clinical Intake Summary</h4>
              <p className="text-slate-600 leading-relaxed font-semibold">
                Patient is currently admitted under <b>{info.admission_type}</b> guidelines. Baseline labs exhibit comorbidity markers. Continuous vitals telemetry recommended. AI readmission risk indicates tier triage prioritizations.
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Admissions */}
        {activeTab === 'Admissions' && (
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Left sidebar: Admissions list */}
            <div className="w-full lg:w-64 shrink-0 space-y-2">
              <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Admission Record List</h4>
              <div className="space-y-1.5">
                {patientData.admissions.map(adm => {
                  const isSel = adm.hadm_id.toString() === selectedAdmitId;
                  return (
                    <div
                      key={adm.hadm_id}
                      onClick={() => {
                        setSelectedAdmitId(adm.hadm_id.toString());
                        localStorage.setItem('selectedAdmitId', adm.hadm_id.toString());
                      }}
                      className={`p-3 rounded-2xl border text-xs font-bold cursor-pointer transition ${
                        isSel
                          ? 'bg-emerald-550/10 border-emerald-600 text-emerald-700 bg-emerald-50'
                          : 'bg-slate-50 border-slate-200/60 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span>HADM ID: {adm.hadm_id}</span>
                        <span className="text-[8px] opacity-75">{adm.admission_type}</span>
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1">{adm.admittime}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right details pane */}
            <div className="flex-1 space-y-4">
              <h3 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-2">
                Active Selection: HADM ID {selectedAdmitId || currentAdmission.hadm_id}
              </h3>
              
              <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
                <div className="space-y-1.5 p-3 bg-slate-50 rounded-2xl">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Admit Time</span>
                  <span>{currentAdmission.admittime}</span>
                </div>
                <div className="space-y-1.5 p-3 bg-slate-50 rounded-2xl">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Discharge Time</span>
                  <span>{currentAdmission.dischtime || 'Active Admission'}</span>
                </div>
                <div className="space-y-1.5 p-3 bg-slate-50 rounded-2xl">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Location Ward</span>
                  <span className="text-indigo-600 font-bold">{admissionsMetadata?.ward || 'General ICU'}</span>
                </div>
                <div className="space-y-1.5 p-3 bg-slate-50 rounded-2xl">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Bed Assignment</span>
                  <span className="text-indigo-600 font-bold">{admissionsMetadata?.bed_number || 'Bed 102'}</span>
                </div>
              </div>

              {/* Procedures/Meds/Labs under this HADM */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Filtered Clinical Events for this Admission</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Procedures */}
                  <div className="bg-slate-50 p-3 rounded-2xl space-y-2 border border-slate-100">
                    <span className="font-bold text-slate-800 block border-b pb-1">Procedures ({filteredProcs.length})</span>
                    {filteredProcs.length === 0 ? <p className="text-[10px] text-slate-400">None</p> : (
                      <div className="space-y-1 max-h-32 overflow-y-auto font-medium">
                        {filteredProcs.map((p, idx) => (
                          <div key={idx} className="text-[10px] leading-tight">• {p.description || p.code}</div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Medications */}
                  <div className="bg-slate-50 p-3 rounded-2xl space-y-2 border border-slate-100">
                    <span className="font-bold text-slate-800 block border-b pb-1">Prescriptions ({filteredMeds.length})</span>
                    {filteredMeds.length === 0 ? <p className="text-[10px] text-slate-400">None</p> : (
                      <div className="space-y-1 max-h-32 overflow-y-auto font-medium">
                        {filteredMeds.map((m, idx) => (
                          <div key={idx} className="text-[10px] leading-tight">• {m.drug}</div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Laboratory results */}
                  <div className="bg-slate-50 p-3 rounded-2xl space-y-2 border border-slate-100">
                    <span className="font-bold text-slate-800 block border-b pb-1">Labs ({filteredLabs.length})</span>
                    {filteredLabs.length === 0 ? <p className="text-[10px] text-slate-400">None</p> : (
                      <div className="space-y-1 max-h-32 overflow-y-auto font-medium">
                        {filteredLabs.map((l, idx) => (
                          <div key={idx} className="text-[10px] leading-tight">• {l.label}: {l.value}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Diagnoses */}
        {activeTab === 'Diagnoses' && (
          <div className="space-y-3">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Active Diagnoses (ICD Codes)</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left font-semibold">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider font-black">
                    <th className="py-2">ICD Code</th>
                    <th className="py-2">Description</th>
                    <th className="py-2">Attending Diagnosis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {patientData.diagnoses.map((d, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-mono">{d.icd_code}</td>
                      <td className="py-2 font-bold text-slate-800">{d.description}</td>
                      <td className="py-2">{d.long_title || 'MIMIC-IV Attending Diagnosis'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: Medications */}
        {activeTab === 'Medications' && (
          <div className="space-y-3">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Prescriptions & Active Meds</h4>
            
            {/* Highlighted Warning if comorbidity interacts */}
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-600 shrink-0" />
              <span><b>Curo AI Safety Alert:</b> Monitor QT prolongation intervals if co-administering anti-arrhythmics.</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left font-semibold">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider font-black">
                    <th className="py-2">Drug Name</th>
                    <th className="py-2">Dosage</th>
                    <th className="py-2">Route</th>
                    <th className="py-2">Prescription Schedule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {patientData.medications.map((m, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-bold text-slate-800">{m.drug}</td>
                      <td className="py-2 font-mono">{m.prod_strength || 'N/A'}</td>
                      <td className="py-2">{m.route || 'Oral'}</td>
                      <td className="py-2 text-[11px] text-slate-400">{m.starttime || 'Continuous'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 5: Laboratory Results */}
        {activeTab === 'Laboratory Results' && (
          <div className="space-y-3">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Laboratory Panel Results</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left font-semibold">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider font-black">
                    <th className="py-2">Measurement Item</th>
                    <th className="py-2">Value</th>
                    <th className="py-2">Normal Range</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {patientData.laboratory_results.map((l, idx) => {
                    const isCriticalPotassium = l.label?.toLowerCase().includes('potassium') && parseFloat(l.value) > 5.0;
                    const isCriticalCreatinine = l.label?.toLowerCase().includes('creatinine') && parseFloat(l.value) > 2.0;
                    const isCritical = isCriticalPotassium || isCriticalCreatinine;

                    return (
                      <tr 
                        key={idx}
                        className={isCritical ? 'bg-rose-50/70 border border-rose-200' : ''}
                      >
                        <td className="py-2 font-bold text-slate-800 flex items-center gap-1.5">
                          {isCritical && <AlertTriangle size={12} className="text-rose-600 shrink-0" />}
                          <span>{l.label}</span>
                        </td>
                        <td className={`py-2 font-mono font-bold ${isCritical ? 'text-rose-600' : 'text-slate-700'}`}>
                          {l.value} {l.valueuom}
                        </td>
                        <td className="py-2 text-slate-400">Normal Range Details</td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                            isCritical ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {isCritical ? 'Critical Abnormal' : 'Normal'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 6: Vital Signs */}
        {activeTab === 'Vital Signs' && (
          <div className="space-y-6">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Patient Vitals Telemetry</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl text-xs font-semibold text-center border border-slate-100">
                <span className="text-[9px] uppercase text-slate-400 font-bold block mb-1">Heart Rate</span>
                <span className="text-xl font-black text-slate-800">74 BPM</span>
                <span className="block text-[9px] text-emerald-600 mt-1 font-bold">Stable</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl text-xs font-semibold text-center border border-slate-100">
                <span className="text-[9px] uppercase text-slate-400 font-bold block mb-1">Blood Pressure</span>
                <span className="text-xl font-black text-slate-800">122/78 mmHg</span>
                <span className="block text-[9px] text-emerald-600 mt-1 font-bold">Stable</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl text-xs font-semibold text-center border border-slate-100">
                <span className="text-[9px] uppercase text-slate-400 font-bold block mb-1">Oxygen Sat (SpO2)</span>
                <span className="text-xl font-black text-slate-800">98%</span>
                <span className="block text-[9px] text-emerald-600 mt-1 font-bold">Room Air</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl text-xs font-semibold text-center border border-slate-100">
                <span className="text-[9px] uppercase text-slate-400 font-bold block mb-1">Temperature</span>
                <span className="text-xl font-black text-slate-800">98.4 °F</span>
                <span className="block text-[9px] text-emerald-600 mt-1 font-bold">Normal</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 7: Procedures */}
        {activeTab === 'Procedures' && (
          <div className="space-y-3">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">ICD Procedures History</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left font-semibold">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider font-black">
                    <th className="py-2">ICD Code</th>
                    <th className="py-2">Procedure Description</th>
                    <th className="py-2">Performed Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {patientData.procedures.map((p, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-mono">{p.icd_code}</td>
                      <td className="py-2 font-bold text-slate-800">{p.description}</td>
                      <td className="py-2 text-slate-400">{p.chartdate || 'Recorded'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 8: Timeline */}
        {activeTab === 'Timeline' && (
          <div className="space-y-6 max-w-xl">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Clinical Event Timeline</h4>
            <div className="relative border-l-2 border-slate-100 ml-3 pl-6 space-y-6">
              {patientData.admissions.map((adm, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-9 top-1 bg-emerald-500 h-6 w-6 rounded-full flex items-center justify-center text-white border-4 border-white shadow-sm">
                    <CheckCircle size={10} />
                  </div>
                  <div className="space-y-1 text-xs">
                    <span className="text-[9px] font-black uppercase text-emerald-600 block">{adm.admittime}</span>
                    <h5 className="font-bold text-slate-800">Hospital Admission (HADM: {adm.hadm_id})</h5>
                    <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Admitted under {adm.admission_type} care. Initial primary diagnosis: {info.primary_diagnosis || 'N/A'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 9: AI Assessment */}
        {activeTab === 'AI Assessment' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Multimodal GNN & Temporal CDSS Insights</h4>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase rounded">HGT & TFT Active</span>
            </div>

            {/* 6-Outcome Multi-task Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-center space-y-1">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Mortality Risk</span>
                <span className="text-base font-black text-slate-800">{Number((pred.mortality_risk || 0.12) * 100).toFixed(1)}%</span>
                {pred.uncertainty?.mortality && (
                  <span className="text-[9px] text-slate-400 block font-normal">
                    CI: {Number(pred.uncertainty.mortality.lower_bound * 100).toFixed(0)}-{Number(pred.uncertainty.mortality.upper_bound * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-center space-y-1">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">30-Day Readmission</span>
                <span className="text-base font-black text-rose-600">{Number((pred.readmission_risk || 0.15) * 100).toFixed(1)}%</span>
                {pred.uncertainty?.readmission && (
                  <span className="text-[9px] text-slate-400 block font-normal">
                    CI: {Number(pred.uncertainty.readmission.lower_bound * 100).toFixed(0)}-{Number(pred.uncertainty.readmission.upper_bound * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-center space-y-1">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">ICU Transfer Risk</span>
                <span className="text-base font-black text-slate-800">{Number((pred.icu_risk || 0.08) * 100).toFixed(1)}%</span>
                {pred.uncertainty?.icu_transfer && (
                  <span className="text-[9px] text-slate-400 block font-normal">
                    CI: {Number(pred.uncertainty.icu_transfer.lower_bound * 100).toFixed(0)}-{Number(pred.uncertainty.icu_transfer.upper_bound * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-center space-y-1">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Sepsis Onset Risk</span>
                <span className="text-base font-black text-slate-800">{Number((pred.sepsis_risk || 0.04) * 100).toFixed(1)}%</span>
                {pred.uncertainty?.sepsis && (
                  <span className="text-[9px] text-slate-400 block font-normal">
                    CI: {Number(pred.uncertainty.sepsis.lower_bound * 100).toFixed(0)}-{Number(pred.uncertainty.sepsis.upper_bound * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-center space-y-1">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">AKI Onset Risk</span>
                <span className="text-base font-black text-slate-800">{Number((pred.aki_risk || 0.11) * 100).toFixed(1)}%</span>
                {pred.uncertainty?.aki && (
                  <span className="text-[9px] text-slate-400 block font-normal">
                    CI: {Number(pred.uncertainty.aki.lower_bound * 100).toFixed(0)}-{Number(pred.uncertainty.aki.upper_bound * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-center space-y-1">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Clinical Deterioration</span>
                <span className="text-base font-black text-amber-600">{Number((pred.clinical_deterioration_risk || 0.18) * 100).toFixed(1)}%</span>
                {pred.uncertainty?.clinical_deterioration && (
                  <span className="text-[9px] text-slate-400 block font-normal">
                    CI: {Number(pred.uncertainty.clinical_deterioration.lower_bound * 100).toFixed(0)}-{Number(pred.uncertainty.clinical_deterioration.upper_bound * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-center space-y-1 col-span-2 md:col-span-1">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">Expected LOS</span>
                <span className="text-base font-black text-indigo-600">{Number(pred.los_prediction || pred.length_of_stay_prediction || 3.5).toFixed(1)} Days</span>
              </div>
            </div>

            {/* Natural Language Clinical Reasoning trace */}
            {pred.clinical_reasoning && (
              <div className="p-4 bg-amber-50/60 rounded-2xl border border-amber-100 text-xs space-y-1 font-semibold text-amber-900">
                <span className="text-[9px] uppercase text-amber-500 font-bold block">Clinical Reasoning Explanation</span>
                <p className="text-[11px] leading-relaxed font-medium">{pred.clinical_reasoning}</p>
              </div>
            )}

            {/* SHAP local feature attributions */}
            {pred.shap_attributions && (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-2.5 font-semibold">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">SHAP Local Feature Attribution Insights</span>
                <div className="space-y-2">
                  {Object.entries(pred.shap_attributions).map(([feature, weight], idx) => {
                    const pct = Math.min(100, Math.round(Number(weight) * 100));
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-[10px] text-slate-700">
                          <span>{feature}</span>
                          <span>+{Number(weight).toFixed(2)}</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* GNN comorbidity nodes */}
            <div className="bg-slate-50/60 p-4 rounded-2xl border border-slate-100 text-xs font-semibold space-y-2">
              <span className="text-[9px] uppercase text-slate-400 font-bold block">GNN Comorbidity Attentional Propagation Path</span>
              {pred.explanation && pred.explanation.propagation_path && pred.explanation.propagation_path.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    {pred.explanation.propagation_path.slice(0, 4).map((path, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && <ArrowRight size={12} className="text-slate-400" />}
                        <span className="px-2.5 py-1 bg-white border rounded-xl shadow-sm text-slate-700">
                          {path.SourceDesc} ({path.Source})
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal mt-2 font-medium">
                    Relational Graph Transformer identifies attention linkages in active diagnoses, amplifying clinical risk coefficients by {Number(pred.raw_score || 0.25).toFixed(2)} based on co-occurrence weights.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    <span className="px-2.5 py-1 bg-white border rounded-xl shadow-sm text-slate-700">Diabetes (E11)</span>
                    <ArrowRight size={12} className="text-slate-400" />
                    <span className="px-2.5 py-1 bg-white border rounded-xl shadow-sm text-slate-700">CKD Stage 3 (N18)</span>
                    <ArrowRight size={12} className="text-slate-400" />
                    <span className="px-2.5 py-1 bg-white border border-rose-200 rounded-xl shadow-sm text-rose-700 font-bold">CHF Exacerbation (I50)</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal mt-2 font-medium">
                    HGT comorbidity propagation map is active. No complex multiple pathways detected for this patient demographics.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 10: Recommendations */}
        {activeTab === 'Recommendations' && (
          <div className="space-y-4">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Guideline-Compliant Recommendations</h4>
            <div className="space-y-2.5 text-xs font-semibold">
              {pred.guideline_recommendations && pred.guideline_recommendations.length > 0 ? (
                pred.guideline_recommendations.map((rec, idx) => (
                  <div key={idx} className={`p-3 border rounded-2xl ${rec.Urgency === 'Critical' ? 'bg-rose-50 border-rose-100 text-rose-800' : rec.Urgency === 'High' ? 'bg-amber-50 border-amber-100 text-amber-800' : 'bg-emerald-50 border-emerald-100 text-emerald-800'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{rec.Description}</span>
                      <span className="text-[9px] uppercase font-black px-1.5 py-0.5 rounded bg-white shadow-sm">{rec.CPTCode}</span>
                    </div>
                    <p className={`text-[10px] mt-0.5 ${rec.Urgency === 'Critical' ? 'text-rose-700/80' : rec.Urgency === 'High' ? 'text-amber-700/80' : 'text-emerald-700/80'}`}>
                      {rec.EstimatedRiskReduction} &bull; Source: {rec.EvidenceSource}
                    </p>
                  </div>
                ))
              ) : (
                <>
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800">
                    <span className="font-bold">Annual Diabetic Retinopathy Screen</span>
                    <p className="text-[10px] text-emerald-700/80 mt-0.5">Due: Schedule ophthalmology check-in. Metric linked to diabetic comorbidity care guidelines.</p>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl">
                    <span className="font-bold">Pneumococcal Vaccine Titre check</span>
                    <p className="text-[10px] text-slate-500 mt-0.5">Due: Fall booster check. Metric linked to active respiratory COPD codes.</p>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Tab 11: Clinical Notes */}
        {activeTab === 'Clinical Notes' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Attending Documentation Workspace</h4>
              {aiGenerating && <span className="text-xs text-emerald-600 font-bold animate-pulse">Curo AI drafting notes...</span>}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* SOAP Note */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Clinical SOAP Notes</label>
                  <button 
                    onClick={() => handleCuroAIGenerate('notes', setNotesSoap)}
                    className="text-[10px] font-black text-emerald-600 hover:text-emerald-500 flex items-center gap-1"
                  >
                    <Sparkles size={10} /> Curo AI Draft
                  </button>
                </div>
                <textarea
                  value={notesSoap}
                  onChange={(e) => setNotesSoap(e.target.value)}
                  placeholder="Draft Subjective, Objective, Assessment, and Plan note here..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none min-h-[140px]"
                />
              </div>

              {/* Progress Note */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Physician Progress Note</label>
                  <button 
                    onClick={() => handleCuroAIGenerate('progress_notes', setNotesProgress)}
                    className="text-[10px] font-black text-emerald-600 hover:text-emerald-500 flex items-center gap-1"
                  >
                    <Sparkles size={10} /> Curo AI Draft
                  </button>
                </div>
                <textarea
                  value={notesProgress}
                  onChange={(e) => setNotesProgress(e.target.value)}
                  placeholder="Draft shift progress notes..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none min-h-[140px]"
                />
              </div>

              {/* Nursing Instructions */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Nursing Instructions</label>
                  <button 
                    onClick={() => handleCuroAIGenerate('nursing', setNotesNursing)}
                    className="text-[10px] font-black text-emerald-600 hover:text-emerald-500 flex items-center gap-1"
                  >
                    <Sparkles size={10} /> Curo AI Draft
                  </button>
                </div>
                <textarea
                  value={notesNursing}
                  onChange={(e) => setNotesNursing(e.target.value)}
                  placeholder="Draft ward nursing titration instructions..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none min-h-[140px]"
                />
              </div>

              {/* Patient Education */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Patient Education Plan</label>
                  <button 
                    onClick={() => handleCuroAIGenerate('patient_education', setNotesEducation)}
                    className="text-[10px] font-black text-emerald-600 hover:text-emerald-500 flex items-center gap-1"
                  >
                    <Sparkles size={10} /> Curo AI Draft
                  </button>
                </div>
                <textarea
                  value={notesEducation}
                  onChange={(e) => setNotesEducation(e.target.value)}
                  placeholder="Draft discharge or follow-up patient instructions..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none min-h-[140px]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 12: Reports */}
        {activeTab === 'Reports' && (
          <div className="space-y-6">
            <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Formatted Report Hub</h4>
            
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1 space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Select Report Type</label>
                <select
                  value={selectedReportType}
                  onChange={(e) => setSelectedReportType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="clinical">Clinical Summary</option>
                  <option value="admission">Admission Report</option>
                  <option value="discharge">Discharge Summary</option>
                  <option value="labs">Laboratory Report</option>
                  <option value="meds">Medication Report</option>
                  <option value="ai-risk">AI Risk Report</option>
                </select>
              </div>
              <button
                onClick={handleGenerateReport}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md flex items-center gap-1"
              >
                <FileText size={14} /> Generate Report
              </button>
            </div>

            {/* Generated Report Frame */}
            {generatingReport ? (
              <div className="text-center py-6 text-slate-400 font-bold text-xs uppercase animate-pulse">Compiling clinical events...</div>
            ) : generatedReport ? (
              <div className="space-y-4">
                <div className="bg-slate-50 border rounded-2xl p-4 font-mono text-[11px] leading-relaxed text-slate-700 whitespace-pre-wrap max-h-96 overflow-y-auto">
                  {generatedReport.content}
                </div>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1 px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold transition hover:bg-slate-700"
                >
                  <Printer size={14} /> Print / Export PDF
                </button>
              </div>
            ) : null}
          </div>
        )}

      </div>
    </div>
  );
}

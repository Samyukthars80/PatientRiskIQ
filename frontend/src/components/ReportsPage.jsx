import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  User, 
  FileText, 
  Printer, 
  ArrowLeft, 
  Activity, 
  Pill, 
  Calendar, 
  Building, 
  Clock, 
  AlertTriangle 
} from 'lucide-react';
import { getPatients, searchPatients, getPatientDetails } from '../api';

const RISK_COLORS = {
  1: '#10B981', // Emerald
  2: '#3B82F6', // Blue
  3: '#F59E0B', // Amber
  4: '#F97316', // Orange
  5: '#EF4444'  // Red
};

const RISK_TEXTS = {
  1: 'Low',
  2: 'Moderate',
  3: 'Elevated',
  4: 'High',
  5: 'Critical'
};

export default function ReportsPage() {
  const [dbPatients, setDbPatients] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');
  
  const dropdownRef = useRef(null);

  // Load default available patients list
  useEffect(() => {
    const fetchDefaultPatients = async () => {
      try {
        const data = await getPatients(20);
        setDbPatients(data);
      } catch (err) {
        console.error("Failed to load patients list:", err);
      }
    };
    fetchDefaultPatients();
  }, []);

  // Fetch Autocomplete Suggestions
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (searchInput.trim().length < 2) {
        setSuggestions([]);
        return;
      }
      try {
        const results = await searchPatients(searchInput.trim(), 15);
        setSuggestions(results);
      } catch (err) {
        console.error(err);
      }
    };

    const delayDebounce = setTimeout(() => {
      fetchSuggestions();
    }, 150);

    return () => clearTimeout(delayDebounce);
  }, [searchInput]);

  // Click outside search dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch patient details for report
  useEffect(() => {
    if (!selectedPatientId) {
      setPatientData(null);
      return;
    }
    const loadDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getPatientDetails(selectedPatientId);
        setPatientData(data);
      } catch (err) {
        console.error(err);
        setError("Failed to retrieve EMR patient data for report.");
      } finally {
        setLoading(false);
      }
    };
    loadDetails();
  }, [selectedPatientId]);

  const selectPatient = (patient) => {
    setSelectedPatientId(patient.subject_id.toString());
    setSearchInput('');
    setSuggestions([]);
    setShowDropdown(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 select-none text-white w-full print:bg-white print:text-black">
      
      {/* Hide controls during printing */}
      <div className="print:hidden space-y-6">
        
        {/* Reports Header */}
        <section className="glass-panel rounded-[32px] border border-dark-border p-6 shadow-xl w-full">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-indigo-400">EMR Reporting Center</p>
              <h2 className="mt-1 text-2xl font-black text-white tracking-tight">Clinical outreach briefs & summary exports</h2>
              <p className="mt-1 text-xs text-dark-muted max-w-2xl leading-relaxed">
                Generate and export standardized health briefs, complete medication history, and GNN clinical risk summaries from the MIMIC-IV database.
              </p>
            </div>
            
            {patientData && (
              <button 
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white transition shadow-lg shrink-0"
              >
                <Printer size={14} /> Export EMR Report PDF
              </button>
            )}
          </div>
        </section>

        {/* Patient Selection bar */}
        <div className="relative flex-1 max-w-2xl" ref={dropdownRef}>
          <div className="relative flex items-center">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search size={15} className="text-dark-muted" />
            </span>
            <input 
              type="text" 
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              placeholder="Search patient record to export summary..." 
              className="w-full bg-dark-card border border-dark-border pl-10 pr-4 py-2.5 rounded-xl text-xs font-semibold text-white placeholder-dark-muted focus:outline-none focus:border-indigo-500 transition duration-150 shadow-inner"
            />
          </div>

          {showDropdown && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-dark-card border border-dark-border rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-dark-border/40 max-h-60 overflow-y-auto">
              {searchInput.trim().length < 2 ? (
                <>
                  <div className="px-4 py-2 text-[9px] font-black uppercase tracking-wider text-dark-muted bg-dark-bg/40">
                    Available Patients in Database
                  </div>
                  {dbPatients.map((pt) => (
                    <div 
                      key={pt.subject_id}
                      onClick={() => selectPatient(pt)}
                      className="px-4 py-2 cursor-pointer flex justify-between items-center hover:bg-dark-border/10 transition"
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0">
                          <User size={12} className="text-indigo-400" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{pt.name}</p>
                          <p className="text-[10px] text-dark-muted mt-0.5">ID: {pt.subject_id} • {pt.gender} • Age {pt.age}</p>
                        </div>
                      </div>
                      <span className="text-[9px] font-bold text-indigo-400">Generate Report</span>
                    </div>
                  ))}
                </>
              ) : (
                suggestions.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-dark-muted font-bold text-center">
                    No matching patient record found.
                  </div>
                ) : (
                  suggestions.map((pt) => (
                    <div 
                      key={pt.subject_id}
                      onClick={() => selectPatient(pt)}
                      className="px-4 py-2 cursor-pointer flex justify-between items-center hover:bg-dark-border/10 transition"
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0">
                          <User size={12} className="text-indigo-400" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{pt.name}</p>
                          <p className="text-[10px] text-dark-muted mt-0.5">ID: {pt.subject_id} • {pt.gender} • Age {pt.age}</p>
                        </div>
                      </div>
                      <span className="text-[9px] font-bold text-indigo-400">Generate Report</span>
                    </div>
                  ))
                )
              )}
            </div>
          )}
        </div>

      </div>

      {/* Report view or empty states */}
      {loading && (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 w-full bg-dark-card border border-dark-border rounded-2xl shadow-xl">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
          <p className="text-dark-muted font-bold text-xs">Assembling EMR chart summaries and calculations...</p>
        </div>
      )}

      {error && (
        <div className="p-6 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl text-xs flex items-center gap-3 w-full border-l-4">
          <AlertTriangle size={20} className="shrink-0" />
          <div>
            <h4 className="font-bold text-sm text-white">EHR Retrieval Error</h4>
            <p className="text-[11px] text-red-300/80 mt-1">{error}</p>
          </div>
        </div>
      )}

      {!loading && !error && !patientData && (
        <div className="bg-dark-card border border-dark-border p-8 rounded-[32px] flex flex-col items-center justify-center text-center space-y-4 min-h-[300px] shadow-xl w-full print:hidden">
          <div className="h-14 w-14 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-md">
            <FileText className="text-indigo-400" size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white tracking-wide">No EMR Record Loaded</h3>
            <p className="text-[11px] text-dark-muted max-w-sm leading-relaxed">
              Use the reports search input above or select an available patient to generate exportable summaries.
            </p>
          </div>
        </div>
      )}

      {/* Printable Report Panel */}
      {!loading && !error && patientData && (
        <div className="space-y-6">
          
          {/* Tab Selector - Hidden during print */}
          <div className="flex flex-wrap gap-1 border-b border-dark-border/40 pb-1.5 print:hidden">
            {[
              { id: 'summary', label: 'Patient Summary' },
              { id: 'clinical', label: 'Clinical Summary' },
              { id: 'medications', label: 'Medication History' },
              { id: 'labs', label: 'Laboratory Report' },
              { id: 'timeline', label: 'Timeline Report' },
              { id: 'risk', label: 'AI Risk Report' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 ${
                  activeTab === tab.id 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'text-dark-muted hover:text-white hover:bg-dark-border/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Printable Container */}
          <div className="bg-dark-card border border-dark-border p-8 rounded-[24px] shadow-2xl w-full print:bg-white print:text-black print:border-none print:shadow-none print:p-0 print:m-0">
            
            {/* Standard EMR Letterhead */}
            <div className="flex justify-between items-start border-b border-dark-border/60 pb-6 mb-6 print:border-black/20">
              <div>
                <h1 className="text-lg font-black text-white print:text-black tracking-tight uppercase">MIMIC-IV Medical Center</h1>
                <p className="text-[10px] text-dark-muted print:text-slate-500 font-bold uppercase tracking-wider mt-1">EMR Clinical Trajectory Brief</p>
              </div>
              <div className="text-right text-[10px] text-dark-muted print:text-slate-500 font-bold">
                <p>Record Date: 2026-07-03</p>
                <p>Attending: {patientData.patient_information.assigned_doctor}</p>
              </div>
            </div>

            {/* Core Patient metadata - Always printed */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-dark-bg/40 border border-dark-border/50 p-4 rounded-xl mb-6 text-xs font-bold print:bg-slate-50 print:border-slate-200 print:text-black">
              <div>
                <span className="text-[9px] text-dark-muted print:text-slate-500 block uppercase">Patient Name</span>
                <span className="text-white print:text-black">{patientData.patient_information.name}</span>
              </div>
              <div>
                <span className="text-[9px] text-dark-muted print:text-slate-500 block uppercase">Subject ID</span>
                <span className="text-white print:text-black">{patientData.patient_information.subject_id}</span>
              </div>
              <div>
                <span className="text-[9px] text-dark-muted print:text-slate-500 block uppercase">Age / Gender</span>
                <span className="text-white print:text-black">{patientData.patient_information.age} yrs / {patientData.patient_information.gender}</span>
              </div>
              <div>
                <span className="text-[9px] text-dark-muted print:text-slate-500 block uppercase">Insurance Carrier</span>
                <span className="text-white print:text-black">{patientData.patient_information.insurance}</span>
              </div>
            </div>

            {/* REPORT TAB RENDERINGS */}
            
            {/* 1. Patient Summary */}
            {(activeTab === 'summary' || window.matchMedia('print').matches) && (
              <div className={activeTab === 'summary' ? 'space-y-4' : 'hidden print:block space-y-4'}>
                <h3 className="text-xs font-black text-indigo-400 print:text-black uppercase tracking-widest border-b border-dark-border/40 print:border-black/20 pb-1.5 mb-3 flex items-center gap-1.5">
                  <User size={14} /> Demographic & Admission Overview
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-2.5">
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Race/Ethnicity:</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.race}</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Marital Status:</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.marital_status}</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Primary Diagnosis:</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.primary_diagnosis}</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Clinical Ward:</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.current_ward}</span></p>
                  </div>
                  <div className="space-y-2.5">
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Admitted Date:</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.admission_date}</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Current EMR Status:</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.current_status}</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Length of Stay (days):</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.los}</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-100 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Smoking History:</span> <span className="font-bold text-white print:text-black">{patientData.patient_information.smoking_status}</span></p>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Clinical Summary */}
            {(activeTab === 'clinical' || window.matchMedia('print').matches) && (
              <div className={activeTab === 'clinical' ? 'space-y-6 mt-6' : 'hidden print:block space-y-6 mt-6'}>
                <h3 className="text-xs font-black text-indigo-400 print:text-black uppercase tracking-widest border-b border-dark-border/40 print:border-black/20 pb-1.5 mb-3 flex items-center gap-1.5">
                  <FileText size={14} /> Clinical Diagnostics Summary (ICD Codes)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Diagnoses */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black uppercase text-indigo-300 print:text-black tracking-wider">ICD Diagnoses</h4>
                    <div className="space-y-1.5">
                      {patientData.diagnoses.map((diag, idx) => (
                        <div key={idx} className="flex justify-between text-xs font-bold p-2 bg-dark-bg/40 border border-dark-border/50 rounded-lg print:bg-slate-50 print:border-slate-200 print:text-black">
                          <span className="font-mono text-indigo-300 print:text-slate-600 mr-2">{diag.code}</span>
                          <span className="truncate max-w-[220px] print:max-w-none text-right">{diag.description}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Procedures */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black uppercase text-indigo-300 print:text-black tracking-wider">ICD Procedures</h4>
                    <div className="space-y-1.5">
                      {patientData.procedures.length === 0 ? (
                        <p className="text-xs text-dark-muted font-bold p-3 bg-dark-bg/40 border border-dark-border/50 rounded-lg text-center">No active surgical/procedure logs.</p>
                      ) : (
                        patientData.procedures.map((proc, idx) => (
                          <div key={idx} className="flex justify-between text-xs font-bold p-2 bg-dark-bg/40 border border-dark-border/50 rounded-lg print:bg-slate-50 print:border-slate-200 print:text-black">
                            <span className="font-mono text-indigo-300 print:text-slate-600 mr-2">{proc.code}</span>
                            <span className="truncate max-w-[220px] print:max-w-none text-right">{proc.description}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* 3. Medication History */}
            {(activeTab === 'medications' || window.matchMedia('print').matches) && (
              <div className={activeTab === 'medications' ? 'space-y-4 mt-6' : 'hidden print:block space-y-4 mt-6'}>
                <h3 className="text-xs font-black text-indigo-400 print:text-black uppercase tracking-widest border-b border-dark-border/40 print:border-black/20 pb-1.5 mb-3 flex items-center gap-1.5">
                  <Pill size={14} /> Prescribed Medication Registry
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-bold text-left border-collapse">
                    <thead>
                      <tr className="text-dark-muted print:text-slate-500 uppercase border-b border-dark-border/30 print:border-black/20 text-[9px] tracking-wider">
                        <th className="py-2">Drug Name</th>
                        <th className="py-2">Dosage</th>
                        <th className="py-2">Route</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-border/20 print:divide-slate-200 text-white/90 print:text-black">
                      {patientData.medications.map((med, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5">{med.drug}</td>
                          <td className="py-2.5 font-mono">{med.dose_val} {med.dose_unit}</td>
                          <td className="py-2.5 uppercase text-indigo-300 print:text-slate-600">{med.route}</td>
                          <td className="py-2.5">
                            <span className="px-1.5 py-0.5 rounded text-[8px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 print:bg-slate-100 print:text-slate-600 print:border-none">Active</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. Laboratory Report */}
            {(activeTab === 'labs' || window.matchMedia('print').matches) && (
              <div className={activeTab === 'labs' ? 'space-y-4 mt-6' : 'hidden print:block space-y-4 mt-6'}>
                <h3 className="text-xs font-black text-indigo-400 print:text-black uppercase tracking-widest border-b border-dark-border/40 print:border-black/20 pb-1.5 mb-3 flex items-center gap-1.5">
                  <FileText size={14} /> Laboratory Trends & Measurements
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-bold text-left border-collapse">
                    <thead>
                      <tr className="text-dark-muted print:text-slate-500 uppercase border-b border-dark-border/30 print:border-black/20 text-[9px] tracking-wider">
                        <th className="py-2">Lab Test</th>
                        <th className="py-2">Value</th>
                        <th className="py-2">Ref Range</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Checked At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-border/20 print:divide-slate-200 text-white/90 print:text-black">
                      {patientData.laboratory_results.map((lab, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5">{lab.name}</td>
                          <td className="py-2.5 font-mono">{lab.val}</td>
                          <td className="py-2.5 text-dark-muted print:text-slate-500">{lab.normal_range || 'N/A'}</td>
                          <td className="py-2.5">
                            <span className={`px-1.5 py-0.5 rounded text-[8px] ${
                              lab.status === 'Abnormal' 
                                ? 'bg-red-500/15 text-red-400 border border-red-500/20' 
                                : 'bg-green-500/15 text-green-400 border border-green-500/20'
                            }`}>
                              {lab.status}
                            </span>
                          </td>
                          <td className="py-2.5 text-dark-muted print:text-slate-500">{lab.date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. Timeline Report */}
            {(activeTab === 'timeline' || window.matchMedia('print').matches) && (
              <div className={activeTab === 'timeline' ? 'space-y-4 mt-6' : 'hidden print:block space-y-4 mt-6'}>
                <h3 className="text-xs font-black text-indigo-400 print:text-black uppercase tracking-widest border-b border-dark-border/40 print:border-black/20 pb-1.5 mb-3 flex items-center gap-1.5">
                  <Clock size={14} /> Chronological Timeline Logs
                </h3>
                <div className="space-y-3 relative border-l border-dark-border/40 print:border-black/10 ml-2 pl-4 py-2">
                  {patientData.timeline.slice(0, 12).map((evt, idx) => (
                    <div key={idx} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500 print:bg-slate-400" />
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-1.5">
                        <span className="font-bold text-white print:text-black">{evt.event_type} - {evt.event_name}</span>
                        <span className="text-[10px] text-dark-muted print:text-slate-500 font-semibold">{evt.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-dark-muted print:text-slate-500 font-semibold mt-0.5">{evt.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. AI Risk Report */}
            {(activeTab === 'risk' || window.matchMedia('print').matches) && (
              <div className={activeTab === 'risk' ? 'space-y-4 mt-6' : 'hidden print:block space-y-4 mt-6'}>
                <h3 className="text-xs font-black text-indigo-400 print:text-black uppercase tracking-widest border-b border-dark-border/40 print:border-black/20 pb-1.5 mb-3 flex items-center gap-1.5">
                  <Activity size={14} /> Clinical Decision Support AI Analysis
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  
                  {/* Risk Profile Card */}
                  <div className="bg-dark-bg/60 border border-dark-border p-4 rounded-xl space-y-2.5 print:bg-slate-50 print:border-slate-200 print:text-black">
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Overall GNN Risk:</span> <span className="font-black text-white print:text-black">{(patientData.risk_prediction.overall_risk * 100).toFixed(1)}%</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Hospitalization Risk:</span> <span className="font-black text-white print:text-black">{(patientData.risk_prediction.hospitalization_risk * 100).toFixed(1)}%</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Readmission Risk:</span> <span className="font-black text-white print:text-black">{(patientData.risk_prediction.readmission_risk * 100).toFixed(1)}%</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Mortality Risk:</span> <span className="font-black text-white print:text-black">{(patientData.risk_prediction.mortality_risk * 100).toFixed(1)}%</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">ICU Admission Risk:</span> <span className="font-black text-white print:text-black">{(patientData.risk_prediction.icu_risk * 100).toFixed(1)}%</span></p>
                  </div>

                  {/* CDSS Metadata Card */}
                  <div className="bg-dark-bg/60 border border-dark-border p-4 rounded-xl space-y-2.5 print:bg-slate-50 print:border-slate-200 print:text-black">
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Model Confidence Score:</span> <span className="font-black text-white print:text-black">{(patientData.risk_prediction.confidence_score * 100).toFixed(1)}%</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Model Name / Version:</span> <span className="font-black text-white print:text-black">{patientData.risk_prediction.model_version}</span></p>
                    <p className="flex justify-between border-b border-dark-border/20 print:border-slate-200 pb-1.5"><span className="text-dark-muted print:text-slate-500 font-bold">Prediction Timestamp:</span> <span className="font-black text-white print:text-black">{patientData.risk_prediction.timestamp}</span></p>
                  </div>

                </div>
              </div>
            )}

            {/* Clinician Sign-off footer - Always printed */}
            <div className="mt-8 border-t border-dark-border/60 print:border-black/20 pt-6 flex justify-between items-center text-[10px] text-dark-muted print:text-slate-500 font-bold">
              <div>
                <p>Printed By: Curo AI EMR Assistant</p>
                <p className="mt-1">MIMIC-IV CDSS Model Validation Signed off</p>
              </div>
              <div className="text-right border-t border-dashed border-dark-border/60 print:border-black/30 w-40 pt-4 mt-2">
                Attending Physician Signature
              </div>
            </div>

          </div>

        </div>
      )}

      {/* Embedded print css styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          /* Hide sidebar, navigation bars, controls */
          header, footer, nav, aside, .print\\:hidden, #sidebar, .tabs-selector {
            display: none !important;
          }
          /* Expand printable space */
          main, .workspace, .print\\:block {
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
        }
      `}} />

    </div>
  );
}

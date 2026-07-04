import React, { useState, useEffect } from 'react';
import { 
  Settings, Save, ShieldAlert, CheckCircle, RefreshCw, User, 
  Building, Bell, Shield, Eye, Sparkles, Heart, Globe, Info, Sliders 
} from 'lucide-react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');

  // 10 setting sections state
  const [general, setGeneral] = useState({ clinic_name: 'Main EMR Wing', site_code: 'BOS-01' });
  const [doctorProfile, setDoctorProfile] = useState({ name: 'Dr. Morgan', email: 'dr.morgan@prchealth.ai', phone: '617-555-0199', specialization: 'Clinical Lead' });
  const [hospitalInfo, setHospitalInfo] = useState({ name: 'Boston Mitchell Clinical Hospital', department: 'Critical Care Cardiology', code: 'MITCHELL-01', phone: '617-555-0100', address: '75 Francis St, Boston, MA' });
  const [notifications, setNotifications] = useState({ high_risk_alerts: true, daily_briefing: true, email_notif: false });
  const [security, setSecurity] = useState({ session_timeout: 30, two_factor: false });
  const [appearance, setAppearance] = useState({ theme: 'light', font_size: 'medium' });
  const [aiSettings, setAiSettings] = useState({ model: 'Clinical-GNN-v2.1', explanation_format: 'SHAP summary', temperature: 0.2 });
  const [clinicalPrefs, setClinicalPrefs] = useState({ triage_threshold: 'Elevated (Tier 3+)', default_view: 'Timeline' });
  const [language, setLanguage] = useState({ locale: 'en-US' });
  const [about, setAbout] = useState({ version: 'v3.5.1-GNN', build: 'b83c271-release', copyright: '2026 PatientRiskIQ' });

  const fetchAllSettings = async () => {
    setLoading(true);
    try {
      const keys = [
        { key: 'general', setter: setGeneral },
        { key: 'doctor_profile', setter: setDoctorProfile },
        { key: 'hospital_info', setter: setHospitalInfo },
        { key: 'notifications', setter: setNotifications },
        { key: 'security', setter: setSecurity },
        { key: 'appearance', setter: setAppearance },
        { key: 'ai_settings', setter: setAiSettings },
        { key: 'clinical_preferences', setter: setClinicalPrefs },
        { key: 'language', setter: setLanguage },
        { key: 'about', setter: setAbout }
      ];

      for (const item of keys) {
        const res = await fetch(`http://127.0.0.1:8000/api/settings/${item.key}`);
        if (res.ok) {
          const data = await res.json();
          // If we received an object with values, update state
          if (data && Object.keys(data).length > 0) {
            item.setter(prev => ({ ...prev, ...data }));
          }
        }
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllSettings();
  }, []);

  const handleSave = async (key, payload) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/settings/${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setSavedMessage("Settings saved successfully!");
        setTimeout(() => setSavedMessage(''), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Sliders },
    { id: 'doctor_profile', label: 'Doctor Profile', icon: User },
    { id: 'hospital_info', label: 'Hospital Information', icon: Building },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Eye },
    { id: 'ai_assistant', label: 'AI Assistant', icon: Sparkles },
    { id: 'clinical_preferences', label: 'Clinical Preferences', icon: Heart },
    { id: 'language', label: 'Language', icon: Globe },
    { id: 'about', label: 'About', icon: Info },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Settings size={22} className="text-emerald-600" /> Clinic Operations Settings
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">Configure EMR profiles, notification feeds, UI display styles, and Clinical GNN AI attributes.</p>
        </div>
        {savedMessage && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-2xl border border-emerald-100 animate-bounce">
            <CheckCircle size={14} /> {savedMessage}
          </span>
        )}
      </div>

      {loading ? (
        <div className="text-center py-10">
          <RefreshCw size={24} className="animate-spin text-emerald-600 mx-auto" />
          <p className="text-xs text-slate-400 mt-2 font-bold">Querying settings registry...</p>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar Tab List */}
          <div className="w-full lg:w-64 shrink-0 bg-white border border-emerald-100 rounded-3xl p-4 shadow-sm space-y-1 h-fit">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Form Content Panel */}
          <div className="flex-1 bg-white border border-emerald-100 rounded-3xl p-6 shadow-sm min-h-[400px] flex flex-col justify-between">
            <div>
              {/* Tab 1: General */}
              {activeTab === 'general' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">General Settings</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Clinic Wing Name</label>
                      <input
                        type="text"
                        value={general.clinic_name}
                        onChange={(e) => setGeneral({ ...general, clinic_name: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Site Identifier Code</label>
                      <input
                        type="text"
                        value={general.site_code}
                        onChange={(e) => setGeneral({ ...general, site_code: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Doctor Profile */}
              {activeTab === 'doctor_profile' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Physician Profile Preferences</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Display Name</label>
                      <input
                        type="text"
                        value={doctorProfile.name}
                        onChange={(e) => setDoctorProfile({ ...doctorProfile, name: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Email Address</label>
                      <input
                        type="email"
                        value={doctorProfile.email}
                        onChange={(e) => setDoctorProfile({ ...doctorProfile, email: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Duty phone</label>
                        <input
                          type="text"
                          value={doctorProfile.phone}
                          onChange={(e) => setDoctorProfile({ ...doctorProfile, phone: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Specialization</label>
                        <input
                          type="text"
                          value={doctorProfile.specialization}
                          onChange={(e) => setDoctorProfile({ ...doctorProfile, specialization: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Hospital Information */}
              {activeTab === 'hospital_info' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Hospital Information</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Hospital Facility Name</label>
                      <input
                        type="text"
                        value={hospitalInfo.name}
                        onChange={(e) => setHospitalInfo({ ...hospitalInfo, name: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Attending Department</label>
                      <input
                        type="text"
                        value={hospitalInfo.department}
                        onChange={(e) => setHospitalInfo({ ...hospitalInfo, department: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Physical Address</label>
                      <input
                        type="text"
                        value={hospitalInfo.address}
                        onChange={(e) => setHospitalInfo({ ...hospitalInfo, address: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Contact Number</label>
                        <input
                          type="text"
                          value={hospitalInfo.phone}
                          onChange={(e) => setHospitalInfo({ ...hospitalInfo, phone: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Hospital Code</label>
                        <input
                          type="text"
                          value={hospitalInfo.code}
                          onChange={(e) => setHospitalInfo({ ...hospitalInfo, code: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: Notifications */}
              {activeTab === 'notifications' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Notifications Setup</h3>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifications.high_risk_alerts}
                        onChange={(e) => setNotifications({ ...notifications, high_risk_alerts: e.target.checked })}
                        className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">Critical Patient CDSS Alerts</p>
                        <p className="text-[10px] text-slate-400">Escalate notifications immediately for Tier 4-5 patient risk thresholds.</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifications.daily_briefing}
                        onChange={(e) => setNotifications({ ...notifications, daily_briefing: e.target.checked })}
                        className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">Daily Ward Risk Briefing</p>
                        <p className="text-[10px] text-slate-400">Receive cohort summaries and bed occupancy statistics at 07:00 AM.</p>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* Tab 5: Security */}
              {activeTab === 'security' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">SSO & Access Security</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Inactivity Timeout (Minutes)</label>
                      <input
                        type="number"
                        value={security.session_timeout}
                        onChange={(e) => setSecurity({ ...security, session_timeout: parseInt(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={security.two_factor}
                        onChange={(e) => setSecurity({ ...security, two_factor: e.target.checked })}
                        className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">Enforce Multi-Factor SSO Auth</p>
                        <p className="text-[10px] text-slate-400">Require secondary PIN code or hospital badge scan for access authorization.</p>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* Tab 6: Appearance */}
              {activeTab === 'appearance' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Appearance Settings</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">UI Color Theme Mode</label>
                      <select
                        value={appearance.theme}
                        onChange={(e) => setAppearance({ ...appearance, theme: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="light">Standard Light Mode</option>
                        <option value="dark">Clinical Dark Mode</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Accessibility Font Scale</label>
                      <select
                        value={appearance.font_size}
                        onChange={(e) => setAppearance({ ...appearance, font_size: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="small">Small (Dense Layout)</option>
                        <option value="medium">Medium (Standard)</option>
                        <option value="large">Large (High Contrast)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 7: AI Assistant */}
              {activeTab === 'ai_assistant' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">AI GNN Decision Support Settings</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Active Curo AI Neural Model</label>
                      <select
                        value={aiSettings.model}
                        onChange={(e) => setAiSettings({ ...aiSettings, model: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="Clinical-GNN-v2.1">Clinical-GNN-v2.1 (GAT Propagator)</option>
                        <option value="MIMIC-LSTM-v1.4">MIMIC-LSTM-v1.4 (Sequential Encoder)</option>
                        <option value="Hybrid-Ensemble-v3.0">Hybrid-Ensemble-v3.0 (Combined)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">SHAP Tree Explanation Format</label>
                      <select
                        value={aiSettings.explanation_format}
                        onChange={(e) => setAiSettings({ ...aiSettings, explanation_format: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="SHAP summary">SHAP Comorbidity Summary Tree</option>
                        <option value="Raw weight contributions">Raw Weight Contributions Only</option>
                        <option value="Narrative counterfactuals">Text Narrative Counterfactuals</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 8: Clinical Preferences */}
              {activeTab === 'clinical_preferences' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Attending Clinical Triage Defaults</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Risk Escalation Threshold</label>
                      <select
                        value={clinicalPrefs.triage_threshold}
                        onChange={(e) => setClinicalPrefs({ ...clinicalPrefs, triage_threshold: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="Elevated (Tier 3+)">Elevated (Tier 3+)</option>
                        <option value="High (Tier 4+)">High (Tier 4+)</option>
                        <option value="Critical (Tier 5)">Critical (Tier 5 Only)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Default Patient365 Panel View</label>
                      <select
                        value={clinicalPrefs.default_view}
                        onChange={(e) => setClinicalPrefs({ ...clinicalPrefs, default_view: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="Timeline">Timeline History Graph</option>
                        <option value="Diagnoses">ICD Active Diagnoses List</option>
                        <option value="Lab Trends">Laboratory Trend Measurements</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 9: Language */}
              {activeTab === 'language' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Language & Internationalization</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">System Locale Language</label>
                      <select
                        value={language.locale}
                        onChange={(e) => setLanguage({ locale: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="en-US">English (United States)</option>
                        <option value="es-ES">Español (Spain)</option>
                        <option value="zh-CN">简体中文 (China)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 10: About */}
              {activeTab === 'about' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">About PatientRiskIQ EMR</h3>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs font-semibold text-slate-500 space-y-2 leading-relaxed">
                    <p><strong>System Version:</strong> {about.version}</p>
                    <p><strong>Git Release Build:</strong> <span className="font-mono text-[10px]">{about.build}</span></p>
                    <p><strong>SQLite Schema Build:</strong> MIMIC-IV-CDS-2026</p>
                    <p className="border-t border-slate-200/60 pt-2 text-[10px] text-slate-400">{about.copyright} Mitchell EMR Systems. All rights reserved.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Action Bar */}
            {activeTab !== 'about' && (
              <button
                onClick={() => {
                  if (activeTab === 'general') handleSave('general', general);
                  if (activeTab === 'doctor_profile') handleSave('doctor_profile', doctorProfile);
                  if (activeTab === 'hospital_info') handleSave('hospital_info', hospitalInfo);
                  if (activeTab === 'notifications') handleSave('notifications', notifications);
                  if (activeTab === 'security') handleSave('security', security);
                  if (activeTab === 'appearance') handleSave('appearance', appearance);
                  if (activeTab === 'ai_assistant') handleSave('ai_settings', aiSettings);
                  if (activeTab === 'clinical_preferences') handleSave('clinical_preferences', clinicalPrefs);
                  if (activeTab === 'language') handleSave('language', language);
                }}
                className="flex items-center justify-center gap-1.5 w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-2xl transition shadow-md mt-6"
              >
                <Save size={14} /> Save {tabs.find(t => t.id === activeTab)?.label} Settings
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, X, Sparkles, RefreshCw, FileText, Clipboard, Heart, Activity } from 'lucide-react';
import axios from 'axios';

export default function ChatBot({ doctorName = 'Doctor' }) {
  const [open, setOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [responseHtml, setResponseHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('summary');

  const handleAction = async (actionName) => {
    const currentPatientId = patientId.trim();
    if (!currentPatientId) {
      alert("Please enter a valid Patient ID first.");
      return;
    }
    setLoading(true);
    setResponseHtml('');
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/ai/assistant', {
        patient_id: currentPatientId,
        action: actionName
      });
      setResponseHtml(response.data.text);
      setActiveTab(actionName);
    } catch (error) {
      console.error(error);
      setResponseHtml('<strong>Error:</strong> Failed to generate AI insights. Verify patient ID is valid and active in SQLite database.');
    } finally {
      setLoading(false);
    }
  };

  const actionButtons = [
    { label: 'Summarize Patient', action: 'summarize', icon: User },
    { label: 'Explain Risk', action: 'explain_risk', icon: ShieldAlert },
    { label: 'Clinical Notes', action: 'notes', icon: FileText },
    { label: 'Discharge Summary', action: 'discharge', icon: Clipboard },
    { label: 'Referral Letter', action: 'referral', icon: Mail }
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 font-sans select-none">
      {open && (
        <div className="w-[380px] rounded-3xl border border-emerald-100 bg-white/95 shadow-[0_20px_60px_-20px_rgba(100,126,128,0.24)] backdrop-blur-xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between bg-emerald-50 px-4 py-4 text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <Sparkles size={18} />
              </div>
              <div>
                <p className="font-bold text-slate-800">Curo AI Assistant</p>
                <p className="text-xs text-slate-500">Curo AI Clinical Intelligence</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-emerald-100 bg-white/90 p-2 text-slate-500 transition hover:text-slate-700"
            >
              <X size={16} />
            </button>
          </div>

          {/* Form to Input ID */}
          <div className="p-4 bg-slate-50/50 border-b border-emerald-50 space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-400">Current Patient Context</label>
            <input
              type="number"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              placeholder="Enter Patient ID (e.g. 10001725)"
              className="w-full rounded-2xl border border-emerald-100 bg-white px-4 py-2.5 text-xs text-slate-700 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-200 font-bold"
            />
          </div>

          {/* Action Quick Grid */}
          <div className="p-3 bg-white grid grid-cols-2 gap-2 border-b border-emerald-50">
            {actionButtons.map(btn => (
              <button
                key={btn.action}
                onClick={() => handleAction(btn.action)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-bold transition border ${
                  activeTab === btn.action
                    ? 'bg-emerald-100 border-emerald-200 text-emerald-700'
                    : 'bg-slate-50 border-slate-100 hover:bg-slate-100 text-slate-600'
                }`}
              >
                <span>{btn.label}</span>
              </button>
            ))}
          </div>

          {/* Output Display Container */}
          <div className="h-[250px] overflow-y-auto px-4 py-4 space-y-3 bg-white">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2">
                <RefreshCw size={24} className="animate-spin text-emerald-600" />
                <p className="text-[10px] font-bold">Generating Attending AI Narrative...</p>
              </div>
            ) : responseHtml ? (
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-semibold text-slate-700 leading-relaxed whitespace-pre-wrap">
                {responseHtml}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 text-center px-4 space-y-2">
                <Sparkles size={20} className="text-emerald-400" />
                <p className="text-xs font-bold">No active prompt selected.</p>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Enter a Patient ID above and select a Curo AI trigger (e.g. Summarize Patient or Explain Risk).
                </p>
              </div>
            )}
          </div>

          {/* Footer Info */}
          <div className="px-4 py-3 bg-slate-50 border-t border-emerald-50 text-[9px] text-slate-400 font-bold text-center">
            Curo AI Attending Assistant: {doctorName} • Model: Clinical-GNN-v2.1
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-3 rounded-full bg-emerald-500 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_20px_50px_-15px_rgba(16,185,129,0.45)] transition hover:bg-emerald-400"
      >
        <Sparkles size={18} className={open ? 'rotate-45 transition' : ''} />
        {open ? 'Close Curo AI' : 'Open Curo AI'}
      </button>
    </div>
  );
}

// Dummy icon replacements to prevent compile failures
const User = () => null;
const ShieldAlert = () => null;
const Mail = () => null;

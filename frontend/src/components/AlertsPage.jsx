import React, { useState, useEffect } from 'react';
import { AlertTriangle, ShieldAlert, CheckCircle, RefreshCw, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AlertsPage({ onMemberSelect }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/alerts/active');
      const data = await res.json();
      setAlerts(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleAlertClick = (alert) => {
    localStorage.setItem('alert_scroll_to', alert.title);
    onMemberSelect(alert.subject_id.toString());
    navigate('/risk-prediction');
  };

  return (
    <div className="space-y-6 text-slate-700 w-full select-none font-sans">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="text-rose-500" size={24} /> CDSS Active Clinical Alerts
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">Real-time alerts calculated from patient laboratory measurements and GNN model runs.</p>
        </div>
      </div>

      <div className="bg-white border border-emerald-100 rounded-3xl p-6 shadow-sm">
        {loading ? (
          <div className="text-center py-10">
            <RefreshCw size={24} className="animate-spin text-emerald-600 mx-auto" />
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-12 text-slate-400 font-medium">
            No active critical alarms. All patient bio-markers within normal threshold parameters.
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert, i) => (
              <div 
                key={i} 
                onClick={() => handleAlertClick(alert)}
                className={`p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:shadow-md transition ${
                  alert.severity === 'Critical'
                    ? 'bg-rose-50/50 border-rose-100 text-rose-800'
                    : 'bg-amber-50/50 border-amber-100 text-amber-800'
                }`}
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    alert.severity === 'Critical' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                  }`}>
                    <AlertTriangle size={18} className={alert.severity === 'Critical' ? 'animate-pulse' : ''} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-slate-800">Patient ID: {alert.subject_id}</h4>
                      <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded-full ${
                        alert.severity === 'Critical' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {alert.severity} Alert
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-600">{alert.reason}</p>
                    {alert.evidence && (
                      <p className="text-[11px] text-slate-500 font-bold bg-white/50 border border-slate-100/50 p-2 rounded-xl mt-1.5">
                        Evidence: <span className="font-medium text-slate-600">{alert.evidence}</span>
                      </p>
                    )}
                    <p className="text-[9px] text-slate-400 font-bold">Detection Date: {alert.time}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 justify-between md:justify-end">
                  <div className="md:text-right space-y-1 font-semibold">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Recommended Action</span>
                    <span className="text-xs text-slate-700 block bg-white border border-slate-100 px-3 py-1.5 rounded-xl shadow-inner font-bold">
                      {alert.recommended_action}
                    </span>
                  </div>
                  <ChevronRight size={20} className="text-slate-400" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

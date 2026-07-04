import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Activity, 
  AlertTriangle, 
  ShieldAlert, 
  TrendingUp, 
  BarChart2, 
  PieChart as PieIcon,
  ChevronRight
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  LineChart, 
  Line, 
  CartesianGrid,
  AreaChart,
  Area,
  Legend
} from 'recharts';

import { getPopulationSummary, getPopulationDiseases, getPatients } from '../api';

const RISK_COLORS = {
  '1': '#10B981', // Emerald
  '2': '#3B82F6', // Blue
  '3': '#F59E0B', // Amber
  '4': '#F97316', // Orange
  '5': '#EF4444'  // Red
};

function PopulationOverview({ onMemberSelect, onDiseaseSelect }) {
  const [summary, setSummary] = useState(null);
  const [diseases, setDiseases] = useState([]);
  const [outreachPatients, setOutreachPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [sumData, disData, ptsData] = await Promise.all([
          getPopulationSummary(),
          getPopulationDiseases(),
          getPatients(50)
        ]);
        setSummary(sumData);
        setDiseases(disData);
        
        // Sort patients by risk score descending and take top 6
        const sortedPts = [...ptsData].sort((a, b) => b.risk_score - a.risk_score);
        setOutreachPatients(sortedPts.slice(0, 6));
        setError(null);
      } catch (err) {
        console.error(err);
        setError("Failed to load population statistics. Ensure FastAPI server is running.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="text-dark-muted font-medium">Analyzing population claims data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
        <AlertTriangle size={48} className="text-red-500" />
        <h3 className="text-lg font-bold text-dark-text">Data Load Failed</h3>
        <p className="text-dark-muted max-w-md">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  // Format risk distribution data for Pie Chart
  const pieData = Object.entries(summary.risk_distribution || {}).map(([score, count]) => ({
    name: `Risk Score ${score}`,
    value: count,
    score: score
  })).filter(item => item.value > 0);

  // Take top 10 diseases for Bar Chart
  const barData = (diseases || []).slice(0, 10).map(d => ({
    name: d.code,
    prevalence: d.prevalence,
    description: d.description,
    count: d.count
  }));

  const CustomTooltipPie = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-2xl border border-emerald-100 bg-white/95 p-3 text-xs shadow-lg">
          <p className="font-semibold text-slate-800">{data.name}</p>
          <p className="mt-1 text-emerald-600">Members Count: <span className="font-semibold">{data.value}</span></p>
          <p className="text-slate-500">Percentage: <span className="font-semibold">{((data.value / summary.total_members) * 100).toFixed(1)}%</span></p>
        </div>
      );
    }
    return null;
  };

  const CustomTooltipBar = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="max-w-xs rounded-2xl border border-emerald-100 bg-white/95 p-3 text-xs shadow-lg">
          <p className="font-semibold text-slate-800">{data.name} - {data.description}</p>
          <p className="mt-1 text-emerald-600">Prevalence: <span className="font-semibold">{data.prevalence}%</span></p>
          <p className="text-slate-500">Total Cohort: <span className="font-semibold">{data.count} members</span></p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {[
          { label: 'Total Enrolled', value: summary.total_members, description: 'Active members evaluated', icon: Users, tone: 'emerald' },
          { label: 'Avg Risk Score', value: summary.avg_risk_score, description: 'Scale 1-5 (Moderate Baseline)', icon: Activity, tone: 'sky' },
          { label: 'Critical (Score 5)', value: summary.critical_members, description: 'Requires immediate care outreach', icon: ShieldAlert, tone: 'rose' },
          { label: 'High Risk (Score 4)', value: summary.high_risk_members, description: 'Active comorbidities tracking', icon: AlertTriangle, tone: 'amber' },
        ].map((item, index) => {
          const Icon = item.icon;
          const toneClasses = item.tone === 'emerald'
            ? 'bg-emerald-50 text-emerald-600'
            : item.tone === 'sky'
              ? 'bg-sky-50 text-sky-600'
              : item.tone === 'rose'
                ? 'bg-rose-50 text-rose-600'
                : 'bg-amber-50 text-amber-600';
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 + index * 0.08 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className="rounded-[24px] border border-emerald-100 bg-white/90 p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{item.label}</p>
                  <h3 className="mt-3 text-3xl font-semibold text-slate-800">{item.value}</h3>
                  <p className="mt-2 text-sm text-slate-600">{item.description}</p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toneClasses}`}>
                  <Icon size={22} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[0.95fr_1.05fr] gap-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="rounded-[28px] border border-emerald-100 bg-white/90 p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <PieIcon size={18} className="text-emerald-600" />
            <h4 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-700">Risk Score Distribution</h4>
          </div>
          <div className="relative flex min-h-[260px] items-center justify-center">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.score]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltipPie />} />
                <Legend verticalAlign="bottom" height={28} wrapperStyle={{ fontSize: '11px', color: '#64748b' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute text-center">
              <span className="block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Population</span>
              <span className="mt-1 block text-3xl font-semibold text-slate-800">{summary.total_members}</span>
              <span className="block text-sm text-slate-500">Members</span>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="rounded-[28px] border border-emerald-100 bg-white/90 p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 size={18} className="text-emerald-600" />
              <h4 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-700">Top 10 Disease Prevalence (%)</h4>
            </div>
            <span className="text-xs font-medium text-slate-500">Click code to drill-down</span>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#64748b" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<CustomTooltipBar />} cursor={{ fill: 'rgba(16, 185, 129, 0.06)' }} />
                <Bar dataKey="prevalence" radius={[8, 8, 0, 0]} cursor="pointer" onClick={(data) => onDiseaseSelect(data.name)}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#10b981' : '#34d399'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="rounded-[28px] border border-emerald-100 bg-white/90 p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-emerald-600" />
            <h4 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-700">Temporal Risk Trend (Quarterly)</h4>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.risk_trend || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="quarter" stroke="#64748b" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#64748b" domain={[1.5, 4.0]} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#d1fae5', borderRadius: '12px', color: '#334155', fontSize: '11px' }} labelStyle={{ fontWeight: 'bold' }} />
                <Area type="monotone" dataKey="avg_risk_score" stroke="#10b981" fill="url(#riskGradient)" strokeWidth={3} />
                <Line type="monotone" dataKey="avg_risk_score" stroke="#047857" strokeWidth={3} dot={{ fill: '#047857', r: 4 }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="rounded-[28px] border border-emerald-100 bg-white/90 p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] text-slate-700">
              <ShieldAlert size={16} className="text-rose-500" />
              High Priority Outreach
            </h4>
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-600">Needs Review</span>
          </div>

          <div className="space-y-3">
            {outreachPatients.map((pt) => {
              const ptId = pt.subject_id.toString();
              const ptAge = pt.age;
              const ptGender = pt.gender;
              const ptRisk = Math.min(5, Math.max(1, Math.round(pt.risk_score)));

              return (
                <div key={ptId} onClick={() => onMemberSelect(ptId)} className="flex cursor-pointer items-center justify-between rounded-2xl border border-emerald-100 bg-slate-50/70 p-3 transition duration-150 hover:border-emerald-300 hover:bg-white">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl text-sm font-semibold text-white shadow-sm" style={{ backgroundColor: RISK_COLORS[ptRisk] }}>
                      {ptRisk}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Patient {ptId}</p>
                      <p className="text-[10px] text-slate-500">Age {ptAge} • {ptGender} • ICU Clinic</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400" />
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default PopulationOverview;

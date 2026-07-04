import React, { useState, useEffect } from 'react';
import { Heart, Activity, AlertTriangle, ShieldCheck, UserCheck, ChevronRight } from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ScatterChart, 
  Scatter, 
  ZAxis,
  Cell
} from 'recharts';
import axios from 'axios';

import { useNavigate } from 'react-router-dom';

const RISK_COLORS = {
  '1': '#10B981', // Emerald
  '2': '#3B82F6', // Blue
  '3': '#F59E0B', // Amber
  '4': '#F97316', // Orange
  '5': '#EF4444'  // Red
};

function PreventiveCareAnalytics({ onMemberSelect }) {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        const response = await axios.get('http://localhost:8000/api/population/preventive');
        setAnalytics(response.data);
        setError(null);
      } catch (err) {
        console.error(err);
        setError("Failed to load preventive care metrics. Ensure the orchestrator completed successfully.");
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="text-dark-muted font-medium">Aggregating care interventions and executing counterfactual simulations...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
        <AlertTriangle size={48} className="text-red-500" />
        <h3 className="text-lg font-bold text-dark-text">Analytics Load Failed</h3>
        <p className="text-dark-muted max-w-md">{error}</p>
      </div>
    );
  }

  // Format Top Interventions
  const barData = analytics.top_interventions?.slice(0, 8).map(t => ({
    name: t.cpt_code,
    description: t.description,
    count: t.count,
    urgency: t.urgency
  })) || [];

  // Format Scatter comparison
  const scatterData = analytics.risk_comparison || [];

  const CustomTooltipBar = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-dark-card border border-dark-border p-3 rounded-lg shadow-xl text-xs max-w-xs">
          <p className="font-bold text-dark-text">{data.name} - {data.description}</p>
          <p className="text-indigo-400 mt-1">Total Recommended: <span className="font-semibold">{data.count} members</span></p>
          <p className="text-dark-muted">Urgency Tier: <span className="font-semibold">{data.urgency}</span></p>
        </div>
      );
    }
    return null;
  };

  const CustomTooltipScatter = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const reduction = data.raw_current - data.raw_potential;
      return (
        <div className="bg-dark-card border border-dark-border p-3 rounded-lg shadow-xl text-xs">
          <p className="font-bold text-white">Member ID: {data.member_id}</p>
          <p className="text-dark-text mt-1">Current Risk Tier: <span className="font-semibold text-red-400">{data.raw_current}</span></p>
          <p className="text-dark-text">Potential Risk Tier: <span className="font-semibold text-green-400">{data.raw_potential}</span></p>
          {reduction > 0 ? (
            <p className="text-indigo-400 mt-1 font-semibold">Potential Reduction: -{reduction} Tiers</p>
          ) : (
            <p className="text-dark-muted mt-1">Maintaining Baseline</p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Unmet Needs count */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Unmet Care Gaps</span>
            <h3 className="text-3xl font-extrabold text-white tracking-tight">{analytics.unmet_needs_count}</h3>
            <p className="text-xs text-dark-muted">Members missing preventive actions</p>
          </div>
          <div className="h-12 w-12 bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-400">
            <Heart size={24} />
          </div>
        </div>

        {/* Unmet percentage */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Care Gaps Ratio</span>
            <h3 className="text-3xl font-extrabold text-white tracking-tight">{analytics.unmet_percentage}%</h3>
            <p className="text-xs text-dark-muted">Of population has outstanding gaps</p>
          </div>
          <div className="h-12 w-12 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-400">
            <AlertTriangle size={24} />
          </div>
        </div>

        {/* Optimized Baseline projection */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Opportunity Index</span>
            <h3 className="text-3xl font-extrabold text-green-400 tracking-tight">
              {scatterData.filter(d => d.raw_current > d.raw_potential).length}
            </h3>
            <p className="text-xs text-green-400/80 font-medium">Members eligible for risk tier reduction</p>
          </div>
          <div className="h-12 w-12 bg-green-500/10 rounded-xl flex items-center justify-center text-green-400">
            <ShieldCheck size={24} />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Recommended Interventions */}
        <div className="glass-panel p-6 rounded-2xl min-h-[380px] flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-1">Top Care Gaps Across Population</h4>
            <p className="text-xs text-dark-muted mb-4">Total recommendation counts for Grade A/B preventive screening protocols.</p>
          </div>
          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#4B5563" tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                <YAxis stroke="#4B5563" tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                <Tooltip content={<CustomTooltipBar />} />
                <Bar dataKey="count" fill="#8B5CF6" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, index) => {
                    const color = entry.urgency === 'High' ? '#EF4444' : entry.urgency === 'Medium' ? '#F59E0B' : '#10B981';
                    return <Cell key={`cell-${index}`} fill={color} fillOpacity={0.8} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Scatter Plot: Current vs Potential Risk Score */}
        <div className="glass-panel p-6 rounded-2xl min-h-[380px] flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-1">Current vs. Potential Risk Score (Counterfactual Simulation)</h4>
            <p className="text-xs text-dark-muted mb-4">Plots members' GNN risk scores against potential scores with care gap resolution. Points below the diagonal represent improvement.</p>
          </div>
          
          <div className="flex-1 min-h-[260px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 15, right: 15, left: -25, bottom: 0 }}>
                <XAxis 
                  type="number" 
                  dataKey="current_risk" 
                  name="Current Risk" 
                  domain={[0.5, 5.5]} 
                  stroke="#4B5563" 
                  tick={{ fill: '#9CA3AF', fontSize: 9 }}
                  label={{ value: 'Current GNN Risk Score', position: 'insideBottom', fill: '#9CA3AF', offset: -5, fontSize: 10 }}
                />
                <YAxis 
                  type="number" 
                  dataKey="potential_risk" 
                  name="Potential Risk" 
                  domain={[0.5, 5.5]} 
                  stroke="#4B5563" 
                  tick={{ fill: '#9CA3AF', fontSize: 9 }}
                  label={{ value: 'Potential Risk (Simulated)', angle: -90, position: 'insideLeft', fill: '#9CA3AF', offset: 10, fontSize: 10 }}
                />
                <ZAxis type="number" range={[50, 50]} />
                <Tooltip content={<CustomTooltipScatter />} cursor={{ strokeDasharray: '3 3' }} />
                
                {/* Scatter Points */}
                <Scatter data={scatterData} fill="#3B82F6" fillOpacity={0.65}>
                  {scatterData.map((entry, index) => {
                    const reduction = entry.raw_current - entry.raw_potential;
                    const color = reduction > 0 ? '#10B981' : '#4B5563'; // Green for improvement, Gray for stable
                    return <Cell key={`cell-${index}`} fill={color} />;
                  })}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
            
            {/* Legend guide */}
            <div className="absolute top-1 right-1 flex flex-col gap-1 text-[9px] bg-dark-bg/80 border border-dark-border/40 p-2 rounded select-none font-bold uppercase tracking-wider">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                <span className="text-green-400">Tier Reduction Opportunity</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-gray-500"></span>
                <span className="text-dark-muted">Stable Baseline</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Outreach Action List (High priority 4-5 score members) */}
      <div className="glass-panel p-6 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider flex items-center gap-2">
            <UserCheck size={16} className="text-indigo-400" />
            Targeted Preventive Outreach List (Risk Tier 4-5 Cohort)
          </h4>
          <span className="text-[10px] text-dark-muted font-bold uppercase">Showing high priority outreach members</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-dark-text border-collapse">
            <thead>
              <tr className="border-b border-dark-border/60 text-xs font-semibold text-dark-muted uppercase">
                <th className="py-3 px-4">Member ID</th>
                <th className="py-3 px-4">Risk score</th>
                <th className="py-3 px-4">Demographics</th>
                <th className="py-3 px-4">Top Care Gap Recommended</th>
                <th className="py-3 px-4">Care Gaps Count</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border/40">
              {analytics.high_priority_outreach?.slice(0, 15).map((m) => (
                <tr key={m.member_id} className="hover:bg-dark-border/10">
                  <td className="py-3.5 px-4 font-bold text-white">{m.member_id}</td>
                  <td className="py-3.5 px-4">
                    <span 
                      className="px-2 py-0.5 rounded text-xs font-bold text-white shadow-sm"
                      style={{ backgroundColor: RISK_COLORS[m.risk_score] }}
                    >
                      Tier {m.risk_score}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-dark-muted">
                    Age {m.age} • {m.gender === 'M' ? 'Male' : m.gender === 'F' ? 'Female' : 'Other'} • {m.plan_type}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-white truncate max-w-xs">{m.top_intervention}</td>
                  <td className="py-3.5 px-4 font-bold text-indigo-400 text-xs">{m.intervention_count} care gaps</td>
                  <td className="py-3.5 px-4 text-right">
                    <button 
                      onClick={() => {
                        onMemberSelect(m.member_id);
                        navigate('/risk-prediction');
                      }}
                      className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 ml-auto"
                    >
                      Assess Member
                      <ChevronRight size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default PreventiveCareAnalytics;

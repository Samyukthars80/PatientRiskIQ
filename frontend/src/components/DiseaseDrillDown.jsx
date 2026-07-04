import React, { useState, useEffect } from 'react';
import { Layers, Activity, Users, AlertTriangle, ChevronRight } from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';

import { getPopulationDiseases, getMemberRisk } from '../api';
import axios from 'axios';

import { useNavigate } from 'react-router-dom';

const RISK_COLORS = {
  '1': '#10B981', // Emerald
  '2': '#3B82F6', // Blue
  '3': '#F59E0B', // Amber
  '4': '#F97316', // Orange
  '5': '#EF4444'  // Red
};

const GENDER_COLORS = {
  'M': '#6366F1',     // Indigo
  'F': '#EC4899',     // Pink
  'Other': '#10B981'  // Emerald
};

function DiseaseDrillDown({ selectedDiseaseCode, onDiseaseSelect, onMemberSelect }) {
  const navigate = useNavigate();
  const [diseasesList, setDiseasesList] = useState([]);
  const [cohortDetails, setCohortDetails] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [membersInfo, setMembersInfo] = useState([]);
  const [error, setError] = useState(null);

  // Load the list of diseases first
  useEffect(() => {
    const loadDiseases = async () => {
      try {
        setLoadingList(true);
        const list = await getPopulationDiseases();
        setDiseasesList(list);
        if (list.length > 0 && !selectedDiseaseCode) {
          onDiseaseSelect(list[0].code);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load disease list.");
      } finally {
        setLoadingList(false);
      }
    };
    loadDiseases();
  }, []);

  // Load details whenever selectedDiseaseCode changes
  useEffect(() => {
    if (!selectedDiseaseCode) return;

    const loadDetails = async () => {
      try {
        setLoadingDetails(true);
        // Call the cohort details endpoint
        const response = await axios.get(`http://localhost:8000/api/population/diseases/${selectedDiseaseCode}`);
        setCohortDetails(response.data);
        
        // Fetch brief details for the first 10 members in this cohort to display in a table
        const first10 = response.data.member_ids?.slice(0, 15) || [];
        const memberInfoPromises = first10.map(async (mid) => {
          try {
            const riskData = await getMemberRisk(mid);
            return {
              id: mid,
              risk_score: riskData.risk_score,
              age: riskData.age,
              gender: riskData.gender,
              trend_score: riskData.trend_score
            };
          } catch {
            return { id: mid, risk_score: 1, age: 'N/A', gender: 'N/A', trend_score: 0 };
          }
        });
        
        const info = await Promise.all(memberInfoPromises);
        setMembersInfo(info);
      } catch (err) {
        console.error(err);
        setError("Failed to load cohort details.");
      } finally {
        setLoadingDetails(false);
      }
    };
    loadDetails();
  }, [selectedDiseaseCode]);

  if (loadingList) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="text-dark-muted font-medium">Fetching disease cohorts...</p>
      </div>
    );
  }

  // Format age distribution data
  const ageData = cohortDetails ? Object.entries(cohortDetails.age_distribution).map(([group, count]) => ({
    group,
    count
  })) : [];

  // Format gender distribution data
  const genderData = cohortDetails ? Object.entries(cohortDetails.gender_distribution).map(([gender, count]) => ({
    name: gender === 'M' ? 'Male' : gender === 'F' ? 'Female' : 'Other',
    value: count,
    key: gender
  })).filter(g => g.value > 0) : [];

  // Format risk distribution data
  const riskData = cohortDetails ? Object.entries(cohortDetails.risk_distribution).map(([tier, count]) => ({
    name: `Tier ${tier}`,
    count,
    tier
  })) : [];

  return (
    <div className="space-y-8">
      {/* Dropdown Selector */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-dark-muted uppercase tracking-wider block">Select Disease Cohort</label>
          <select 
            value={selectedDiseaseCode || ''}
            onChange={(e) => onDiseaseSelect(e.target.value)}
            className="w-full md:w-96 bg-dark-bg border border-dark-border px-4 py-2.5 rounded-xl text-white font-bold focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
          >
            {diseasesList.map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} - {d.description} ({d.count} members)
              </option>
            ))}
          </select>
        </div>
        {cohortDetails && (
          <div className="flex items-center gap-6">
            <div className="text-right">
              <span className="text-xs text-dark-muted font-semibold block uppercase">Cohort Size</span>
              <span className="text-2xl font-extrabold text-white">{cohortDetails.member_count}</span>
            </div>
            <div className="h-10 w-px bg-dark-border"></div>
            <div className="text-right">
              <span className="text-xs text-dark-muted font-semibold block uppercase">Cohort Avg Risk</span>
              <span className="text-2xl font-extrabold flex items-center justify-end gap-1.5" style={{ color: RISK_COLORS[Math.round(cohortDetails.avg_risk_score)] }}>
                <Activity size={18} />
                {cohortDetails.avg_risk_score}
              </span>
            </div>
          </div>
        )}
      </div>

      {loadingDetails || !cohortDetails ? (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
          <p className="text-dark-muted font-medium">Re-computing cohort demographics...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Demographics & Risk Distribution */}
          <div className="space-y-6 lg:col-span-2">
            
            {/* Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Age Distribution */}
              <div className="glass-panel p-6 rounded-2xl min-h-[300px] flex flex-col justify-between">
                <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-4">Age Distribution</h4>
                <div className="flex-1 min-h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ageData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <XAxis dataKey="group" stroke="#4B5563" tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                      <YAxis stroke="#4B5563" tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1F2937', color: '#F3F4F6', fontSize: '11px', borderRadius: '8px' }} />
                      <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gender Distribution */}
              <div className="glass-panel p-6 rounded-2xl min-h-[300px] flex flex-col justify-between">
                <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-4">Gender Distribution</h4>
                <div className="flex-1 min-h-[180px] flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={genderData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        dataKey="value"
                      >
                        {genderData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={GENDER_COLORS[entry.key]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1F2937', color: '#F3F4F6', fontSize: '11px', borderRadius: '8px' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', fill: '#9CA3AF' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Risk Distribution within Cohort */}
            <div className="glass-panel p-6 rounded-2xl min-h-[220px] flex flex-col justify-between">
              <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-4">Cohort Risk Tiers Breakdown</h4>
              <div className="flex-1 min-h-[140px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riskData} layout="vertical" margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                    <XAxis type="number" stroke="#4B5563" tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" stroke="#4B5563" tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1F2937', color: '#F3F4F6', fontSize: '11px', borderRadius: '8px' }} />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {riskData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.tier]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Member Cohort List Table */}
            <div className="glass-panel p-6 rounded-2xl overflow-hidden">
              <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-4">Cohort Membership (First 15 Members)</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-dark-text border-collapse">
                  <thead>
                    <tr className="border-b border-dark-border/60 text-xs font-semibold text-dark-muted uppercase">
                      <th className="py-3 px-4">Member ID</th>
                      <th className="py-3 px-4">Risk score</th>
                      <th className="py-3 px-4">Age</th>
                      <th className="py-3 px-4">Gender</th>
                      <th className="py-3 px-4">Health Trend</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-border/40">
                    {membersInfo.map((m) => (
                      <tr key={m.id} className="hover:bg-dark-border/20 transition duration-100">
                        <td className="py-3 px-4 font-bold text-white">{m.id}</td>
                        <td className="py-3 px-4">
                          <span 
                            className="px-2 py-0.5 rounded text-xs font-bold text-white shadow-sm"
                            style={{ backgroundColor: RISK_COLORS[m.risk_score] }}
                          >
                            Tier {m.risk_score}
                          </span>
                        </td>
                        <td className="py-3 px-4">{m.age}</td>
                        <td className="py-3 px-4">{m.gender === 'M' ? 'Male' : m.gender === 'F' ? 'Female' : 'Other'}</td>
                        <td className="py-3 px-4">
                          <span className={`text-xs font-semibold ${m.trend_score < 0 ? 'text-green-400' : m.trend_score > 0 ? 'text-red-400' : 'text-dark-muted'}`}>
                            {m.trend_score < 0 ? 'Improving' : m.trend_score > 0 ? 'Declining' : 'Stable'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button 
                            onClick={() => {
                              onMemberSelect(m.id);
                              navigate('/risk-prediction');
                            }}
                            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 ml-auto"
                          >
                            360 Profile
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

          {/* Right Column: Comorbidity Co-occurrence */}
          <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between min-h-[500px]">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Layers size={18} className="text-indigo-400" />
                <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider">Cohort Comorbidities</h4>
              </div>
              <p className="text-xs text-dark-muted leading-relaxed mb-6">
                Prevalence and co-occurrence rate of other chronic diagnoses among members with {selectedDiseaseCode}.
              </p>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-5 pr-2">
              {cohortDetails.comorbidities?.length === 0 ? (
                <div className="text-center py-12 text-xs text-dark-muted font-medium">
                  No comorbidity patterns identified above 0.1 threshold.
                </div>
              ) : (
                cohortDetails.comorbidities?.map((c) => (
                  <div key={c.code} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-white hover:text-indigo-400 cursor-pointer" onClick={() => onDiseaseSelect(c.code)}>
                        {c.code} - {c.description}
                      </span>
                      <span className="text-dark-muted">{c.percentage}%</span>
                    </div>
                    {/* Progress bar representing overlap percentage */}
                    <div className="h-2 w-full bg-dark-bg border border-dark-border rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${c.percentage}%` }}
                      ></div>
                    </div>
                    <span className="text-[10px] text-dark-muted block">Co-occurs in {c.count} members</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DiseaseDrillDown;

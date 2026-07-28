import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, Users, Activity, ShieldCheck, BarChart3, FileText,
  UserCircle2, MessageSquare, LogOut, ChevronLeft, ChevronRight,
  Calendar, Bell, Settings, ShieldAlert, Search, Menu, X
} from 'lucide-react';
import ChatBot from './ChatBot';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutGrid },
  { label: 'Appointments', path: '/appointments', icon: Calendar },
  { label: 'Patient 360', path: '/risk-prediction', icon: Activity },
  { label: 'Patient Management', path: '/patient-management', icon: Users },
  { label: 'Clinical Alerts', path: '/alerts', icon: ShieldAlert },
  { label: 'Recommendations', path: '/recommendations', icon: ShieldCheck },
  { label: 'Reports', path: '/reports', icon: FileText },
  { label: 'Doctors', path: '/doctors', icon: Users },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'Profile', path: '/profile', icon: UserCircle2 },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export default function AppShell({ doctorName, onLogout, onMemberSelect }) {
  const location = useLocation();
  const navigate = useNavigate();
  
  const [collapsed, setCollapsed] = useState(false);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const activePage = navItems.find((item) => location.pathname.startsWith(item.path))?.label || 'Dashboard';
  const dropdownRef = useRef(null);

  // Close search dropdown on click outside
  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchChange = async (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length >= 2) {
      try {
        const res = await fetch(`http://127.0.0.1:8000/api/search?q=${encodeURIComponent(val)}`);
        const data = await res.json();
        setSearchResults(data);
        setShowSearchDropdown(true);
      } catch (err) {
        console.error(err);
      }
    } else {
      setSearchResults(null);
      setShowSearchDropdown(false);
    }
  };

  const handleSelectResult = (type, item) => {
    setShowSearchDropdown(false);
    setSearchQuery('');
    setSearchResults(null);
    
    if (type === 'patient') {
      onMemberSelect(item.id.toString());
      navigate('/risk-prediction');
    } else if (type === 'doctor') {
      navigate('/doctors');
    } else if (type === 'admission') {
      onMemberSelect(item.subject_id.toString());
      navigate('/risk-prediction');
    } else if (type === 'appointment') {
      navigate('/appointments');
    }
  };

  // Nav Items component to prevent duplicate code
  const NavLinks = () => (
    <div className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setShowMobileDrawer(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
              }`
            }
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-slate-600 shadow-sm transition group-hover:text-emerald-600">
              <Icon size={18} />
            </span>
            {(!collapsed || showMobileDrawer) && <span>{item.label}</span>}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#f7fcfb,_#eef4f5_55%,_#e8f0f4)] text-slate-700 w-full overflow-x-hidden">
      <div className="flex min-h-screen">
        
        {/* ==========================================================
            DESKTOP SIDEBAR
            ========================================================== */}
        <aside
          className={`hidden lg:flex flex-col border-r border-emerald-100 bg-white/80 backdrop-blur-xl transition-all duration-300 shrink-0 ${
            collapsed ? 'w-20' : 'w-72'
          }`}
        >
          <div className="flex h-20 items-center justify-between border-b border-emerald-100 px-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
                <MessageSquare size={22} />
              </div>
              {!collapsed && (
                <div>
                  <p className="text-sm font-semibold text-slate-800">PRC Clinic</p>
                  <p className="text-xs text-slate-500">Doctor Portal</p>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="rounded-full border border-emerald-100 bg-white/90 p-2 text-slate-500 transition hover:border-emerald-200 hover:text-slate-700"
            >
              {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-4">
            <NavLinks />
          </nav>

          <div className="border-t border-emerald-100 px-4 py-4">
            <div className="flex items-center gap-3 rounded-3xl bg-white/80 px-3 py-3 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <UserCircle2 size={18} />
              </div>
              {!collapsed && (
                <div>
                  <p className="text-sm font-semibold text-slate-800">{doctorName}</p>
                  <p className="text-xs text-slate-500">Physician</p>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ==========================================================
            MOBILE OVERLAY SIDEBAR DRAWER
            ========================================================== */}
        {showMobileDrawer && (
          <div className="fixed inset-0 z-55 flex lg:hidden">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setShowMobileDrawer(false)}
            />
            {/* Slide drawer container */}
            <div className="relative flex w-full max-w-xs flex-col bg-white border-r border-emerald-100 p-4 shadow-xl z-50">
              <div className="flex items-center justify-between border-b pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">PRC Clinic</p>
                    <p className="text-[10px] text-slate-400 font-bold">EMR Systems</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowMobileDrawer(false)}
                  className="p-2 border rounded-xl hover:bg-slate-50"
                >
                  <X size={16} />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto pr-1">
                <NavLinks />
              </nav>
            </div>
          </div>
        )}

        {/* Main Content Pane */}
        <div className="flex flex-1 flex-col overflow-hidden w-full">
          
          {/* V3 Research & Education Disclaimer Banner */}
          <div className="bg-amber-500 text-white text-[9px] sm:text-[10px] font-bold py-1.5 px-4 text-center tracking-wider uppercase shrink-0">
            ⚠️ PatientRiskIQ Research CDSS V3: Intended for Research & Educational Use Only. Not FDA-Approved or Clinically Validated.
          </div>

          {/* ==========================================================
              RESPONSIVE COMPACT HEADER
              ========================================================== */}
          <header className="sticky top-0 z-20 border-b border-emerald-100 bg-white/70 px-4 py-3 backdrop-blur-xl shadow-sm shadow-emerald-100/40 lg:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowMobileDrawer(true)}
                  className="p-2 border rounded-xl bg-white hover:bg-slate-50 lg:hidden shadow-sm shrink-0"
                >
                  <Menu size={18} />
                </button>
                <div>
                  <h1 className="text-xl md:text-2xl font-black text-slate-850 tracking-tight">{activePage}</h1>
                  <p className="text-[10px] text-slate-400 font-bold hidden sm:block">Clinical Operations Control Panel</p>
                </div>
              </div>

              {/* Center/Right alignment */}
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
                {/* Global Search Bar */}
                <div ref={dropdownRef} className="relative w-full sm:w-60">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search size={14} className="text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => setShowSearchDropdown(true)}
                    placeholder="Global EMR Search..."
                    className="w-full bg-slate-50 border border-slate-200 pl-8 pr-4 py-2 rounded-2xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-500 transition duration-150 shadow-sm"
                  />
                  {showSearchDropdown && searchResults && (
                    <div className="absolute right-0 left-0 sm:left-auto sm:w-72 top-full mt-2 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      
                      {searchResults.patients.length > 0 && (
                        <div>
                          <div className="px-3 py-1 text-[9px] font-black uppercase tracking-wider text-slate-400 bg-slate-50/50">Patients</div>
                          {searchResults.patients.map(p => (
                            <div key={p.id} onClick={() => handleSelectResult('patient', p)} className="px-3 py-2 cursor-pointer hover:bg-slate-50 text-xs font-bold text-slate-700">
                              {p.name} (ID: {p.id})
                            </div>
                          ))}
                        </div>
                      )}

                      {searchResults.doctors.length > 0 && (
                        <div>
                          <div className="px-3 py-1 text-[9px] font-black uppercase tracking-wider text-slate-400 bg-slate-50/50">Doctors</div>
                          {searchResults.doctors.map(d => (
                            <div key={d.doctor_id} onClick={() => handleSelectResult('doctor', d)} className="px-3 py-2 cursor-pointer hover:bg-slate-50 text-xs font-bold text-slate-700">
                              {d.name}
                            </div>
                          ))}
                        </div>
                      )}

                      {searchResults.admissions.length > 0 && (
                        <div>
                          <div className="px-3 py-1 text-[9px] font-black uppercase tracking-wider text-slate-400 bg-slate-50/50">Admissions</div>
                          {searchResults.admissions.map(a => (
                            <div key={a.hadm_id} onClick={() => handleSelectResult('admission', a)} className="px-3 py-2 cursor-pointer hover:bg-slate-50 text-xs font-bold text-slate-700">
                              Adm ID: {a.hadm_id}
                            </div>
                          ))}
                        </div>
                      )}

                      {searchResults.patients.length === 0 &&
                       searchResults.doctors.length === 0 &&
                       searchResults.admissions.length === 0 && (
                        <div className="px-3 py-4 text-center text-xs text-slate-400 font-bold">
                          No matching records.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="rounded-2xl border border-emerald-100 bg-white/80 px-3 py-2 text-[11px] font-bold text-slate-600 shadow-sm shrink-0">
                    Dr. <span className="text-slate-800">{doctorName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-1 rounded-2xl border border-rose-100 bg-white/85 px-3 py-2 text-[11px] font-bold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <LogOut size={12} />
                    Logout
                  </button>
                </div>

              </div>
            </div>
          </header>

          {/* Core Content frame */}
          <main className="flex-1 overflow-y-auto px-4 py-4 lg:px-6 w-full max-w-full">
            <Outlet />
          </main>
        </div>
      </div>

      <ChatBot doctorName={doctorName} />
    </div>
  );
}

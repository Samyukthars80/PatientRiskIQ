import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import AppShell from '../components/AppShell';
import DashboardPage from '../components/DashboardPage';
import LoginPage from '../components/LoginPage';
import PopulationOverview from '../components/PopulationOverview';
import DiseaseDrillDown from '../components/DiseaseDrillDown';
import Member360 from '../components/Member360';
import KnowledgeGraphView from '../components/KnowledgeGraphView';
import PreventiveCareAnalytics from '../components/PreventiveCareAnalytics';
import ReportsPage from '../components/ReportsPage';
import ProfilePage from '../components/ProfilePage';
import AppointmentsPage from '../components/AppointmentsPage';
import DoctorsPage from '../components/DoctorsPage';
import AlertsPage from '../components/AlertsPage';
import NotificationsPage from '../components/NotificationsPage';
import SettingsPage from '../components/SettingsPage';
import ErrorBoundary from '../components/ErrorBoundary';
import PatientManagementPage from '../components/PatientManagementPage';

function RequireAuth({ isAuthenticated, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function AppRoutes() {
  const [authenticated, setAuthenticated] = React.useState(false);
  const [doctorName, setDoctorName] = React.useState('Doctor');
  const [selectedMemberId, setSelectedMemberId] = React.useState('');
  const [selectedDiseaseCode, setSelectedDiseaseCode] = React.useState('E119');

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    const userJson = localStorage.getItem('user');
    if (token && userJson) {
      try {
        const user = JSON.parse(userJson);
        setAuthenticated(true);
        setDoctorName(user.name || 'Doctor');
      } catch (e) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, []);

  const handleLogin = (user) => {
    setAuthenticated(true);
    setDoctorName(user.name || 'Doctor');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuthenticated(false);
    setDoctorName('Doctor');
  };

  const handleMemberSelect = (memberId) => {
    setSelectedMemberId(memberId);
  };

  const handleDiseaseSelect = (diseaseCode) => {
    setSelectedDiseaseCode(diseaseCode);
  };

  return (
    <ErrorBoundary>
      <Routes>
        <Route
          path="/login"
          element={authenticated ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} />}
        />
        <Route
          path="/"
          element={authenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />}
        />
        <Route
          element={
            <RequireAuth isAuthenticated={authenticated}>
              <AppShell doctorName={doctorName} onLogout={handleLogout} onMemberSelect={handleMemberSelect} />
            </RequireAuth>
          }
        >
          <Route
            path="dashboard"
            element={<DashboardPage onMemberSelect={handleMemberSelect} onDiseaseSelect={handleDiseaseSelect} />}
          />
          <Route
            path="patients"
            element={
              <Member360
                memberId={selectedMemberId}
                onSearch={setSelectedMemberId}
              />
            }
          />
          <Route
            path="risk-prediction"
            element={
              <Member360
                memberId={selectedMemberId}
                onSearch={setSelectedMemberId}
              />
            }
          />
          <Route path="recommendations" element={<PreventiveCareAnalytics onMemberSelect={handleMemberSelect} />} />
          <Route path="knowledge-graph" element={<KnowledgeGraphView onDiseaseSelect={handleDiseaseSelect} />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="doctors" element={<DoctorsPage />} />
          <Route path="alerts" element={<AlertsPage onMemberSelect={handleMemberSelect} />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="patient-management" element={<PatientManagementPage onMemberSelect={handleMemberSelect} />} />
          <Route
            path="disease-drilldown"
            element={
              <DiseaseDrillDown
                selectedDiseaseCode={selectedDiseaseCode}
                onDiseaseSelect={setSelectedDiseaseCode}
                onMemberSelect={handleMemberSelect}
              />
            }
          />
        </Route>
        <Route
          path="*"
          element={<Navigate to={authenticated ? '/dashboard' : '/login'} replace />}
        />
      </Routes>
    </ErrorBoundary>
  );
}


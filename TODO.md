# PatientRiskIQ Frontend Redesign (UI/UX only)

## Plan (confirmed)
1. Inspect current frontend structure (done): existing UI uses conditional `activeTab` in `App.jsx`.
2. Rebuild frontend from scratch with **React Router** pages matching the requested flow:
   - Splash
   - Doctor Login
   - Dashboard
   - Patients (Search)
   - Patient 360
   - Risk Prediction
   - AI Recommendations
   - Knowledge Graph Explorer
   - Patient Timeline
   - Reports
   - Profile/Settings
3. Implement enterprise design system (Tailwind): tokens, typography (Inter), colors, components.
4. Create reusable components: Card, StatCard, RiskGauge, Timeline, PatientTable, SearchBar, Sidebar, Navbar, RiskBadge, StatusBadge, RecommendationCard, ChartCard, GraphCard, LoadingSkeleton, ErrorBoundary.
5. Implement data fetching hooks/services for existing backend endpoints (no model changes).
6. Ensure responsive + accessible (WCAG-oriented), subtle animations, loading skeletons.
7. Wire routing + protected layout (doctor login -> app).

## Progress
- [x] Checked repo/frontend existing code.
- [ ] Install/verify React Router dependency and update routing.
- [ ] Create new frontend folder structure (pages/components/layouts).
- [ ] Implement design tokens + base theme.
- [ ] Implement routing: Splash -> Login -> App shell -> pages.
- [ ] Implement each requested page UI.
- [ ] Validate end-to-end by running frontend against existing backend.


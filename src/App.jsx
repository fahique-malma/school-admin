import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

import AdminLayout from './layouts/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';

const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminHomepage = lazy(() => import('./pages/AdminHomepage'));
const AdminAbout = lazy(() => import('./pages/AdminAbout'));
const AdminAcademics = lazy(() => import('./pages/AdminAcademics'));
const AdminFaculty = lazy(() => import('./pages/AdminFaculty'));
const AdminGallery = lazy(() => import('./pages/AdminGallery'));
const AdminAdmissionEligibility = lazy(() => import('./pages/AdminAdmissionEligibility'));
const AdminFeeStructure = lazy(() => import('./pages/AdminFeeStructure'));
const AdminFiles = lazy(() => import('./pages/AdminFiles'));
const AdminAlumni = lazy(() => import('./pages/AdminAlumni'));
const AdminNews = lazy(() => import('./pages/AdminNews'));
const AdminEventsNew = lazy(() => import('./pages/AdminEvents'));
const AdminAnnouncementsNew = lazy(() => import('./pages/AdminAnnouncements'));
const AdminCalendar = lazy(() => import('./pages/AdminCalendar'));
const AdminStaff = lazy(() => import('./pages/AdminStaff'));
const AdminAchievements = lazy(() => import('./pages/AdminAchievements'));
const AdminGeneralEnquiries = lazy(() => import('./pages/AdminGeneralEnquiries'));
const AdminAdmissionEnquiries = lazy(() => import('./pages/AdminAdmissionEnquiries'));
const AdminEvents = lazy(() => import('./pages/AdminEvents'));
const AdminAnnouncements = lazy(() => import('./pages/AdminAnnouncements'));
const AdminAdmissions = lazy(() => import('./pages/AdminAdmissions'));
const AdminContact = lazy(() => import('./pages/AdminContact'));
const AdminSettings = lazy(() => import('./pages/AdminSettings'));

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-8 h-8 rounded-full border-2 border-[#234E78] border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="pages" element={<AdminHomepage />} />
              <Route path="about" element={<AdminAbout />} />
              <Route path="academics" element={<AdminAcademics />} />
              <Route path="faculty" element={<AdminFaculty />} />
              <Route path="gallery" element={<AdminGallery />} />
              <Route path="staff" element={<AdminStaff />} />
              <Route path="admission-eligibility" element={<AdminAdmissionEligibility />} />
              <Route path="fee-structure" element={<AdminFeeStructure />} />
              <Route path="files" element={<AdminFiles />} />
              <Route path="alumni" element={<AdminAlumni />} />
              <Route path="news-events/news" element={<AdminNews />} />
              <Route path="news-events/events" element={<AdminEventsNew />} />
              <Route path="news-events/announcements" element={<AdminAnnouncementsNew />} />
              <Route path="news-events/calendar" element={<AdminCalendar />} />
              <Route path="general-enquiries" element={<AdminGeneralEnquiries />} />
              <Route path="admission-enquiries" element={<AdminAdmissionEnquiries />} />
              <Route path="achievements/academic" element={<AdminAchievements category="academic" />} />
              <Route path="achievements/cultural" element={<AdminAchievements category="cultural" />} />
              <Route path="achievements/sports" element={<AdminAchievements category="sports" />} />
              <Route path="events" element={<AdminEvents />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
              <Route path="admissions" element={<AdminAdmissions />} />
              <Route path="contact" element={<AdminContact />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Route>
          <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}

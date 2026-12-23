import React from 'react';
import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { Header } from './components/Layout/Header';
import { Footer } from './components/Layout/Footer';
import { ProtectedRoute } from './components/Layout/ProtectedRoute';
import { SuperAdminRoute } from './components/Layout/SuperAdminRoute';
import { AccountLayout } from './components/Account/AccountLayout';
import { ColdStartBanner } from './components/ColdStartBanner';
import { CookieConsentBanner } from './components/CookieConsentBanner';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { PublicUploadPage } from './pages/PublicUploadPage';
import { SuccessPage } from './pages/SuccessPage';
import { EventGalleryPage } from './pages/EventGalleryPage';
import { PresentationPage } from './pages/PresentationPage';
import { ProfilePage } from './pages/ProfilePage';
import { QRCodeCustomizerPage } from './pages/QRCodeCustomizerPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PublicInvitationPage } from './pages/PublicInvitationPage';
import { QRScannerPage } from './pages/QRScannerPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DJConsolePage } from './pages/DJConsolePage';
import { StaffAccessPage } from './pages/StaffAccessPage';
import { TableCardPage } from './pages/TableCardPage';
import { CookiePolicyPage } from './pages/CookiePolicyPage';
import { PlansPage } from './pages/PlansPage';
import { BillingPage } from './pages/BillingPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CompanyTeamPage } from './pages/CompanyTeamPage';
import { AdminAuditPage } from './pages/AdminAuditPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SatisfactionSurveyPage } from './pages/SatisfactionSurveyPage';
import { OrganizationMetricsPage } from './pages/OrganizationMetricsPage';
import { MailingCampaignsPage } from './pages/MailingCampaignsPage';
import { MarketingUnsubscribePage } from './pages/MarketingUnsubscribePage';
import { SatisfactionSurveyPreviewPage } from './pages/SatisfactionSurveyPreviewPage';

// Standard App Layout with Header and Footer
const MainLayout: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-canvas text-slate-900">
      <ColdStartBanner />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <>
    <Routes>
      {/* Routes wrapped in MainLayout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/esqueci-a-senha" element={<ForgotPasswordPage />} />
        <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        <Route path="/politica-de-cookies" element={<CookiePolicyPage />} />
        <Route path="/planos" element={<PlansPage />} />

        {/* Protected Dashboard Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/criar-evento"
          element={
            <ProtectedRoute>
              <CreateEventPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/novo-evento"
          element={
            <ProtectedRoute>
              <CreateEventPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/events/create"
          element={
            <ProtectedRoute>
              <CreateEventPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta"
          element={
            <ProtectedRoute>
              <AccountLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ProfilePage />} />
          <Route path="assinatura" element={<BillingPage />} />
        </Route>
        {/* Former addresses, still in e-mails and bookmarks */}
        <Route path="/profile" element={<Navigate to="/conta" replace />} />
        <Route path="/dashboard/cobrancas" element={<Navigate to="/conta/assinatura" replace />} />
        <Route
          path="/notificacoes"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/equipe"
          element={
            <ProtectedRoute>
              <CompanyTeamPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/planos/:planSlug/pagamento"
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/metricas"
          element={
            <ProtectedRoute>
              <OrganizationMetricsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/mala-direta"
          element={
            <ProtectedRoute>
              <MailingCampaignsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/event/:eventId/pesquisa-preview"
          element={
            <ProtectedRoute>
              <SatisfactionSurveyPreviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/event/:id"
          element={
            <ProtectedRoute>
              <EventDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/event/:id/:tab"
          element={
            <ProtectedRoute>
              <EventDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/evento/:id"
          element={
            <ProtectedRoute>
              <EventDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/evento/:id/:tab"
          element={
            <ProtectedRoute>
              <EventDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/event/:id/qrcode"
          element={
            <ProtectedRoute>
              <QRCodeCustomizerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/evento/:id/qrcode"
          element={
            <ProtectedRoute>
              <QRCodeCustomizerPage />
            </ProtectedRoute>
          }
        />

        {/* Super admin console */}
        <Route path="/admin" element={<Navigate to="/admin/auditoria" replace />} />
        <Route
          path="/admin/auditoria"
          element={
            <SuperAdminRoute>
              <AdminAuditPage />
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/usuarios"
          element={
            <SuperAdminRoute>
              <AdminUsersPage />
            </SuperAdminRoute>
          }
        />

        {/* 404 Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Public Guest Mobile Routes & Presentation Mode (Standalone layout) */}
      <Route path="/evento/:uuid" element={<PublicUploadPage />} />
      <Route path="/evento/:uuid/sucesso" element={<SuccessPage />} />
      <Route path="/evento/:uuid/galeria" element={<EventGalleryPage />} />
      <Route path="/evento/:uuid/apresentacao" element={<PresentationPage />} />
      <Route path="/evento/:uuid/telao" element={<PresentationPage />} />
      <Route path="/e/:uuid" element={<PublicUploadPage />} />
      <Route path="/e/:uuid/sucesso" element={<SuccessPage />} />
      <Route path="/e/:uuid/galeria" element={<EventGalleryPage />} />
      <Route path="/e/:uuid/apresentacao" element={<PresentationPage />} />
      <Route path="/e/:uuid/telao" element={<PresentationPage />} />

      {/* Invitation & QR Scanner standalone routes */}
      <Route path="/convite/:token" element={<PublicInvitationPage />} />
      <Route path="/avaliar/:token" element={<SatisfactionSurveyPage />} />
      <Route path="/descadastrar" element={<MarketingUnsubscribePage />} />
      <Route path="/placa/:token" element={<TableCardPage />} />
      {/* DJ / reader exclusive link: opens a session restricted to that console */}
      <Route path="/acesso/:token" element={<StaffAccessPage />} />
      {/* The scanner calls an authenticated API: send logged-out staff to login and back */}
      <Route
        path="/leitor/:eventId"
        element={
          <ProtectedRoute allowStaff="reader">
            <QRScannerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/portaria/:eventId"
        element={
          <ProtectedRoute allowStaff="reader">
            <QRScannerPage />
          </ProtectedRoute>
        }
      />
      {/* DJ Console: standalone page for the DJ to control the playlist */}
      <Route
        path="/dj/:uuid"
        element={
          <ProtectedRoute allowStaff="dj">
            <DJConsolePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dj/:uuid/playlist"
        element={
          <ProtectedRoute allowStaff="dj">
            <DJConsolePage />
          </ProtectedRoute>
        }
      />
    </Routes>
    <CookieConsentBanner />
    </>
  );
};

export default App;

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ClientProvider } from "@/contexts/ClientContext";
import { AppSidebar } from "@/components/AppSidebar";
import { StatusBar } from "@/components/StatusBar";
import { DeploymentConfigError } from "@/components/DeploymentConfigError";
import LoginPage from "@/pages/LoginPage";
import ChamberOverviewPage from "@/pages/ChamberOverviewPage";
import IngestionPage from "@/pages/IngestionPage";
import MSGVaultPage from "@/pages/MSGVaultPage";
import AnalysisPage from "@/pages/AnalysisPage";
import RobustnessPage from "@/pages/RobustnessPage";
import TimelinePage from "@/pages/TimelinePage";
import LawyerDashboardPage from "@/pages/LawyerDashboardPage";
import ExportPage from "@/pages/ExportPage";
import AuditLogPage from "@/pages/AuditLogPage";
import ShadowGraphPage from "@/pages/ShadowGraphPage";
import CaseFolderDetailPage from "@/pages/CaseFolderDetailPage";
import InsightDashboardPage from "@/pages/InsightDashboardPage";
import AboutPage from "@/pages/AboutPage";
import NotFound from "@/pages/NotFound";
import { supabaseConfigError } from "@/integrations/supabase/client";

const queryClient = new QueryClient();

function AuthenticatedLayout() {
  return (
    <ClientProvider>
      <div className="flex h-screen w-full overflow-hidden">
        <AppSidebar />
        <div className="flex flex-1 flex-col min-w-0">
          <StatusBar />
          <main className="flex-1 overflow-auto">
            <Routes>
              <Route path="/" element={<Navigate to="/chamber" replace />} />
              <Route path="/chamber" element={<ChamberOverviewPage />} />
              <Route path="/ingestion" element={<IngestionPage />} />
              <Route path="/msg-vault" element={<MSGVaultPage />} />
              <Route path="/analysis" element={<AnalysisPage />} />
              <Route path="/robustness" element={<RobustnessPage />} />
              <Route path="/timeline" element={<TimelinePage />} />
              <Route path="/dashboard" element={<LawyerDashboardPage />} />
              <Route path="/export" element={<ExportPage />} />
              <Route path="/audit" element={<AuditLogPage />} />
              <Route path="/shadow-graph" element={<ShadowGraphPage />} />
              <Route path="/insights" element={<InsightDashboardPage />} />
              <Route path="/case-folder" element={<CaseFolderDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </div>
    </ClientProvider>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="font-mono text-xs text-muted-foreground">INITIALIZING PRATYAKSHA-NET...</p>
        </div>
      </div>
    );
  }

  return user ? <AuthenticatedLayout /> : <LoginPage />;
}

const App = () => {
  if (supabaseConfigError) {
    return <DeploymentConfigError />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;

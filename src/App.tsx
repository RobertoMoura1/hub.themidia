import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/main-layout";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Skeleton } from "@/components/ui/skeleton";
import ProtectedRoute from "./components/ProtectedRoute";
import { useClientSettings } from "@/hooks/use-client-settings";
import { useUserRoles } from "@/hooks/use-user-roles";

// Critical pages - load immediately
import Login from "./pages/Login";

// Lazy load all other pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Inbox = lazy(() => import("./pages/Inbox"));
const AcompanhamentoVendas = lazy(() => import("./pages/AcompanhamentoVendas"));
const TheMidiaMarketing = lazy(() => import("./pages/TheMidiaMarketing"));
const QrConnectionTest = lazy(() => import("./pages/QrConnectionTest"));
const NotFound = lazy(() => import("./pages/NotFound"));
const GuiaDetalhe = lazy(() => import("./pages/GuiaDetalhe"));

const queryClient = new QueryClient();

// Loading component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="space-y-4 w-full max-w-2xl p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  </div>
);

const InboxGate = () => {
  const { isAdmin, isClient, loading: rolesLoading } = useUserRoles();
  const { settings, loading: settingsLoading } = useClientSettings();

  if (rolesLoading || (isClient && settingsLoading)) {
    return <PageLoader />;
  }

  const canAccess = isAdmin || (isClient && settings.inbox_ativo !== false);
  if (!canAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Inbox />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={<ProtectedRoute><MainLayout><Dashboard /></MainLayout></ProtectedRoute>} />
              <Route path="/inbox" element={<ProtectedRoute><MainLayout><InboxGate /></MainLayout></ProtectedRoute>} />
              <Route path="/acompanhamento-vendas" element={<ProtectedRoute><MainLayout><AcompanhamentoVendas /></MainLayout></ProtectedRoute>} />
              <Route path="/the-midia-marketing" element={<ProtectedRoute><MainLayout><TheMidiaMarketing /></MainLayout></ProtectedRoute>} />
              <Route path="/qr-test" element={<ProtectedRoute><MainLayout><QrConnectionTest /></MainLayout></ProtectedRoute>} />
              <Route path="/guia/:id" element={<ProtectedRoute><MainLayout><GuiaDetalhe /></MainLayout></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;

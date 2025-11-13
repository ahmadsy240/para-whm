import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Admin from "./pages/Admin";
import Delivery from "./pages/Delivery";
import Pharmacy from "./pages/Pharmacy";
import Representatives from "./pages/Representatives";
import Warehouses from "./pages/Warehouses";
import GPSTracking from "./pages/GPSTracking";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <ToastContainer position="top-right" autoClose={3000} />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<Layout><ProtectedRoute allowedRoles={['admin']}><Home /></ProtectedRoute></Layout>} />
            <Route path="/admin" element={<Layout><ProtectedRoute allowedRoles={['admin']}><Admin /></ProtectedRoute></Layout>} />
            <Route path="/delivery" element={<Layout><ProtectedRoute allowedRoles={['admin', 'delivery', 'warehouse_manager']}><Delivery /></ProtectedRoute></Layout>} />
            <Route path="/pharmacy" element={<Layout><ProtectedRoute allowedRoles={['admin', 'pharmacy', 'representative']}><Pharmacy /></ProtectedRoute></Layout>} />
            <Route path="/representatives" element={<Layout><ProtectedRoute allowedRoles={['admin', 'representative', 'supervisor']}><Representatives /></ProtectedRoute></Layout>} />
            <Route path="/warehouses" element={<Layout><ProtectedRoute allowedRoles={['admin', 'warehouse_manager', 'supervisor']}><Warehouses /></ProtectedRoute></Layout>} />
            <Route path="/gps-tracking" element={<Layout><ProtectedRoute allowedRoles={['admin', 'supervisor']}><GPSTracking /></ProtectedRoute></Layout>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

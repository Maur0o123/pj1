import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import { CartProvider } from "./context/CartContext";
import { Toaster } from "react-hot-toast";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import SidebarContadora from "./components/SidebarContadora";

import Home from "./pages/Home";
import Planes from "./pages/Planes";
import Blog from "./pages/Blog";
import Entrenadores from "./pages/Entrenadores";
import ProductoDetalle from "./pages/ProductoDetalle";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import MiPlan from "./pages/MiPlan";
import Carrito from "./pages/Carrito";
import PagoResultado from "./pages/PagoResultado";
import ComprarPlan from "./pages/ComprarPlan";
import HistorialPedidos from "./pages/HistorialPedidos";
import MiHorario from "./pages/MiHorario";


import NewPost from "./pages/NewPost";
import GestionUsuarios from "./pages/GestionUsuarios";
import GestionPlanes from "./pages/GestionPlanes";
import NuevaNoticia from "./pages/NuevaNoticia";
import GestionNotificaciones from "./pages/GestionNotificaciones";
import ControlAcceso from "./pages/ControlAcceso";
import GestionHorarios from "./pages/GestionHorarios";
import EstadisticasAsistencia from "./pages/EstadisticasAsistencia";


import DashboardContadora from "./pages/DashboardContadora";
import GestionGastos from "./pages/GestionGastos";
import ReportesFinancieros from "./pages/ReportesFinancieros";
import ReportesPlanes from "./pages/ReportesPlanes";
import InventarioContable from "./pages/InventarioContable";
import ReportesAvanzados from "./pages/ReportesAvanzados";

function AppRoutes() {
  const { authToken, logout, userRole } = useAuth();
  const isAccountant = userRole === 'contadora';
  
  const canAccessFinance = authToken && (userRole === "admin" || userRole === "contadora");

  return (
    <Router>
      <Toaster position="top-center" reverseOrder={false} toastOptions={{ className: '', style: { background: '#333', color: '#fff' } }} />
      <div className={`min-h-screen bg-neutral-950 text-white flex ${isAccountant ? 'flex-row' : 'flex-col'}`}>
        
        {isAccountant ? (
          <SidebarContadora />
        ) : (
          <div className="w-full fixed top-0 z-50">
            <Navbar token={authToken} onLogout={logout} role={userRole} />
          </div>
        )}
        
        <main className={`flex-grow ${isAccountant ? "ml-64 w-full" : "pt-16 w-full"}`}>
          <Routes>
            <Route path="/" element={isAccountant ? <Navigate to="/dashboard-contadora" replace /> : <Blog token={authToken} />} />
            <Route path="/planes" element={isAccountant ? <Navigate to="/" replace /> : <Planes />} />
            <Route path="/tienda" element={isAccountant ? <Navigate to="/" replace /> : <Home />} />
            <Route path="/entrenadores" element={isAccountant ? <Navigate to="/" replace /> : <Entrenadores />} />
            <Route path="/producto/:productoId" element={isAccountant ? <Navigate to="/" replace /> : <ProductoDetalle token={authToken} />} />

            <Route path="/login" element={authToken ? <Navigate to={isAccountant ? "/dashboard-contadora" : "/profile"} replace /> : <Login />} />
            <Route path="/register" element={authToken ? <Navigate to="/profile" replace /> : <Register />} />
            <Route path="/profile" element={!isAccountant && authToken ? <Profile token={authToken} /> : <Navigate to="/login" replace />} />
            
            <Route path="/mi-plan" element={!isAccountant && authToken ? <MiPlan /> : <Navigate to="/login" replace />} />
            <Route path="/carrito" element={!isAccountant && authToken ? <Carrito /> : <Navigate to="/login" replace />} />
            <Route path="/resultado" element={!isAccountant ? <PagoResultado /> : <Navigate to="/login" replace />} />
            <Route path="/mi-horario" element={!isAccountant && authToken ? <MiHorario /> : <Navigate to="/login" replace />} />
            <Route path="/comprar-plan/:planId" element={!isAccountant && authToken ? <ComprarPlan /> : <Navigate to="/login" replace />} />
            <Route path="/historial" element={!isAccountant && authToken ? <HistorialPedidos /> : <Navigate to="/login" replace />} />

            <Route path="/dashboard-contadora" element={canAccessFinance ? <DashboardContadora /> : <Navigate to="/" replace />} />
            <Route path="/gestion-gastos" element={canAccessFinance ? <GestionGastos /> : <Navigate to="/" replace />} />
            
            <Route path="/contadora-pagos" element={canAccessFinance ? <ReportesFinancieros /> : <Navigate to="/" replace />} />
            <Route path="/contadora-planes" element={canAccessFinance ? <ReportesPlanes /> : <Navigate to="/" replace />} />
            <Route path="/inventario-valorado" element={canAccessFinance ? <InventarioContable /> : <Navigate to="/" replace />} />
            <Route path="/reportes-avanzados" element={canAccessFinance ? <ReportesAvanzados /> : <Navigate to="/" replace />} />
            
            <Route path="/control-acceso" element={canAccessFinance ? <ControlAcceso /> : <Navigate to="/" replace />} />

            <Route path="/publicar-producto" element={authToken && userRole === "admin" ? <NewPost /> : <Navigate to="/" replace />} />
            <Route path="/gestion-usuarios" element={authToken && userRole === "admin" ? <GestionUsuarios /> : <Navigate to="/" replace />} />
            <Route path="/gestion-planes" element={authToken && userRole === "admin" ? <GestionPlanes /> : <Navigate to="/" replace />} />
            <Route path="/publicar-noticia" element={authToken && userRole === "admin" ? <NuevaNoticia /> : <Navigate to="/" replace />} />
            <Route path="/gestion-notificaciones" element={authToken && userRole === "admin" ? <GestionNotificaciones /> : <Navigate to="/" replace />} />
            <Route path="/gestion-horarios" element={authToken && userRole === "admin" ? <GestionHorarios /> : <Navigate to="/" replace />} />
            <Route path="/estadisticas-asistencia" element={authToken && userRole === "admin" ? <EstadisticasAsistencia /> : <Navigate to="/" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {!isAccountant && <Footer />}
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppRoutes />
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
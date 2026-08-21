import React, { useState, useEffect, useRef, useCallback } from "react"; 
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext"; 
import API_URL from "../api"; 

const BellIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
);
const UserIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const AdminIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const getNotificationIcon = (tipo) => {
    switch (tipo) {
        case 'alerta': return <span className="text-red-500 text-xl">⚠️</span>;
        case 'exito': return <span className="text-green-500 text-xl">✅</span>;
        default: return <span className="text-blue-500 text-xl">ℹ️</span>;
    }
};

const formatDateTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString("es-CL", {
        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
};

const getImageUrl = (path) => {
    if (!path) return null;
    const BACKEND_BASE_URL = "http://localhost:8000";
    return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const NavLink = ({ to, children }) => {
    const location = useLocation();
    const isActive = location.pathname === to;
    
    return (
        <Link 
            to={to} 
            className={`font-medium transition px-3 py-1 rounded-lg ${
                isActive 
                ? "text-white bg-white/10 shadow-sm" 
                : "text-neutral-400 hover:text-white hover:bg-neutral-800"
            }`}
        >
            {children}
        </Link>
    );
};

function Navbar({ token, onLogout, role }) {
  const { itemCount } = useCart();
  const [notificaciones, setNotificaciones] = useState([]);
  const [userData, setUserData] = useState(null);
  const [isProUser, setIsProUser] = useState(false); 

  const [showNotif, setShowNotif] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showAdminMenu, setShowAdminMenu] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);
  const adminMenuRef = useRef(null);
  
  const isAdmin = role === "admin";
  const isAccountant = role === "contadora";

  const fetchUserProfile = useCallback(async () => {
    if (!token) return;
    try {
        const res = await fetch(`${API_URL}/profile/`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
            const data = await res.json();
            setUserData(data);
        }
    } catch (err) { console.error("Error cargando perfil nav", err); }
  }, [token]);

  const fetchNotificaciones = useCallback(async () => {
      if (!token) return;
      try {
          const res = await fetch(`${API_URL}/notificaciones/`, {
              headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) {
              const data = await res.json();
              if (Array.isArray(data)) setNotificaciones(data);
          }
      } catch (err) { console.error(err); }
  }, [token]);

  const checkUserPlan = useCallback(async () => {
      if (!token || isAccountant || isAdmin) return;
      try {
          const res = await fetch(`${API_URL}/mi-plan/`, {
              headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) {
              const data = await res.json();
              if (data && data.activa && data.plan.nombre === "Plan Pro") {
                  setIsProUser(true);
              } else {
                  setIsProUser(false);
              }
          }
      } catch (err) { console.error(err); }
  }, [token, isAccountant, isAdmin]);

  useEffect(() => {
      if (token) {
        fetchUserProfile();
        if (!isAccountant) { 
            fetchNotificaciones();
            checkUserPlan();
            const interval = setInterval(fetchNotificaciones, 10000);
            return () => clearInterval(interval);
        }
      }
  }, [token, fetchNotificaciones, checkUserPlan, isAccountant, fetchUserProfile]); 

  const unreadCount = notificaciones.filter(n => !n.leida).length;

  const handleToggleNotif = async () => {
      if (!showNotif && unreadCount > 0) {
          try {
              await fetch(`${API_URL}/notificaciones/marcar_todas_leidas/`, {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${token}` }
              });
              fetchNotificaciones();
          } catch (err) { console.error(err); }
      }
      setShowNotif(!showNotif);
      setShowUserMenu(false); 
      setShowAdminMenu(false);
  };

  useEffect(() => {
      const handleClickOutside = (event) => {
          if (notifRef.current && !notifRef.current.contains(event.target)) setShowNotif(false);
          if (userMenuRef.current && !userMenuRef.current.contains(event.target)) setShowUserMenu(false);
          if (adminMenuRef.current && !adminMenuRef.current.contains(event.target)) setShowAdminMenu(false);
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getRoleLabel = () => {
      if (isAdmin) return <span className="bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">Admin</span>;
      if (isAccountant) return <span className="bg-green-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">Contadora</span>;
      if (isProUser) return <span className="bg-yellow-500 text-black text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">PRO</span>;
      return <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">Cliente</span>;
  };

  return (
    <nav className="w-full bg-neutral-900 border-b border-neutral-800 px-4 sm:px-6 py-3 flex items-center justify-between shadow-lg sticky top-0 z-50 h-20">
      
      <div className="flex-shrink-0">
        <Link 
            to={isAccountant ? "/dashboard-contadora" : "/"} 
            className="flex items-center gap-2.5 text-xl font-bold text-white transition-colors duration-300 hover:text-blue-400"
        >
            <img 
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAUpaBJJn1gW5S8zzJyz7pfGu_AMN_78NnYA&s" 
              alt="Logo CoupFitness"
              className="w-10 h-10 rounded-full object-cover shadow-md border border-neutral-700"
            />
            <span className="hidden sm:inline tracking-tight">CoupFitness</span>
        </Link>
      </div>

      <div className="hidden md:flex items-center gap-2 bg-neutral-950/50 p-1.5 rounded-xl border border-neutral-800">
        {isAccountant ? (
            <NavLink to="/dashboard-contadora">Panel Financiero</NavLink>
        ) : (
            <>
                <NavLink to="/">Nosotros</NavLink>
                <NavLink to="/tienda">Tienda</NavLink>
                <NavLink to="/entrenadores">Entrenadores</NavLink>
                <NavLink to="/planes">Planes</NavLink>
            </>
        )}
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        
        {!isAccountant && (
            <div className="md:hidden flex gap-3 text-sm">
                <Link to="/tienda" className="text-neutral-300">Tienda</Link>
            </div>
        )}

        {token ? (
          <>
            {isAdmin && (
                <div className="relative" ref={adminMenuRef}>
                    <button 
                        onClick={() => { setShowAdminMenu(!showAdminMenu); setShowUserMenu(false); setShowNotif(false); }}
                        className={`p-2 rounded-full transition-all ${showAdminMenu ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40' : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'}`}
                        title="Menú Administración"
                    >
                        <AdminIcon />
                    </button>
                    {showAdminMenu && (
                        <div className="absolute right-0 mt-3 w-56 bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl overflow-hidden z-50 py-1">
                            <div className="px-4 py-2 text-xs font-bold text-purple-500 uppercase tracking-wider border-b border-neutral-800 bg-neutral-950">Administración</div>
                            <div className="max-h-[70vh] overflow-y-auto">
                                <Link to="/gestion-usuarios" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">👥 Usuarios</Link>
                                <Link to="/gestion-horarios" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">📅 Horarios</Link>  
                                <Link to="/estadisticas-asistencia" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">📊 Asistencia</Link>
                                <Link to="/publicar-producto" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">🛍️ Productos</Link>
                                <Link to="/gestion-planes" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">💳 Planes</Link>
                                <Link to="/entrenadores" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">💪 Entrenadores</Link>
                                <Link to="/publicar-noticia" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">📰 Noticias</Link>
                                <Link to="/gestion-notificaciones" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800 border-b border-neutral-800/50">🔔 Notificaciones</Link>
                                <Link to="/dashboard-contadora" onClick={() => setShowAdminMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800">💰 Finanzas</Link>
                            </div>
                        </div> 
                    )}
                </div>
            )}

            {!isAccountant && (
                <div className="relative" ref={notifRef}>
                    <button 
                        onClick={handleToggleNotif}
                        className={`p-2 rounded-full transition-all relative ${showNotif ? 'bg-neutral-800 text-white' : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'}`}
                    >
                        <BellIcon />
                        {unreadCount > 0 && (
                            <span className="absolute top-1 right-1 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                            </span>
                        )}
                    </button>

                    {showNotif && (
                        <div className="absolute right-0 mt-3 w-80 bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl overflow-hidden z-50 origin-top-right">
                             <div className="px-4 py-3 border-b border-neutral-800 bg-neutral-950 flex justify-between items-center">
                                <h3 className="text-sm font-semibold text-white">Notificaciones</h3>
                                <span className="text-xs text-neutral-500">{unreadCount} nuevas</span>
                            </div>
                            <div className="max-h-80 overflow-y-auto">
                                {notificaciones.length === 0 ? (
                                    <div className="p-8 text-center text-neutral-500 text-sm flex flex-col items-center">
                                        <span className="text-2xl mb-2">🔕</span>
                                        No hay notificaciones.
                                    </div>
                                ) : (
                                    notificaciones.map((notif) => (
                                        <div key={notif.id} className={`p-4 border-b border-neutral-800 flex gap-3 items-start hover:bg-neutral-800/50 transition ${notif.leida ? 'bg-neutral-900 opacity-60' : 'bg-neutral-800/30'}`}>
                                            <div className="mt-1 flex-shrink-0">{getNotificationIcon(notif.tipo)}</div>
                                            <div>
                                                <div className="flex justify-between items-start gap-2">
                                                    <p className={`text-sm ${notif.leida ? 'font-medium text-neutral-300' : 'font-bold text-white'}`}>{notif.titulo}</p>
                                                    {!notif.leida && <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>}
                                                </div>
                                                <p className="text-xs text-neutral-400 mt-1 leading-relaxed">{notif.mensaje}</p>
                                                <p className="text-[10px] text-neutral-600 mt-2 text-right">{formatDateTime(notif.creado_en)}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {!isAccountant && (
                <Link to="/carrito" className="relative text-neutral-300 p-2 rounded-full transition-all hover:bg-neutral-800 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white shadow-lg shadow-blue-900/50">
                    {itemCount}
                    </span>
                )}
                </Link>
            )}

            <div className="relative" ref={userMenuRef}>
                <button 
                    onClick={() => { setShowUserMenu(!showUserMenu); setShowAdminMenu(false); setShowNotif(false); }}
                    className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border transition-all ${
                        showUserMenu 
                        ? 'bg-neutral-800 border-neutral-600 text-white' 
                        : 'border-transparent hover:bg-neutral-800 hover:border-neutral-700 text-neutral-300'
                    }`}
                >
                    <div className="w-8 h-8 rounded-full bg-neutral-700 overflow-hidden flex items-center justify-center border border-neutral-600">
                        {userData && userData.avatar ? (
                            <img src={getImageUrl(userData.avatar)} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                            <UserIcon />
                        )}
                    </div>
                    
                    <div className="hidden sm:flex flex-col items-start">
                        <span className="text-xs font-bold text-white leading-none mb-0.5">
                            {userData ? userData.nombre : "Usuario"}
                        </span>
                        {getRoleLabel()}
                    </div>
                    
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 text-neutral-500 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </button>

                {showUserMenu && (
                    <div className="absolute right-0 mt-3 w-56 bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl overflow-hidden z-50 py-1">
                        <div className="px-4 py-3 border-b border-neutral-800 bg-neutral-950">
                            <p className="text-sm font-bold text-white truncate">{userData ? `${userData.nombre} ${userData.apellidos}` : "Mi Cuenta"}</p>
                            <p className="text-xs text-neutral-500 truncate">{userData ? userData.email : ""}</p>
                        </div>
                        
                        {!isAccountant && (
                            <>
                                {isProUser && (
                                    <Link to="/mi-horario" onClick={() => setShowUserMenu(false)} className="block px-4 py-2.5 text-sm text-yellow-500 font-bold hover:bg-neutral-800 border-l-4 border-transparent hover:border-yellow-500 transition-all">
                                            ★ Mi Horario Pro
                                    </Link>
                                )}
                                
                                <Link to="/mi-plan" onClick={() => setShowUserMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800">Mi Plan</Link>
                                <Link to="/historial" onClick={() => setShowUserMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800">Mis Pedidos</Link>
                            </>
                        )}
                        
                        <Link to="/profile" onClick={() => setShowUserMenu(false)} className="block px-4 py-2.5 text-sm text-white hover:bg-neutral-800">Editar Perfil</Link>
                        
                        <div className="border-t border-neutral-800 mt-1 pt-1">
                            <button 
                                onClick={onLogout}
                                className="block w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-neutral-800 hover:text-red-300 font-medium flex items-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                                Cerrar sesión
                            </button>
                        </div>
                    </div>
                )}
            </div>

          </>
        ) : (
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-neutral-300 font-medium px-4 py-2 rounded-full transition-all hover:bg-neutral-800 hover:text-white border border-transparent hover:border-neutral-700">Iniciar Sesión</Link>
            <Link to="/register" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-bold transition shadow-lg shadow-blue-900/30">Regístrate</Link>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
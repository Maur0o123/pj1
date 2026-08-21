import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import API_URL from "../api"; 
import { useAuth } from "../AuthContext"; 
import toast from 'react-hot-toast';

const formatFecha = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  return date.toLocaleDateString("es-CL", { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit' 
  });
};

const formatCLP = (value) => {
  const cleanValue = (value || "0").toString().replace(/\D/g, "");
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

function MiPlan() {
  const [miPlan, setMiPlan] = useState(null); 
  const [historial, setHistorial] = useState([]); 
  const [loading, setLoading] = useState(true);
  const { authToken } = useAuth(); 

  const [, setTick] = useState(0);

  const fetchMiPlan = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/mi-plan/`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (response.ok) {
          const data = await response.json();
          setMiPlan(data); 
      }
    } catch (error) { console.error("Error fetching active plan:", error); }
  }, [authToken]);

  const fetchHistorial = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/historial-planes/`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (response.ok) {
          const data = await response.json();
          setHistorial(data); 
      }
    } catch (error) { console.error("Error fetching historial:", error); }
  }, [authToken]);

  const handleDescargarBoleta = async (suscripcionId) => {
    const loadingToast = toast.loading('Generando comprobante...');
    try {
      const response = await fetch(`${API_URL}/suscripcion/${suscripcionId}/boleta/`, { headers: { 'Authorization': `Bearer ${authToken}` } });
      if (!response.ok) throw new Error('No se pudo descargar');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `comprobante-plan-${suscripcionId}.pdf`; 
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.dismiss(loadingToast);
      toast.success('Descarga lista');
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Error al generar PDF");
    }
  };

  useEffect(() => {
    if (authToken) {
        setLoading(true);
        Promise.all([fetchMiPlan(), fetchHistorial()]).finally(() => setLoading(false));
    } else {
        setLoading(false);
    }
  }, [authToken, fetchMiPlan, fetchHistorial]); 

  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(timer);
  }, []);

  const calcularEstado = (plan) => {
      if (!plan || !plan.fecha_vencimiento) return { texto: "", haVencido: false };
      
      const ahora = new Date();
      const vencimiento = new Date(plan.fecha_vencimiento);
      const diffMs = vencimiento - ahora;
      const haVencido = diffMs <= 0;

      let texto = "";
      if (haVencido) {
          texto = "Vencido";
      } else {
          const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
          const diffSeconds = Math.floor((diffMs % (1000 * 60)) / 1000);

          if (diffDays > 0) texto = `${diffDays} día(s)`;
          else if (diffHours > 0) texto = `${diffHours} hora(s)`;
          else if (diffMinutes > 0) texto = `${diffMinutes} minuto(s)`;
          else texto = `${diffSeconds} segundos`;
      }
      return { texto, haVencido };
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white text-xl">Cargando información...</div>;
  }

  const { texto: tiempoRestante, haVencido } = miPlan && miPlan.plan ? calcularEstado(miPlan) : { texto: "", haVencido: false };
  const estaPorVencer = miPlan?.por_vencer && !haVencido; 

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <h1 className="text-3xl font-bold text-blue-400 mb-6 text-center">Estado de tu Membresía</h1>
        
        {miPlan && miPlan.plan && (haVencido || estaPorVencer) && (
           <div className={`mb-8 p-6 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg animate-pulse border ${
               haVencido 
                 ? "bg-red-900/30 border-red-600 text-red-200 shadow-red-900/10"
                 : "bg-yellow-900/30 border-yellow-600 text-yellow-200 shadow-yellow-900/10"
           }`}>
              <div className="flex items-center gap-4">
                 <div className={`p-3 rounded-full ${haVencido ? "bg-red-600/20" : "bg-yellow-600/20"}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-8 w-8 ${haVencido ? "text-red-500" : "text-yellow-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                 </div>
                 <div>
                    <h3 className="text-lg font-bold text-white">
                        {haVencido ? "¡Tu plan ha caducado!" : "¡Tu plan está por vencer!"}
                    </h3>
                    <p className={haVencido ? "text-red-100/80" : "text-yellow-100/80"}>
                        {haVencido 
                           ? "Tu suscripción finalizó. Renueva para continuar entrenando." 
                           : <>Te quedan menos de <span className="font-bold text-white">{tiempoRestante}</span> de entrenamiento.</>
                        }
                    </p>
                 </div>
              </div>
              <Link to="/planes" className={`font-bold py-2 px-6 rounded-lg transition whitespace-nowrap ${
                  haVencido 
                    ? "bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/40" 
                    : "bg-yellow-600 hover:bg-yellow-500 text-black"
              }`}>
                 Renovar Ahora
              </Link>
           </div>
        )}

        <div className={`bg-neutral-900 border p-8 rounded-2xl shadow-xl text-center mb-12 ${haVencido ? "border-red-900/50" : "border-neutral-800"}`}>
            {miPlan && miPlan.plan ? (
              <div>
                <h2 className="text-3xl text-white font-bold mb-2">{miPlan.plan.nombre}</h2>
                <p className="text-neutral-400 mb-4 max-w-lg mx-auto italic">{miPlan.plan.descripcion || "Sin descripción"}</p>
                
                {haVencido ? (
                    <div className="inline-block bg-red-900/30 border border-red-600 text-red-400 text-xs font-bold px-3 py-1 rounded-full mb-6">PLAN VENCIDO</div>
                ) : estaPorVencer ? (
                    <div className="inline-block bg-yellow-900/30 border border-yellow-600 text-yellow-400 text-xs font-bold px-3 py-1 rounded-full mb-6">POR VENCER</div>
                ) : (
                    <div className="inline-block bg-green-900/30 border border-green-600 text-green-400 text-xs font-bold px-3 py-1 rounded-full mb-6">PLAN ACTIVO</div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left max-w-lg mx-auto bg-neutral-800/50 p-6 rounded-xl">
                    <div>
                        <p className="text-neutral-500 text-xs uppercase tracking-wide font-semibold">Fecha Inicio</p>
                        <p className="text-white font-medium">{formatFecha(miPlan.fecha_inicio)}</p>
                    </div>
                    <div>
                        <p className="text-neutral-500 text-xs uppercase tracking-wide font-semibold">Fecha Vencimiento</p>
                        <p className="text-white font-medium">{formatFecha(miPlan.fecha_vencimiento)}</p>
                    </div>
                    <div className="sm:col-span-2 border-t border-neutral-700 pt-4 mt-2">
                        <p className="text-neutral-500 text-xs uppercase tracking-wide font-semibold">Estado de Tiempo</p>
                        <p className={`font-bold text-lg ${haVencido ? "text-red-500" : "text-blue-400"}`}>
                            {haVencido ? "Expirado" : `Quedan ${tiempoRestante}`}
                        </p>
                    </div>
                    <div className="sm:col-span-2 border-t border-neutral-700 pt-4 mt-2">
                        <p className="text-neutral-500 text-xs uppercase tracking-wide font-semibold">Orden de Compra</p>
                        <p className="text-neutral-300 font-mono text-sm">{miPlan.orden_compra || "N/A"}</p>
                    </div>
                </div>
                
                <div className="mt-6 flex gap-4 justify-center items-center flex-wrap">
                    <button onClick={() => handleDescargarBoleta(miPlan.id)} className="text-blue-400 hover:text-blue-300 text-sm font-semibold underline">
                        Ver Comprobante
                    </button>
                    {haVencido && (
                        <Link to="/planes" className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded text-sm shadow-lg shadow-red-900/40">
                            Renovar Plan
                        </Link>
                    )}
                </div>

              </div>
            ) : (
              <div className="py-6">
                <p className="text-xl text-neutral-300 mb-6">Actualmente no tienes un plan activo.</p>
                <Link to="/planes" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition shadow-lg shadow-blue-900/20">Ver Planes Disponibles</Link>
              </div>
            )}
        </div>
        
        <h2 className="text-2xl font-bold text-white mb-6 border-b border-neutral-800 pb-4">Historial de Suscripciones</h2>
        {historial.length > 0 ? (
          <div className="space-y-4">
            {historial.map((sub) => {
              const precioTotal = parseInt(sub.plan.precio);
              const precioNeto = Math.round(precioTotal / 1.19);
              const precioIVA = precioTotal - precioNeto;

              return (
                <div key={sub.id} className={`bg-neutral-900 border rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all ${sub.activa ? 'border-blue-500/50 bg-blue-900/10' : 'border-neutral-800 hover:border-neutral-700'}`}>
                  <div>
                      <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-lg font-bold text-white">{sub.plan.nombre}</h3>
                          {sub.activa && new Date(sub.fecha_vencimiento) > new Date() ? (
                              <span className="text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-500/50 bg-blue-900/20">ACTUAL</span>
                          ) : (
                              <span className="text-neutral-500 text-[10px] font-bold px-2 py-0.5 rounded border border-neutral-700 bg-neutral-800">FINALIZADO</span>
                          )}
                      </div>
                      <p className="text-neutral-500 text-sm mb-1 italic">{sub.plan.descripcion}</p>
                      <p className="text-neutral-500 text-xs font-mono">Orden: {sub.orden_compra || "N/A"}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 min-w-[140px]">
                      <div className="text-right">
                          <div className="text-[10px] text-neutral-500 mb-0.5">
                             Neto: ${formatCLP(precioNeto)} | IVA: ${formatCLP(precioIVA)}
                          </div>
                          <span className="text-white font-bold text-lg">${formatCLP(precioTotal)}</span>
                          <p className="text-neutral-500 text-xs mt-0.5">{formatFecha(sub.fecha_vencimiento)}</p>
                      </div>
                      <button onClick={() => handleDescargarBoleta(sub.id)} className="bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-white text-xs px-3 py-1.5 rounded-lg transition flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          Boleta
                      </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center text-neutral-500 py-8 bg-neutral-900 rounded-xl border border-neutral-800">No hay historial de suscripciones disponible.</div>
        )}
      </div>
    </div>
  );
}

export default MiPlan;
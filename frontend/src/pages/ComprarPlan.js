import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import API_URL from "../api";
import toast from 'react-hot-toast';

const formatCLP = (value) => {
  if (value === null || value === undefined) value = 0;
  const cleanValue = (value).toString().replace(/\D/g, "");
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

function ComprarPlan() {
  const { planId } = useParams();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const { authToken, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const inProgress = sessionStorage.getItem('webpay_in_progress');
    if (inProgress === 'true') {
      sessionStorage.removeItem('webpay_in_progress');
      navigate('/resultado?status=aborted_by_user&origin=plan');
    }
  }, [navigate]);

  useEffect(() => {
    const fetchPlan = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/planes/${planId}/`);
        if (res.ok) {
            setPlan(await res.json());
        } else {
          toast.error("Plan no encontrado");
          navigate("/planes");
        }
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    fetchPlan();
  }, [planId, navigate]);

  const precioNeto = plan ? parseInt(plan.precio) : 0;
  const precioIVA = Math.round(precioNeto * 0.19);
  const precioTotal = precioNeto + precioIVA;

  const handlePago = async () => {
    if (!authToken || !plan || !user?.user_id) {
        toast.error("Inicia sesión para continuar");
        return;
    }
    const buy_order = `P${plan.id}U${user.user_id}T${Math.floor(Date.now() / 1000)}`;
    const loadingToast = toast.loading('Iniciando pago seguro...');
    
    try {
      const response = await fetch(`${API_URL}/webpay/create/`, {
        method: "POST",
        headers: { 
            "Content-Type": "application/json", 
            "Authorization": `Bearer ${authToken}` 
        },
        body: JSON.stringify({
          amount: precioTotal,
          session_id: `P${plan.id}U${user.user_id}`,
          buy_order: buy_order,
          return_url: `${API_URL}/webpay/return/`,
        }),
      });
      
      const data = await response.json();
      toast.dismiss(loadingToast);
      
      if (response.ok && data.url && data.token) {
        sessionStorage.setItem('webpay_in_progress', 'true');
        const form = document.createElement("form");
        form.method = "POST";
        form.action = data.url;
        const tokenInput = document.createElement("input");
        tokenInput.type = "hidden";
        tokenInput.name = "token_ws";
        tokenInput.value = data.token;
        form.appendChild(tokenInput);
        document.body.appendChild(form);
        form.submit();
      } else {
        console.error("Error Webpay:", data);
        toast.error("Error al iniciar Webpay");
      }
    } catch (error) {
      console.error(error);
      toast.dismiss(loadingToast);
      toast.error("Error de conexión");
    }
  };

  if (loading || !plan) {
    return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Cargando...</div>;
  }

  const tipoDuracion = (plan.tipo_duracion || 'meses').toLowerCase();
  const esMinutos = tipoDuracion === 'minutos';
  
  const textoDuracion = esMinutos 
      ? (plan.duracion_meses > 1 ? 'Minutos' : 'Minuto')
      : (plan.duracion_meses > 1 ? 'Meses' : 'Mes');

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex items-center justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
              <div>
                  <Link to="/planes" className="text-sm text-neutral-400 hover:text-white mb-6 inline-flex items-center gap-1 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    Volver a planes
                  </Link>
                  <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Resumen de tu Pedido</h1>
                  <p className="text-neutral-400 text-lg">Estás a un paso de comenzar tu entrenamiento.</p>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl">
                  <div className="flex justify-between items-start mb-6 border-b border-neutral-800 pb-6">
                      <div>
                          <p className="text-xs text-blue-500 uppercase tracking-widest font-bold mb-1">PLAN SELECCIONADO</p>
                          <h2 className="text-3xl font-bold text-white">{plan.nombre}</h2>
                      </div>
                      
                      <div className="bg-neutral-800 text-neutral-300 px-4 py-2 rounded-lg text-sm font-bold border border-neutral-700">
                          {plan.duracion_meses} {textoDuracion}
                      </div>
                  </div>
                  <div className="space-y-3 mb-8">
                      <div className="flex justify-between text-neutral-400">
                          <span>Valor Plan (Neto)</span>
                          <span>${formatCLP(precioNeto)}</span>
                      </div>
                      <div className="flex justify-between text-neutral-400">
                          <span>IVA (19%)</span>
                          <span>${formatCLP(precioIVA)}</span>
                      </div>
                      <div className="flex justify-between text-neutral-400">
                          <span>Matrícula</span>
                          <span className="text-green-400 font-medium">Gratis</span>
                      </div>
                  </div>
                  <div className="flex justify-between items-end border-t border-neutral-800 pt-6">
                      <span className="text-lg font-medium text-white">Total a pagar</span>
                      <span className="text-4xl font-black text-blue-500 tracking-tight">${formatCLP(precioTotal)}</span>
                  </div>
              </div>
          </div>

          <div className="relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl blur opacity-25"></div>
              <div className="bg-gradient-to-br from-neutral-800 to-neutral-900 p-10 rounded-3xl border border-neutral-700/50 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
                  <div className="relative z-10">
                      <div className="flex items-center gap-4 mb-10">
                          <div className="bg-white/10 p-3 rounded-xl">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                          </div>
                          <div>
                              <h3 className="text-xl font-bold text-white">Pago Seguro</h3>
                              <p className="text-xs text-neutral-400">Procesado vía Webpay Plus</p>
                          </div>
                      </div>
                      <p className="text-neutral-300 text-sm mb-8 leading-relaxed">
                          Al continuar, serás redirigido a la plataforma segura de Transbank para completar tu transacción. Aceptamos todas las tarjetas de débito, crédito y prepago nacionales.
                      </p>
                      <button onClick={handlePago} className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-900/30 hover:shadow-blue-900/50 hover:scale-[1.02] flex items-center justify-center gap-3 group">
                        <span className="text-lg">Pagar Ahora</span>
                        <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                      </button>
                      <div className="mt-8 flex justify-center gap-4 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
                          <div className="h-6 w-10 bg-white/20 rounded"></div>
                          <div className="h-6 w-10 bg-white/20 rounded"></div>
                          <div className="h-6 w-10 bg-white/20 rounded"></div>
                      </div>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
}

export default ComprarPlan;
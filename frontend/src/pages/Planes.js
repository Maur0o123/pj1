import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';

const formatCLP = (value) => {
  const cleanValue = (value || "0").toString().replace(/\D/g, "");
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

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

const PlanCard = ({ plan, onComenzar, planActivo }) => {
  const tieneEstePlan = planActivo && planActivo.plan.id === plan.id;
  
  const haVencido = planActivo && new Date(planActivo.fecha_vencimiento) < new Date();
  
  const estaPorVencer = planActivo?.por_vencer;

  const esMinutos = plan.tipo_duracion === 'minutos';
  const unidadTiempo = esMinutos 
      ? (plan.duracion_meses > 1 ? 'minutos' : 'minuto')
      : (plan.duracion_meses > 1 ? 'meses' : 'mes');

  const handleBotonClick = () => {
    if (planActivo && !estaPorVencer && !haVencido) {
        const fechaVencimiento = formatFecha(planActivo.fecha_vencimiento);
        toast.error(`Ya tienes un plan activo: "${planActivo.plan.nombre}". Vence el: ${fechaVencimiento}.`);
    } else {
        onComenzar(plan.id);
    }
  };

  let buttonText = 'Elegir Plan';
  let buttonClass = 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white hover:shadow-blue-500/25';
  let isDisabled = false;

  if (tieneEstePlan) {
      if (haVencido) {
          buttonText = 'Renovar Plan';
          buttonClass = 'bg-red-600 hover:bg-red-500 text-white border border-red-500 shadow-red-900/20 font-bold';
      } else if (estaPorVencer) {
          buttonText = 'Renovar Plan';
          buttonClass = 'bg-yellow-600 hover:bg-yellow-500 text-black border border-yellow-500 shadow-yellow-900/20 animate-pulse font-bold';
      } else {
          buttonText = 'Plan Activo';
          buttonClass = 'bg-green-900/30 text-green-400 border border-green-800 cursor-default';
          isDisabled = true;
      }
  } else if (planActivo && !estaPorVencer && !haVencido) {
      buttonText = 'No disponible';
      buttonClass = 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-neutral-700';
      isDisabled = true;
  }
  return (
    <div className={`relative group flex flex-col rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl ${tieneEstePlan ? 'bg-neutral-900 border-2 border-green-500 shadow-green-900/20' : 'bg-neutral-900 border border-neutral-800 hover:border-blue-500/50 hover:shadow-blue-900/20'}`}>
      {tieneEstePlan && (
        <div className={`absolute top-0 right-0 text-xs font-bold px-3 py-1 rounded-bl-xl shadow-lg z-10 ${
            haVencido ? 'bg-red-600 text-white' : (estaPorVencer ? 'bg-yellow-500 text-black' : 'bg-green-600 text-white')
        }`}>
            {haVencido ? 'PLAN VENCIDO' : (estaPorVencer ? '¡POR VENCER!' : 'TU PLAN ACTUAL')}
        </div>
      )}
      <div className={`absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ${tieneEstePlan ? 'from-green-500/5 to-transparent' : 'from-blue-600/5 to-transparent'}`} />
      <div className="p-8 flex flex-col h-full relative z-0">
        <h3 className="text-2xl font-black text-white text-center mb-2 tracking-tight">{plan.nombre}</h3>
        <div className="text-center my-4 pb-6 border-b border-neutral-800">
          <div className="flex items-center justify-center gap-1">
            <span className="text-4xl font-extrabold text-white">${formatCLP(plan.precio)}</span>
          </div>
          <p className="text-xs text-neutral-500 mt-2 font-medium uppercase tracking-wider">
            Duración: {plan.duracion_meses} {unidadTiempo}
          </p>
        </div>
        <ul className="text-sm text-neutral-300 space-y-3 mb-8 flex-grow">
          <li>{plan.descripcion}</li>
        </ul>
        <button 
            onClick={handleBotonClick} 
            disabled={isDisabled} 
            className={`w-full font-bold py-3.5 rounded-xl transition-all shadow-lg ${buttonClass}`}
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
};

function Planes() {
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { authToken } = useAuth();
  const navigate = useNavigate();
  const [activePlan, setActivePlan] = useState(null);

  const [, setTick] = useState(0);

  const fetchActivePlan = useCallback(async () => {
    if (!authToken) return;
    try {
      const response = await fetch(`${API_URL}/mi-plan/`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (response.ok) {
        const data = await response.json();
        setActivePlan(data);
      }
    } catch (error) { console.error(error); }
  }, [authToken]);

  const fetchPlanes = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/planes/`);
      if (res.ok) setPlanes(await res.json());
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchPlanes(), fetchActivePlan()]).finally(() => setLoading(false));
  }, [fetchPlanes, fetchActivePlan]);

  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(timer);
  }, []);

  const handleComenzar = (planId) => {
    if (authToken) {
      navigate(`/comprar-plan/${planId}`);
    } else {
      localStorage.setItem('pendingPlanId', planId);
      navigate("/login");
    }
  };

  if (loading) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Cargando planes...</div>;

  const haVencidoGlobal = activePlan && new Date(activePlan.fecha_vencimiento) < new Date();

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex justify-center">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black text-white mb-4 tracking-tight sm:text-5xl">Elige tu <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">Transformación</span></h1>
          <p className="text-neutral-400 text-lg max-w-2xl mx-auto">
            {activePlan && !haVencidoGlobal 
                ? `Ya eres parte de la familia. Tu plan vence el ${formatFecha(activePlan.fecha_vencimiento)}.` 
                : "Planes flexibles diseñados para tus objetivos. Sin contratos forzosos."
            }
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {planes.length > 0 ? (
            planes.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onComenzar={handleComenzar} planActivo={activePlan} />
            ))
          ) : (
            <p className="text-center col-span-3 text-neutral-500 py-10">No hay planes disponibles en este momento.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Planes;
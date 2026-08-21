import React, { useState, useEffect, useMemo } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import { Link } from "react-router-dom";

const diasSemana = ["LU", "MA", "MI", "JU", "VI", "SA"];
const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const getMonday = (d) => {
  d = new Date(d);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

const formatDateHeader = (dateStr) => {
  const date = new Date(dateStr + "T00:00:00");
  const daysFull = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
  const dayName = daysFull[date.getDay()];
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${dayName} - ${day}-${month}-${year}`;
};

function MiHorario() {
  const [clases, setClases] = useState([]);
  const [suscripcionActiva, setSuscripcionActiva] = useState(false);
  const [esPlanPro, setEsPlanPro] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const { authToken } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const resPlan = await fetch(`${API_URL}/mi-plan/`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (resPlan.ok) {
          const planData = await resPlan.json();
          if (planData && planData.activa) {
            setSuscripcionActiva(true);
            if (planData.plan.nombre === "Plan Pro") {
              setEsPlanPro(true);
              const resClases = await fetch(`${API_URL}/clases/`, { headers: { Authorization: `Bearer ${authToken}` } });
              if (resClases.ok) setClases(await resClases.json());
            } else {
              setEsPlanPro(false);
            }
          }
        }
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    fetchData();
  }, [authToken]);

  const weekDays = useMemo(() => {
    const monday = getMonday(currentDate);
    const days = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(d);
    }
    return days;
  }, [currentDate]);

  const prevWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 7);
    setCurrentDate(d);
    setSelectedDate(null);
  };

  const nextWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 7);
    setCurrentDate(d);
    setSelectedDate(null);
  };

  const clasesParaMostrar = useMemo(() => {
    if (selectedDate) {
      const sDateStr = selectedDate.toISOString().split('T')[0];
      return clases.filter(c => c.fecha === sDateStr);
    }
    const start = weekDays[0];
    const end = weekDays[5];
    const startTime = new Date(start).setHours(0,0,0,0);
    const endTime = new Date(end).setHours(23,59,59,999);
    return clases.filter(c => {
      const cDate = new Date(c.fecha + "T00:00:00").getTime();
      return cDate >= startTime && cDate <= endTime;
    });
  }, [clases, weekDays, selectedDate]);

  const clasesAgrupadas = useMemo(() => {
    const grupos = {};
    clasesParaMostrar.forEach(c => {
      if (!grupos[c.fecha]) grupos[c.fecha] = [];
      grupos[c.fecha].push(c);
    });
    return Object.keys(grupos).sort().reduce((obj, key) => {
      obj[key] = grupos[key];
      return obj;
    }, {});
  }, [clasesParaMostrar]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white">Cargando...</div>;

  if (!suscripcionActiva || !esPlanPro) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-950 text-white p-6 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h1 className="text-3xl font-bold mb-4 text-yellow-500">Beneficio Exclusivo Plan Pro</h1>
        <p className="text-neutral-400 mb-8 max-w-md">
          El calendario personalizado es una característica exclusiva para miembros del <strong>Plan Pro</strong>.
          {!suscripcionActiva ? " Actualmente no tienes una suscripción activa." : " Tu plan actual no incluye este beneficio."}
        </p>
        <Link to="/planes" className="bg-gradient-to-r from-yellow-600 to-yellow-500 px-8 py-3 rounded-lg hover:from-yellow-500 hover:to-yellow-400 text-black font-bold shadow-lg transition-transform hover:scale-105">
          Mejorar mi Plan
        </Link>
      </div>
    );
  }

  const mesTitulo = meses[weekDays[0].getMonth()];
  const anioTitulo = weekDays[0].getFullYear();

  const handleDateClick = (day) => {
    if (selectedDate && day.getTime() === selectedDate.getTime()) {
      setSelectedDate(null);
    } else {
      setSelectedDate(day);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-4 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-3xl">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Calendario</h1>
          <span className="bg-yellow-900/30 text-yellow-500 border border-yellow-600/50 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Plan Pro</span>
        </div>
        <div className="bg-white rounded-xl shadow-xl overflow-hidden text-neutral-800">
          <div className="bg-slate-200 p-2 flex justify-between items-center border-b border-slate-300">
            <button onClick={prevWeek} className="p-2 hover:bg-white rounded text-slate-600 font-bold">&lt;</button>
            <span className="text-slate-700 font-medium uppercase tracking-wide">{mesTitulo}, {anioTitulo}</span>
            <button onClick={nextWeek} className="p-2 hover:bg-white rounded text-slate-600 font-bold">&gt;</button>
          </div>
          <div className="grid grid-cols-6 text-center py-4 border-b border-slate-100">
            {weekDays.map((day, index) => {
              const dateStr = day.toISOString().split('T')[0];
              const tieneClase = clases.some(c => c.fecha === dateStr);
              const isSelected = selectedDate && day.getTime() === selectedDate.getTime();
              const isToday = new Date().toISOString().split('T')[0] === dateStr;
              let bubbleClass = 'text-slate-700 hover:bg-slate-100';
              if (isSelected) bubbleClass = 'bg-blue-600 text-white shadow-md scale-110';
              else if (isToday && !selectedDate) bubbleClass = 'bg-slate-200 text-slate-800';

              return (
                <div key={index} className="flex flex-col items-center justify-center relative cursor-pointer group" onClick={() => handleDateClick(day)}>
                  <span className={`text-xs font-bold mb-1 ${isSelected ? 'text-blue-600' : 'text-slate-500'}`}>{diasSemana[index]}</span>
                  <div className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium transition-all duration-200 ${bubbleClass}`}>
                    {day.getDate()}
                  </div>
                  {tieneClase && !isSelected && <span className="absolute -bottom-2 w-1.5 h-1.5 bg-red-500 rounded-full"></span>}
                </div>
              );
            })}
          </div>
          <div className="bg-slate-50 h-[500px] overflow-y-auto p-4 custom-scrollbar">
            {Object.keys(clasesAgrupadas).length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p>No hay clases {selectedDate ? 'este día' : 'esta semana'}</p>
              </div>
            ) : (
              Object.entries(clasesAgrupadas).map(([fecha, clasesDelDia]) => (
                <div key={fecha} className="mb-6 animate-fadeIn">
                  <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 ml-2">{formatDateHeader(fecha)}</h3>
                  <div className="space-y-3">
                    {clasesDelDia.map((clase) => (
                      <div key={clase.id} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-blue-500 flex items-start gap-4 hover:shadow-md transition-shadow">
                        <div className="bg-blue-50 p-2 rounded-full mt-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v12a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v12a2.25 2.25 0 01-2.25 2.25h-2.25a2.25 2.25 0 01-2.25-2.25V6z" /></svg>
                        </div>
                        <div className="flex-1">
                          <p className="text-slate-800 font-bold text-sm">{clase.actividad}</p>
                          <div className="text-slate-500 text-xs mt-1 flex items-center gap-2">
                            <span>{clase.hora_inicio.slice(0, 5)} - {clase.hora_fin.slice(0, 5)}</span>
                            <span>|</span>
                            <span>Sala Principal</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
}

export default MiHorario;
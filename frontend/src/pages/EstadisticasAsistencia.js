import React, { useState, useEffect, useCallback, useMemo } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28BBF'];

const formatFecha = (fechaString) => {
  if (!fechaString) return "-";
  const date = new Date(fechaString);
  return date.toLocaleDateString("es-CL", { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatHora = (fechaString) => {
  if (!fechaString) return "-";
  const date = new Date(fechaString);
  return date.toLocaleTimeString("es-CL", { hour: '2-digit', minute: '2-digit' });
};

function EstadisticasAsistencia() {
  const [statsData, setStatsData] = useState(null);
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const { authToken } = useAuth();

  const [rango, setRango] = useState('semana');

  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const resStats = await fetch(`${API_URL}/control-acceso/estadisticas/?rango=${rango}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (resStats.ok) setStatsData(await resStats.json());

      const resHistory = await fetch(`${API_URL}/control-acceso/historial/`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (resHistory.ok) setHistoryData(await resHistory.json());

    } catch (error) { console.error(error); }
    setLoading(false);
  }, [authToken, rango]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'asc') direction = 'desc';
      else if (sortConfig.direction === 'desc') direction = null;
    }
    setSortConfig({ key, direction });
  };

  const historialProcesado = useMemo(() => {
    let data = [...historyData];

    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        data = data.filter(item => 
            item.nombre?.toLowerCase().includes(term) ||
            item.rut?.toLowerCase().includes(term) ||
            item.plan?.toLowerCase().includes(term)
        );
    }

    if (filterEstado !== "todos") {
        data = data.filter(item => item.estado === filterEstado);
    }

    if (sortConfig.key && sortConfig.direction) {
        data.sort((a, b) => {
            let valA = a[sortConfig.key] || "";
            let valB = b[sortConfig.key] || "";

            if (sortConfig.key === 'fecha_hora') {
                valA = new Date(valA).getTime();
                valB = new Date(valB).getTime();
            } else {
                valA = valA.toString().toLowerCase();
                valB = valB.toString().toLowerCase();
            }

            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }
    return data;
  }, [historyData, searchTerm, filterEstado, sortConfig]);

  const Th = ({ label, sortKey, align = "left" }) => (
    <th 
      className={`py-3 px-4 text-${align} cursor-pointer hover:bg-neutral-800 transition select-none`}
      onClick={() => handleSort(sortKey)}
    >
      <div className={`flex items-center gap-1 ${align === "right" ? "justify-end" : "justify-start"}`}>
        {label} 
        {sortConfig.key === sortKey && (
            <span className="text-blue-400 text-xs">{sortConfig.direction === 'asc' ? '▲' : '▼'}</span>
        )}
        {sortConfig.key !== sortKey && <span className="text-neutral-600 text-xs">▲▼</span>}
      </div>
    </th>
  );

  if (loading && !statsData) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Cargando datos...</div>;
  if (!statsData) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Sin datos disponibles</div>;

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 md:p-10 animate-fade-in">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
            <div>
                <h1 className="text-3xl font-bold mb-2 text-blue-500">Estadísticas de Asistencia</h1>
                <p className="text-neutral-400">Análisis de flujo de usuarios y comportamiento.</p>
            </div>
            <div className="flex gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
                <button 
                    onClick={() => setRango('semana')} 
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition ${rango === 'semana' ? 'bg-blue-600 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'}`}
                >
                    Últimos 7 Días
                </button>
                <button 
                    onClick={() => setRango('mes')} 
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition ${rango === 'mes' ? 'bg-blue-600 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'}`}
                >
                    Últimos 30 Días
                </button>
            </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-neutral-400 text-sm font-bold uppercase">Ingresos Hoy</h3>
            <p className="text-4xl font-bold text-white mt-2">{statsData.hoy}</p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-neutral-400 text-sm font-bold uppercase">Esta Semana</h3>
            <p className="text-4xl font-bold text-blue-400 mt-2">{statsData.semana}</p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-neutral-400 text-sm font-bold uppercase">Promedio Diario (Mes)</h3>
            <p className="text-4xl font-bold text-green-400 mt-2">{statsData.promedio_diario}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">       
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-xl shadow-lg relative">
            {loading && <div className="absolute inset-0 bg-neutral-900/50 z-10 flex items-center justify-center backdrop-blur-sm"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-500"></div></div>}
            <h3 className="text-white font-bold mb-6">Tendencia de Asistencia ({rango === 'semana' ? '7 Días' : '30 Días'})</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={statsData.grafico_dias}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="dia" stroke="#888" tick={{fill: '#888', fontSize: 10}} tickMargin={10} minTickGap={30} />
                  <YAxis stroke="#888" tick={{fill: '#888', fontSize: 10}} />
                  <Tooltip contentStyle={{ backgroundColor: '#171717', border: '1px solid #333', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                  <Line type="monotone" dataKey="cantidad" stroke="#3B82F6" strokeWidth={3} dot={{r: 4, fill: '#3B82F6'}} activeDot={{r: 6}} animationDuration={500} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-xl shadow-lg flex flex-col items-center relative">
            {loading && <div className="absolute inset-0 bg-neutral-900/50 z-10 flex items-center justify-center backdrop-blur-sm"></div>}
            <h3 className="text-white font-bold mb-2 w-full text-left">Distribución por Plan ({rango === 'semana' ? '7 Días' : '30 Días'})</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statsData.grafico_planes} cx="50%" cy="50%" innerRadius={60} outerRadius={80} fill="#8884d8" paddingAngle={5} dataKey="cantidad" nameKey="plan">
                    {statsData.grafico_planes.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#171717', border: '1px solid #333', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 justify-center mt-2 text-xs">
              {statsData.grafico_planes.map((entry, index) => (
                <div key={index} className="flex items-center gap-1 text-neutral-300">
                  <span className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[index % COLORS.length]}}></span>
                  {entry.plan}: {entry.cantidad}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-xl shadow-lg">
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
             <h3 className="text-white font-bold text-lg">Historial de Accesos</h3>
             
             <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <div className="relative">
                    <input 
                        type="text" 
                        placeholder="Buscar usuario o RUT..." 
                        className="bg-neutral-950 text-white border border-neutral-700 rounded-lg pl-3 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none w-full sm:w-64"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <select 
                    className="bg-neutral-950 text-white border border-neutral-700 rounded-lg px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    value={filterEstado}
                    onChange={(e) => setFilterEstado(e.target.value)}
                >
                    <option value="todos">Todos</option>
                    <option value="Aprobado">Aprobados</option>
                    <option value="Rechazado">Rechazados</option>
                </select>
             </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-neutral-400 text-sm border-b border-neutral-800 uppercase tracking-wider">
                  <Th label="Fecha" sortKey="fecha_hora" />
                  <Th label="Hora" sortKey="fecha_hora" />
                  <Th label="Nombre" sortKey="nombre" />
                  <Th label="RUT" sortKey="rut" />
                  <Th label="Plan" sortKey="plan" />
                  <Th label="Estado" sortKey="estado" align="center" />
                  <Th label="Motivo" sortKey="motivo" />
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-neutral-800">
                {historialProcesado.length === 0 ? (
                    <tr><td colSpan="7" className="py-8 text-center text-neutral-500">No se encontraron registros.</td></tr>
                ) : (
                    historialProcesado.map((log) => (
                      <tr key={log.id} className="hover:bg-neutral-800/50 transition group">
                        <td className="py-3 px-4 text-neutral-300 font-mono text-xs">{formatFecha(log.fecha_hora)}</td>
                        <td className="py-3 px-4 text-neutral-300 font-mono text-xs">{formatHora(log.fecha_hora)}</td>
                        <td className="py-3 px-4 font-bold text-white">{log.nombre}</td>
                        <td className="py-3 px-4 text-neutral-400 font-mono text-xs">{log.rut}</td>
                        <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${log.plan && log.plan.includes('Pro') ? 'bg-yellow-900/30 text-yellow-500 border border-yellow-900' : 'bg-neutral-800 text-neutral-400 border border-neutral-700'}`}>
                                {log.plan}
                            </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                            {log.estado === 'Aprobado' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-green-900/30 text-green-400 border border-green-900 text-[10px] font-bold uppercase">
                                    <span>●</span> Aprobado
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-900/30 text-red-400 border border-red-900 text-[10px] font-bold uppercase">
                                    <span>✕</span> Rechazado
                                </span>
                            )}
                        </td>
                        <td className="py-3 px-4 text-neutral-500 text-xs italic">{log.motivo}</td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 text-right text-xs text-neutral-500">
             Mostrando {historialProcesado.length} registros
          </div>
        </div>
      </div>
    </div>
  );
}

export default EstadisticasAsistencia;
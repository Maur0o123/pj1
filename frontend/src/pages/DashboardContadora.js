import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom"; 
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend 
} from 'recharts';

const formatCLP = (value) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(value || 0);
const COLORES_PIE = ['#3B82F6', '#10B981']; 

const formatXAxis = (tickItem) => {
    if (!tickItem) return "";
    if (tickItem.length === 10) {
        const [, month, day] = tickItem.split('-');
        return `${day}/${month}`; 
    }
    return tickItem;
};

const renderCustomLegend = (props) => {
  const { payload } = props;
  return (
    <ul className="flex justify-center gap-6 mt-4">
      {payload.map((entry, index) => (
        <li key={`item-${index}`} className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-white text-xs font-bold">{entry.value}</span>
        </li>
      ))}
    </ul>
  );
};

function DashboardContadora() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rango, setRango] = useState('mes'); 
  const { authToken } = useAuth();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/dashboard-contadora/?rango=${rango}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const jsonData = await res.json();
        setData(jsonData);
      }
    } catch (error) { console.error(error); }
    setLoading(false);
  }, [authToken, rango]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const CustomAreaTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-neutral-900 border border-neutral-700 p-3 rounded-lg shadow-xl">
          <p className="text-white text-xs mb-2 font-mono font-bold border-b border-neutral-700 pb-1">{label}</p>
          <p className="text-green-400 text-sm font-bold">Ingresos: {formatCLP(payload[0].value)}</p>
          <p className="text-red-400 text-sm font-bold">Gastos: {formatCLP(payload[1].value)}</p>
        </div>
      );
    }
    return null;
  };

  if (loading && !data) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>;
  if (!data) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Sin datos disponibles.</div>;

  const ingresosTotales = parseInt(data.resumen?.ingresos_totales) || 0;
  const ingresosPlanes = parseInt(data.resumen?.ingresos_planes) || 0;
  const ingresosVentas = data.resumen?.ingresos_productos 
      ? parseInt(data.resumen.ingresos_productos) 
      : (ingresosTotales - ingresosPlanes);

  const gastosTotales = parseInt(data.resumen?.gastos_totales) || 0;
  const utilidad = parseInt(data.resumen?.utilidad_neta) || 0;
  const margenUtilidad = ingresosTotales > 0 ? ((utilidad / ingresosTotales) * 100).toFixed(1) : 0;

  const listaPlanes = data.recientes?.planes || [];
  const listaPedidos = data.recientes?.pedidos || [];
  
  const dataPie = [
    { name: 'Suscripciones', value: ingresosPlanes },
    { name: 'Tienda', value: ingresosVentas },
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8 relative overflow-hidden">
       <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-purple-600/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[-5%] w-96 h-96 bg-blue-600/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        
        <div className="mb-8 flex flex-col md:flex-row justify-between items-end gap-4">
          <div>
             <h1 className="text-3xl font-black text-white tracking-tight mb-1">Finanzas & Resultados</h1>
             <p className="text-neutral-400 text-sm">Resumen ejecutivo del rendimiento financiero.</p>
          </div>
          
          <div className="flex gap-2">
            <button onClick={fetchData} className="bg-neutral-800 p-2 rounded-xl text-neutral-400 hover:text-white transition" title="Refrescar datos">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </button>
            <div className="bg-neutral-900 p-1 rounded-xl border border-neutral-800 flex gap-1 overflow-x-auto">
                {[{ id: 'semana', label: '7 Días' }, { id: 'mes', label: '30 Días' }, { id: 'trimestre', label: 'Trimestre' }, { id: 'anio', label: 'Año' }].map((f) => (
                <button
                    key={f.id}
                    onClick={() => setRango(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${rango === f.id ? "bg-neutral-700 text-white shadow" : "text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800"}`}
                >
                    {f.label}
                </button>
                ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Link to="/gestion-gastos" className="bg-neutral-900/50 hover:bg-neutral-800 border border-neutral-800 hover:border-red-900/50 p-3 rounded-xl flex items-center gap-3 transition group">
                <div className="bg-red-900/20 p-2 rounded-lg text-red-400 group-hover:text-white transition"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg></div>
                <span className="text-sm font-bold text-neutral-300 group-hover:text-white">Registrar Gasto</span>
            </Link>
            <Link to="/reportes-avanzados" className="bg-neutral-900/50 hover:bg-neutral-800 border border-neutral-800 hover:border-blue-900/50 p-3 rounded-xl flex items-center gap-3 transition group">
                <div className="bg-blue-900/20 p-2 rounded-lg text-blue-400 group-hover:text-white transition"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg></div>
                <span className="text-sm font-bold text-neutral-300 group-hover:text-white">Ver Reportes</span>
            </Link>
            <Link to="/contadora-planes" className="bg-neutral-900/50 hover:bg-neutral-800 border border-neutral-800 hover:border-purple-900/50 p-3 rounded-xl flex items-center gap-3 transition group">
                <div className="bg-purple-900/20 p-2 rounded-lg text-purple-400 group-hover:text-white transition"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
                <span className="text-sm font-bold text-neutral-300 group-hover:text-white">Estado Planes</span>
            </Link>
            <Link to="/inventario-valorado" className="bg-neutral-900/50 hover:bg-neutral-800 border border-neutral-800 hover:border-green-900/50 p-3 rounded-xl flex items-center gap-3 transition group">
                <div className="bg-green-900/20 p-2 rounded-lg text-green-400 group-hover:text-white transition"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg></div>
                <span className="text-sm font-bold text-neutral-300 group-hover:text-white">Ver Inventario</span>
            </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-neutral-900/80 border border-neutral-800 p-5 rounded-2xl relative">
            <p className="text-neutral-500 text-[10px] font-bold uppercase tracking-wider mb-1">Ingresos Totales</p>
            <p className="text-2xl font-black text-green-400 truncate">{formatCLP(ingresosTotales)}</p>
            <div className="absolute top-4 right-4 text-green-500/20"><svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
          </div>
          <div className="bg-neutral-900/80 border border-neutral-800 p-5 rounded-2xl relative">
            <p className="text-neutral-500 text-[10px] font-bold uppercase tracking-wider mb-1">Gastos Operativos</p>
            <p className="text-2xl font-black text-red-400 truncate">{formatCLP(gastosTotales)}</p>
            <div className="absolute top-4 right-4 text-red-500/20"><svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" /></svg></div>
          </div>
          <div className="bg-neutral-900/80 border border-neutral-800 p-5 rounded-2xl relative">
            <p className="text-neutral-500 text-[10px] font-bold uppercase tracking-wider mb-1">Utilidad Neta</p>
            <p className={`text-2xl font-black truncate ${utilidad >= 0 ? 'text-blue-400' : 'text-red-500'}`}>{formatCLP(utilidad)}</p>
            <div className={`absolute top-4 right-4 ${utilidad >= 0 ? 'text-blue-500/20' : 'text-red-500/20'}`}><svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg></div>
          </div>
          <div className="bg-neutral-900/80 border border-neutral-800 p-5 rounded-2xl relative">
            <p className="text-neutral-500 text-[10px] font-bold uppercase tracking-wider mb-1">Margen</p>
            <p className={`text-2xl font-black truncate ${margenUtilidad >= 20 ? 'text-purple-400' : 'text-orange-400'}`}>{margenUtilidad}%</p>
            <div className="absolute top-4 right-4 text-purple-500/20"><svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /></svg></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            <div className="lg:col-span-2 bg-neutral-900/80 backdrop-blur border border-neutral-800 p-6 rounded-2xl shadow-lg">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-white font-bold text-sm">Flujo de Caja</h3>
                 <div className="flex gap-4 text-xs">
                    <span className="flex items-center gap-2 text-neutral-400"><div className="w-2 h-2 bg-green-500 rounded-full"></div> Ingresos</span>
                    <span className="flex items-center gap-2 text-neutral-400"><div className="w-2 h-2 bg-red-500 rounded-full"></div> Gastos</span>
                 </div>
              </div>
              <div style={{ width: '100%', height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.grafico} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/><stop offset="95%" stopColor="#10B981" stopOpacity={0}/></linearGradient>
                      <linearGradient id="colorGastos" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/><stop offset="95%" stopColor="#EF4444" stopOpacity={0}/></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                    <XAxis dataKey="fecha_eje" stroke="#666" tick={{ fontSize: 10, fill: "#888" }} tickFormatter={formatXAxis} />
                    <YAxis stroke="#666" tick={{ fontSize: 10, fill: "#888" }} tickFormatter={(val) => `$${val/1000}k`} />
                    <Tooltip content={<CustomAreaTooltip />} />
                    <Area type="monotone" dataKey="ingresos" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorIngresos)" />
                    <Area type="monotone" dataKey="gastos" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#colorGastos)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-neutral-900/80 backdrop-blur border border-neutral-800 p-6 rounded-2xl shadow-lg flex flex-col items-center">
                 <h3 className="text-white font-bold text-sm w-full text-left mb-2">Fuentes de Ingreso</h3>
                 <div className="flex-1 w-full h-[250px]">
                    <ResponsiveContainer>
                        <PieChart>
                            <Pie data={dataPie} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                {dataPie.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORES_PIE[index % COLORES_PIE.length]} />))}
                            </Pie>
                            <Tooltip formatter={(value) => formatCLP(value)} contentStyle={{ backgroundColor: '#171717', border: '1px solid #333', borderRadius: '8px' }} itemStyle={{ color: 'white' }} />
                            <Legend content={renderCustomLegend} verticalAlign="bottom" height={36} />
                        </PieChart>
                    </ResponsiveContainer>
                 </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-neutral-800 bg-neutral-950 flex justify-between items-center">
                    <h3 className="text-sm font-bold text-blue-400">Últimos Planes Vendidos</h3>
                    <Link to="/contadora-planes" className="text-xs text-neutral-500 hover:text-white font-bold flex items-center gap-1 transition">Ver todos →</Link>
                </div>
                <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-neutral-800">
                            {listaPlanes.length === 0 ? <tr className="text-center"><td colSpan="2" className="p-4 text-neutral-500">Sin datos</td></tr> : 
                             listaPlanes.map((p, i) => (
                                <tr key={i} className="hover:bg-neutral-800/50">
                                    <td className="p-3">
                                        <div className="text-white font-bold">{p.plan_nombre}</div>
                                        <div className="text-neutral-500">{p.cliente_nombre}</div>
                                    </td>
                                    <td className="p-3 text-right text-blue-400 font-bold">{formatCLP(p.monto)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-neutral-800 bg-neutral-950 flex justify-between items-center">
                    <h3 className="text-sm font-bold text-green-400">Últimas Ventas Tienda</h3>
                    <Link to="/contadora-pagos" className="text-xs text-neutral-500 hover:text-white font-bold flex items-center gap-1 transition">Ver todos →</Link>
                </div>
                <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-neutral-800">
                             {listaPedidos.length === 0 ? <tr className="text-center"><td colSpan="3" className="p-4 text-neutral-500">Sin datos</td></tr> : 
                             listaPedidos.map((p, i) => (
                                <tr key={i} className="hover:bg-neutral-800/50">
                                    <td className="p-3">
                                        <div className="text-white font-bold truncate max-w-[150px]" title={p.productos_nombres}>
                                            {p.productos_nombres}
                                        </div>
                                        <div className="text-neutral-600 font-mono text-[10px]">#{p.id}</div>
                                    </td>
                                    <td className="p-3">
                                        <div className="text-neutral-400 font-medium truncate max-w-[120px]">
                                            {p.cliente_nombre}
                                        </div>
                                    </td>
                                    <td className="p-3 text-right text-green-400 font-bold">{formatCLP(p.monto_total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}

export default DashboardContadora;
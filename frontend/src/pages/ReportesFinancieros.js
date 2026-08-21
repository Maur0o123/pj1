import React, { useState, useEffect, useCallback, useMemo } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const formatCLP = (value) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(value);

const formatFechaVisual = (fechaString) => {
  if (!fechaString) return "-";
  const date = new Date(fechaString);
  const userTimezoneOffset = date.getTimezoneOffset() * 60000;
  const adjustedDate = new Date(date.getTime() + userTimezoneOffset);
  return adjustedDate.toLocaleDateString("es-CL");
};

const meses = [
  { id: 1, nombre: "Enero" }, { id: 2, nombre: "Febrero" }, { id: 3, nombre: "Marzo" },
  { id: 4, nombre: "Abril" }, { id: 5, nombre: "Mayo" }, { id: 6, nombre: "Junio" },
  { id: 7, nombre: "Julio" }, { id: 8, nombre: "Agosto" }, { id: 9, nombre: "Septiembre" },
  { id: 10, nombre: "Octubre" }, { id: 11, nombre: "Noviembre" }, { id: 12, nombre: "Diciembre" }
];

const PaginationControls = ({ totalPages, currentPage, paginate }) => {
    if (totalPages <= 1) return null;
    const getPageNumbers = () => {
        const delta = 1; 
        const range = [];
        const rangeWithDots = [];
        let l;
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
                range.push(i);
            }
        }
        for (let i of range) {
            if (l) {
                if (i - l === 2) rangeWithDots.push(l + 1);
                else if (i - l !== 1) rangeWithDots.push('...');
            }
            rangeWithDots.push(i);
            l = i;
        }
        return rangeWithDots;
    };
    return (
      <div className="flex items-center gap-1">
        <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} className="w-8 h-8 flex items-center justify-center rounded-lg bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition border border-neutral-700">&lt;</button>
        {getPageNumbers().map((number, idx) => (
            number === '...' ? <span key={idx} className="px-2 text-neutral-600 text-xs">...</span> : 
            <button key={idx} onClick={() => paginate(number)} className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition ${currentPage === number ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white border border-neutral-700'}`}>{number}</button>
        ))}
        <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} className="w-8 h-8 flex items-center justify-center rounded-lg bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition border border-neutral-700">&gt;</button>
      </div>
    );
};

function ReportesFinancieros() {
  const { authToken } = useAuth();
  
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  const [selectedItem, setSelectedItem] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const fetchReporte = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/reporte-mensual/?mes=${mes}&anio=${anio}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) setData(await res.json());
      else {
        setError("No se pudieron cargar los datos.");
        toast.error("Error al cargar reporte");
      }
    } catch (e) {
      setError("Error de conexión.");
      toast.error("Error de conexión");
    } finally { setLoading(false); }
  }, [mes, anio, authToken]);

  useEffect(() => { fetchReporte(); }, [fetchReporte]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
    toast.success("Filtros limpiados");
  };

  const handleItemClick = async (id) => {
      setModalLoading(true);
      setShowModal(true);
      setSelectedItem(null);

      try {
          const res = await fetch(`${API_URL}/analisis-detalle/?tipo=producto&id=${id}`, {
              headers: { Authorization: `Bearer ${authToken}` }
          });
          if (res.ok) setSelectedItem(await res.json());
          else { setShowModal(false); toast.error("Error al cargar detalle"); }
      } catch (error) { setShowModal(false); } 
      finally { setModalLoading(false); }
  };

  const movimientosProcesados = useMemo(() => {
    if (!data?.movimientos) return [];

    let procesados = data.movimientos.filter((m) => {
      // 1. Excluir Egresos
      if (m.tipo === 'EGRESO') return false;
      // 2. Excluir Planes explícitamente
      if (m.categoria === 'Plan') return false;

      // 3. Filtro Fechas
      if (startDate && m.fecha < startDate) return false;
      if (endDate && m.fecha > endDate) return false;

      // 4. Buscador
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const fechaFormateada = formatFechaVisual(m.fecha);
      return (
        m.descripcion?.toLowerCase().includes(term) ||
        m.usuario_nombre?.toLowerCase().includes(term) ||
        m.producto_nombre?.toLowerCase().includes(term) ||
        m.id?.toString().includes(term) ||
        fechaFormateada.includes(term)
      );
    });

    if (sortConfig.key) {
      procesados.sort((a, b) => {
        let valA = a[sortConfig.key] || "";
        let valB = b[sortConfig.key] || "";
        if (sortConfig.key === 'monto' || sortConfig.key === 'cantidad_items') {
              valA = Number(valA); valB = Number(valB);
        } else {
              valA = valA.toString().toLowerCase(); valB = valB.toString().toLowerCase();
        }
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return procesados;
  }, [data, searchTerm, sortConfig, startDate, endDate]);

  const chartData = useMemo(() => {
      if (!movimientosProcesados.length) return [];
      const grupos = {};
      movimientosProcesados.forEach(m => {
          const dia = m.fecha.split('-')[2];
          if (!grupos[dia]) grupos[dia] = 0;
          grupos[dia] += m.monto;
      });
      return Object.keys(grupos).sort().map(dia => ({ dia: `Día ${dia}`, monto: grupos[dia] }));
  }, [movimientosProcesados]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = movimientosProcesados.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(movimientosProcesados.length / itemsPerPage);
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  useEffect(() => { setCurrentPage(1); }, [searchTerm, mes, anio, itemsPerPage, startDate, endDate]);

  const totalIngresos = useMemo(() => movimientosProcesados.reduce((acc, curr) => acc + curr.monto, 0), [movimientosProcesados]);

  const generateCSV = () => {
    if (!movimientosProcesados || movimientosProcesados.length === 0) return toast.error(`No hay datos`);
    const headers = ["ID", "Fecha", "Usuario", "Producto/Detalle", "Cant.", "Tipo", "Categoría", "Descripción", "Monto"];
    const rows = movimientosProcesados.map(m => {
      const clean = (text) => text ? String(text).replace(/;/g, ",").replace(/[\r\n]+/g, " ") : "";
      return [m.id, formatFechaVisual(m.fecha), clean(m.usuario_nombre), clean(m.producto_nombre), m.cantidad_items || 1, m.tipo, m.categoria, clean(m.descripcion), m.monto];
    });
    const csvContent = [headers.join(";"), ...rows.map(row => row.join(";"))].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Reporte_Ingresos_Productos_${mes}_${anio}.csv`;
    link.click();
  };

  const handleSort = (key) => {
    if (sortConfig.key === key) {
        if (sortConfig.direction === 'asc') {
            setSortConfig({ key, direction: 'desc' });
        } else {
            setSortConfig({ key: null, direction: null });
        }
    } else {
        setSortConfig({ key, direction: 'asc' });
    }
  };

  const Th = ({ label, sortKey, align = "left" }) => (
    <th className={`p-4 cursor-pointer hover:bg-neutral-800 transition select-none text-${align} group/th`} onClick={() => handleSort(sortKey)}>
      <div className={`flex items-center gap-1 ${align === "right" ? "justify-end" : align === "center" ? "justify-center" : "justify-start"}`}>
        {label} 
        <span className={`text-[10px] ml-1 ${sortConfig.key === sortKey ? 'text-blue-400' : 'text-neutral-600'}`}>
            {sortConfig.key === sortKey 
                ? (sortConfig.direction === 'asc' ? '▲' : '▼') 
                : '⇅'
            }
        </span>
      </div>
    </th>
  );

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Reporte Financiero Mensual</h1>
            <p className="text-neutral-400">Análisis detallado de ingresos por Productos.</p>
          </div>
          <div className="flex flex-wrap gap-3 bg-neutral-900 p-2 rounded-xl border border-neutral-800">
            <select value={mes} onChange={e => setMes(e.target.value)} className="bg-neutral-800 text-white p-2 rounded-lg border border-neutral-700 outline-none cursor-pointer hover:border-blue-500 transition text-sm">
              {meses.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
            <select value={anio} onChange={e => setAnio(e.target.value)} className="bg-neutral-800 text-white p-2 rounded-lg border border-neutral-700 outline-none cursor-pointer hover:border-blue-500 transition text-sm">
              <option value="2023">2023</option><option value="2024">2024</option><option value="2025">2025</option>
            </select>
            <button onClick={fetchReporte} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold transition flex items-center justify-center">↻</button>
          </div>
        </div>

        {loading && <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>}
        {error && !loading && <div className="bg-red-900/20 border border-red-500/50 text-red-200 p-6 rounded-xl text-center">{error}</div>}

        {!loading && !error && data && (
          <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 animate-fade-in">
              <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10"><svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
                <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-1">Total Ingresos (Filtrado)</p>
                <p className="text-3xl font-black text-green-400">{formatCLP(totalIngresos)}</p>
              </div>
              
              <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
                <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-1">Transacciones</p>
                <p className="text-3xl font-black text-white">{movimientosProcesados.length}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 h-[400px] flex flex-col">
                    <h3 className="font-bold text-white mb-4 text-sm uppercase flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg>
                        Tendencia Diaria
                    </h3>
                    <div className="flex-1 w-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorMonto" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="dia" hide />
                                <Tooltip contentStyle={{backgroundColor: '#171717', border:'1px solid #333', borderRadius:'8px', color:'#fff'}} formatter={(val)=>formatCLP(val)} labelStyle={{color:'#aaa'}} />
                                <Area type="monotone" dataKey="monto" stroke="#3B82F6" fillOpacity={1} fill="url(#colorMonto)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="flex flex-col gap-6 h-[400px]">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden flex-1 flex flex-col">
                        <div className="p-3 border-b border-neutral-800 bg-neutral-900/50"><h3 className="font-bold text-white text-xs flex items-center gap-2"><span className="text-yellow-500">★</span> Productos Más Vendidos</h3></div>
                        <div className="overflow-y-auto custom-scrollbar flex-1 p-2">
                            {data.stats_productos?.top?.length > 0 ? (
                                <table className="w-full text-xs">
                                    <tbody className="divide-y divide-neutral-800">
                                        {data.stats_productos.top.slice(0, 5).map((p, i) => (
                                            <tr key={i} onClick={() => handleItemClick(p.producto__id)} className="cursor-pointer hover:bg-neutral-800 transition">
                                                <td className="py-2 px-2 text-white">{p.producto__nombre}</td>
                                                <td className="py-2 px-2 text-right font-bold text-green-400">{p.total_vendido}</td>
                                                <td className="py-2 px-2 text-right text-neutral-500">{formatCLP(p.total_ingresos)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : <p className="text-center text-neutral-500 text-xs mt-4">Sin datos.</p>}
                        </div>
                    </div>
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden flex-1 flex flex-col">
                        <div className="p-3 border-b border-neutral-800 bg-neutral-900/50"><h3 className="font-bold text-white text-xs flex items-center gap-2"><span className="text-red-400">▼</span> Menos Vendidos</h3></div>
                        <div className="overflow-y-auto custom-scrollbar flex-1 p-2">
                            {data.stats_productos?.bottom?.length > 0 ? (
                                <table className="w-full text-xs">
                                    <tbody className="divide-y divide-neutral-800">
                                        {data.stats_productos.bottom.slice(0, 5).map((p, i) => (
                                            <tr key={i} onClick={() => handleItemClick(p.producto__id)} className="cursor-pointer hover:bg-neutral-800 transition">
                                                <td className="py-2 px-2 text-neutral-300">{p.producto__nombre}</td>
                                                <td className="py-2 px-2 text-right font-bold text-orange-400">{p.total_vendido}</td>
                                                <td className="py-2 px-2 text-right text-neutral-500">{formatCLP(p.total_ingresos)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : <p className="text-center text-neutral-500 text-xs mt-4">Sin datos.</p>}
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl animate-fade-in flex flex-col">
              <div className="p-5 border-b border-neutral-800 flex flex-col lg:flex-row justify-between items-center bg-neutral-900 gap-4">
                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="bg-neutral-950 border border-neutral-700 text-white text-xs rounded px-2 py-2 outline-none focus:border-blue-500 cursor-pointer">
                        <option value={10}>10 filas</option><option value={20}>20 filas</option><option value={50}>50 filas</option>
                    </select>
                    
                    <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1">
                        <span className="text-xs text-neutral-500">Desde:</span>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent text-white text-xs outline-none [&::-webkit-calendar-picker-indicator]:invert" />
                    </div>
                    <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1">
                        <span className="text-xs text-neutral-500">Hasta:</span>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent text-white text-xs outline-none [&::-webkit-calendar-picker-indicator]:invert" />
                    </div>
                    <div className="relative w-full md:w-48">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-4 w-4 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div>
                        <input type="text" className="bg-neutral-950 text-white w-full pl-9 pr-4 py-2 rounded-lg border border-neutral-700 focus:border-blue-500 focus:outline-none text-sm" placeholder="Buscar producto, usuario..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>
                <div className="flex gap-2 w-full lg:w-auto justify-end">
                  <button onClick={handleResetFilters} className="text-xs font-bold bg-neutral-800 hover:bg-red-900/30 text-red-400 border border-red-900 px-4 py-2 rounded-lg transition flex items-center gap-2" title="Limpiar todos los filtros">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                  <button onClick={generateCSV} className="text-xs font-bold bg-neutral-800 hover:bg-green-900/30 text-green-400 border border-green-900 px-4 py-2 rounded-lg transition flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>Exportar
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-950 text-neutral-400 uppercase text-xs border-b border-neutral-800">
                    <tr>
                      <Th label="Fecha / ID" sortKey="fecha" />
                      <Th label="Usuario" sortKey="usuario_nombre" />
                      <Th label="Concepto" sortKey="producto_nombre" />
                      <Th label="Categ." sortKey="categoria" align="center" />
                      <Th label="Cant." sortKey="cantidad_items" align="center" />
                      <Th label="Monto" sortKey="monto" align="right" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800 text-neutral-300">
                    {currentItems.length === 0 ? (
                      <tr><td colSpan="6" className="p-8 text-center text-neutral-500">No se encontraron movimientos con estos filtros.</td></tr>
                    ) : (
                      currentItems.map((m, i) => (
                        <tr key={i} className="hover:bg-neutral-800/30 transition">
                          <td className="p-4">
                            <div className="font-mono text-xs text-neutral-400">{formatFechaVisual(m.fecha)}</div>
                            <div className="text-[10px] text-neutral-600">#{m.id}</div>
                          </td>
                          <td className="p-4 font-medium text-white">{m.usuario_nombre || <span className="text-neutral-600">--</span>}</td>
                          <td className="p-4">
                             <div className="text-white font-medium">{m.producto_nombre || m.descripcion}</div>
                             {m.producto_nombre && m.producto_nombre !== m.descripcion && <div className="text-xs text-neutral-500 truncate max-w-[200px]">{m.descripcion}</div>}
                          </td>
                          <td className="p-4 text-center">
                              <span className={`px-2 py-1 rounded text-[10px] font-bold ${m.categoria === 'Producto' ? 'bg-purple-900/20 text-purple-400 border border-purple-900' : 'bg-orange-900/20 text-orange-400 border border-orange-900'}`}>
                                  {m.categoria}
                              </span>
                          </td>
                          <td className="p-4 text-center font-bold text-neutral-400">{m.cantidad_items || 1}</td>
                          <td className="p-4 text-right font-bold text-green-400">
                             +{formatCLP(m.monto)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-neutral-800 bg-neutral-900 gap-4">
                    <div className="text-xs text-neutral-500">Mostrando {movimientosProcesados.length === 0 ? 0 : indexOfFirstItem + 1} a {Math.min(indexOfLastItem, movimientosProcesados.length)} de {movimientosProcesados.length} resultados</div>
                    <PaginationControls totalPages={totalPages} currentPage={currentPage} paginate={paginate} />
              </div>
            </div>
          </>
        )}

        {showModal && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowModal(false)}>
                <div className="bg-neutral-900 border border-neutral-800 w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
                    <div className="p-6 border-b border-neutral-800 flex justify-between items-center bg-neutral-950">
                        <div>
                            <h2 className="text-xl font-black text-white">{modalLoading ? "Cargando..." : selectedItem?.nombre}</h2>
                            <p className="text-neutral-500 text-sm">Histórico de Ventas</p>
                        </div>
                        <button onClick={() => setShowModal(false)} className="bg-neutral-800 hover:bg-neutral-700 text-white p-2 rounded-full transition">✕</button>
                    </div>
                    <div className="p-6 h-[400px]">
                        {modalLoading ? (
                            <div className="h-full flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>
                        ) : selectedItem?.historial?.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={selectedItem.historial}>
                                    <defs>
                                        <linearGradient id="colorModal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                    <XAxis dataKey="fecha" stroke="#666" style={{fontSize: '12px'}} />
                                    <YAxis stroke="#666" style={{fontSize: '12px'}} tickFormatter={(val) => `$${val}`} />
                                    <Tooltip contentStyle={{backgroundColor: '#171717', border:'1px solid #333'}} formatter={(val) => formatCLP(val)} />
                                    <Area type="monotone" dataKey="monto" stroke="#8B5CF6" fill="url(#colorModal)" strokeWidth={3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-neutral-500">
                                <p>No hay datos históricos.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )}
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #333; border-radius: 4px; }
        .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
}

export default ReportesFinancieros;
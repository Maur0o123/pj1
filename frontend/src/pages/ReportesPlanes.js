import React, { useState, useEffect, useCallback, useMemo } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const formatCLP = (value) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(value);

const formatFecha = (fechaString) => {
  if (!fechaString) return "-";
  const fechaSolo = fechaString.split('T')[0];
  const [anio, mes, dia] = fechaSolo.split('-'); 
  return `${dia}/${mes}/${anio}`;
};

const meses = [
  { id: 1, nombre: "Enero" }, { id: 2, nombre: "Febrero" }, { id: 3, nombre: "Marzo" },
  { id: 4, nombre: "Abril" }, { id: 5, nombre: "Mayo" }, { id: 6, nombre: "Junio" },
  { id: 7, nombre: "Julio" }, { id: 8, nombre: "Agosto" }, { id: 9, nombre: "Septiembre" },
  { id: 10, nombre: "Octubre" }, { id: 11, nombre: "Noviembre" }, { id: 12, nombre: "Diciembre" }
];

const processHistorialConCeros = (historialRaw) => {
  if (!historialRaw || historialRaw.length === 0) return [];

  const filledData = [];
  const today = new Date();

  for (let i = 11; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const keyFecha = `${year}-${month}`;

    const datoExistente = historialRaw.find(h => h.fecha.startsWith(keyFecha));

    filledData.push({
      fecha: keyFecha, 
      monto: datoExistente ? datoExistente.monto : 0
    });
  }
  return filledData;
};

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

function ReportesPlanes() {
  const { authToken } = useAuth();
  
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(new Date().getFullYear());
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("TODOS");
  const [dateFilterType, setDateFilterType] = useState("fecha"); 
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
    setFilterStatus("TODOS");   
    setStartDate("");           
    setEndDate("");             
    setDateFilterType("fecha"); 
    setCurrentPage(1);          
    toast.success("Filtros limpiados");
  };

  const handleItemClick = async (id) => {
      setModalLoading(true);
      setShowModal(true);
      setSelectedItem(null);

      try {
          const res = await fetch(`${API_URL}/analisis-detalle/?tipo=plan&id=${id}`, {
              headers: { Authorization: `Bearer ${authToken}` }
          });
          if (res.ok) setSelectedItem(await res.json());
          else { setShowModal(false); toast.error("Error al cargar detalle"); }
      } catch (error) { setShowModal(false); } 
      finally { setModalLoading(false); }
  };

  const handleSort = (key) => {
    let direction = 'asc'; 
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'asc') direction = 'desc'; 
      else if (sortConfig.direction === 'desc') direction = null; 
    }
    setSortConfig({ key, direction });
  };

  const movimientosProcesados = useMemo(() => {
    if (!data?.movimientos) return [];

    let procesados = data.movimientos.filter((m) => {
      if (m.categoria !== 'Plan') return false; 
      
      if (filterStatus !== "TODOS") {
          const estadoItem = m.estado_suscripcion === "Activo" ? "ACTIVO" : "INACTIVO";
          if (filterStatus !== estadoItem) return false;
      }

      if (startDate || endDate) {
          const fechaCompararRaw = dateFilterType === 'fecha' ? m.fecha : m.vencimiento;
          
          if (!fechaCompararRaw) return false; 
          
          const fechaComp = fechaCompararRaw.split('T')[0]; 
          
          if (startDate && fechaComp < startDate) return false;
          if (endDate && fechaComp > endDate) return false;
      }

      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const fechaInicio = formatFecha(m.fecha);
      const fechaFin = formatFecha(m.vencimiento);
      const estado = m.estado_suscripcion ? m.estado_suscripcion.toLowerCase() : "";
      
      return (
        m.descripcion?.toLowerCase().includes(term) ||
        m.usuario_nombre?.toLowerCase().includes(term) ||
        m.producto_nombre?.toLowerCase().includes(term) ||
        m.id?.toString().includes(term) ||
        estado.includes(term) ||
        fechaInicio.includes(term) ||
        fechaFin.includes(term)
      );
    });

    if (sortConfig.key && sortConfig.direction) {
      procesados.sort((a, b) => {
        let valA = a[sortConfig.key] || "";
        let valB = b[sortConfig.key] || "";
        if (sortConfig.key === 'monto') {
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
  }, [data, searchTerm, sortConfig, filterStatus, startDate, endDate, dateFilterType]);

  const totalPlanes = useMemo(() => movimientosProcesados.reduce((acc, curr) => acc + curr.monto, 0), [movimientosProcesados]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = movimientosProcesados.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(movimientosProcesados.length / itemsPerPage);
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  useEffect(() => { setCurrentPage(1); }, [searchTerm, filterStatus, itemsPerPage, mes, anio, startDate, endDate, dateFilterType]);

  const generateCSV = (datosParaExportar, sufijoNombre) => {
    if (!datosParaExportar || datosParaExportar.length === 0) return toast.error(`No hay datos`);
    const headers = ["ID", "Fecha Inicio", "Usuario", "Plan", "Estado", "Vencimiento", "Monto"];
    const rows = datosParaExportar.map(m => {
      const clean = (text) => text ? String(text).replace(/;/g, ",").replace(/[\r\n]+/g, " ") : "";
      return [m.id, formatFecha(m.fecha), clean(m.usuario_nombre || "Anónimo"), clean(m.producto_nombre || ""), m.estado_suscripcion || "N/A", formatFecha(m.vencimiento), m.monto];
    });
    const csvContent = [headers.join(";"), ...rows.map(row => row.join(";"))].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Reporte_${sufijoNombre}_${mes}_${anio}.csv`;
    link.click();
  };

  const exportarPlanes = () => generateCSV(movimientosProcesados, "Suscripciones_Planes");

  const SortIcon = ({ columnKey }) => {
    if (sortConfig.key !== columnKey || !sortConfig.direction) return <span className="text-neutral-600 ml-1 opacity-50 text-[10px]">▲▼</span>;
    return <span className="text-blue-400 ml-1">{sortConfig.direction === 'asc' ? '▲' : '▼'}</span>;
  };

  const Th = ({ label, sortKey, align = "left" }) => (
    <th className={`p-4 cursor-pointer hover:bg-neutral-900 transition select-none text-${align}`} onClick={() => handleSort(sortKey)} title="Click para ordenar">
      <div className={`flex items-center gap-1 ${align === "right" ? "justify-end" : "justify-start"}`}>{label} <SortIcon columnKey={sortKey} /></div>
    </th>
  );

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Reporte de Planes</h1>
            <p className="text-neutral-400">Detalle de suscripciones y renovaciones de planes.</p>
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
              <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
                <p className="text-neutral-500 text-xs font-bold uppercase">Ingresos por Planes (Filtrado)</p>
                <p className="text-2xl font-black text-blue-400 mt-1">{formatCLP(totalPlanes)}</p>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex items-center justify-between">
                <div>
                    <p className="text-neutral-500 text-xs font-bold uppercase">Suscripciones Visibles</p>
                    <p className="text-2xl font-black text-white mt-1">{movimientosProcesados.length}</p>
                </div>
                 <div className="h-10 w-10 bg-blue-900/20 rounded-full flex items-center justify-center text-blue-400">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                 </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 animate-fade-in">
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-lg">
                <div className="p-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-900/50"><h3 className="font-bold text-white text-sm flex items-center gap-2"><span className="text-yellow-500">★</span> Planes Más Populares</h3></div>
                <div className="p-4">
                  {data.stats_planes?.top?.length > 0 ? (
                    <table className="w-full text-xs text-left">
                      <thead className="text-neutral-500 font-bold uppercase border-b border-neutral-800"><tr><th className="pb-2">Plan</th><th className="pb-2 text-right">Cant.</th><th className="pb-2 text-right">Ingreso</th></tr></thead>
                      <tbody className="divide-y divide-neutral-800">
                        {data.stats_planes.top.map((p, i) => (
                          <tr key={i} onClick={() => handleItemClick(p.plan__id)} className="cursor-pointer hover:bg-neutral-800 transition">
                            <td className="py-2 text-white font-medium">{p.plan__nombre}</td><td className="py-2 text-right text-blue-400 font-bold">{p.total_vendido}</td><td className="py-2 text-right text-neutral-400">{formatCLP(p.total_ingresos)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : <p className="text-center text-neutral-500 text-xs py-4">No hay datos.</p>}
                </div>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-lg">
                <div className="p-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-900/50"><h3 className="font-bold text-white text-sm flex items-center gap-2"><span className="text-orange-400">▼</span> Menos Solicitados</h3></div>
                <div className="p-4">
                  {data.stats_planes?.bottom?.length > 0 ? (
                    <table className="w-full text-xs text-left">
                      <thead className="text-neutral-500 font-bold uppercase border-b border-neutral-800"><tr><th className="pb-2">Plan</th><th className="pb-2 text-right">Cant.</th><th className="pb-2 text-right">Ingreso</th></tr></thead>
                      <tbody className="divide-y divide-neutral-800">
                        {data.stats_planes.bottom.map((p, i) => (
                          <tr key={i} onClick={() => handleItemClick(p.plan__id)} className="cursor-pointer hover:bg-neutral-800 transition">
                            <td className="py-2 text-neutral-300">{p.plan__nombre}</td><td className="py-2 text-right text-orange-400 font-bold">{p.total_vendido}</td><td className="py-2 text-right text-neutral-500">{formatCLP(p.total_ingresos)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : <p className="text-center text-neutral-500 text-xs py-4">No hay datos.</p>}
                </div>
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl animate-fade-in flex flex-col">
              
              <div className="p-5 border-b border-neutral-800 flex flex-col gap-4 bg-neutral-900">
                <div className="w-full">
                    <div className="relative w-full max-w-lg">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-4 w-4 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div>
                        <input type="text" className="bg-neutral-950 text-white w-full pl-9 pr-4 py-2 rounded-lg border border-neutral-700 focus:border-blue-500 focus:outline-none text-sm" placeholder="Usuario, plan, estado..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>

                <div className="flex flex-col xl:flex-row justify-between items-center gap-4">
                    <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                        <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="bg-neutral-950 border border-neutral-700 text-white text-xs rounded px-2 py-2 outline-none focus:border-blue-500 cursor-pointer">
                            <option value={10}>10 filas</option><option value={20}>20 filas</option><option value={50}>50 filas</option>
                        </select>

                        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }} className="bg-neutral-950 border border-neutral-700 text-white text-xs rounded px-2 py-2 outline-none focus:border-blue-500 cursor-pointer font-bold">
                            <option value="TODOS">Todos los Estados</option><option value="ACTIVO">Solo Activos</option><option value="INACTIVO">Inactivos / Vencidos</option>
                        </select>

                        <select value={dateFilterType} onChange={(e) => setDateFilterType(e.target.value)} className="bg-neutral-950 border border-neutral-700 text-white text-xs rounded px-2 py-2 outline-none focus:border-blue-500 cursor-pointer font-bold">
                            <option value="fecha">Fecha Compra</option>
                            <option value="vencimiento">Fecha Vence</option>
                        </select>

                        <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1">
                            <span className="text-xs text-neutral-500">Del:</span>
                            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent text-white text-xs outline-none [&::-webkit-calendar-picker-indicator]:invert" />
                        </div>

                        <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1">
                            <span className="text-xs text-neutral-500">Al:</span>
                            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent text-white text-xs outline-none [&::-webkit-calendar-picker-indicator]:invert" />
                        </div>
                    </div>
                    
                    <div className="flex gap-2 w-full xl:w-auto justify-end">
                        <button onClick={handleResetFilters} className="text-xs font-bold bg-neutral-800 hover:bg-red-900/30 text-red-400 border border-red-900 px-4 py-2 rounded-lg transition flex items-center gap-2" title="Limpiar todos los filtros">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>Limpiar
                        </button>

                        <button onClick={exportarPlanes} className="text-xs font-bold bg-neutral-800 hover:bg-blue-900/30 text-blue-400 border border-blue-900 px-4 py-2 rounded-lg transition flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>Exportar
                        </button>
                    </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-950 text-neutral-400 uppercase text-xs border-b border-neutral-800">
                    <tr>
                      <Th label="Fecha Compra" sortKey="fecha" />
                      <Th label="Usuario" sortKey="usuario_nombre" />
                      <Th label="Plan" sortKey="producto_nombre" />
                      <Th label="Estado" sortKey="estado_suscripcion" />
                      <Th label="Vence" sortKey="vencimiento" />
                      <Th label="Monto" sortKey="monto" align="right" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800 text-neutral-300">
                    {currentItems.length === 0 ? (
                      <tr><td colSpan="6" className="p-8 text-center text-neutral-500">No hay planes vendidos con estos filtros.</td></tr>
                    ) : (
                      currentItems.map((m, i) => (
                        <tr key={i} className="hover:bg-neutral-800/30 transition">
                          <td className="p-4">
                            <div className="font-mono text-xs text-neutral-400">{formatFecha(m.fecha)}</div>
                            <div className="text-[10px] text-neutral-600">#{m.id}</div>
                          </td>
                          <td className="p-4 font-medium text-white">{m.usuario_nombre || <span className="text-neutral-600">--</span>}</td>
                          <td className="p-4"><div className="text-white font-medium">{m.producto_nombre}</div></td>
                          <td className="p-4">
                             {m.estado_suscripcion === "Activo" ? (
                                <span className="bg-green-900/20 text-green-400 border border-green-900 px-2 py-1 rounded text-[10px] font-bold uppercase">Activo</span>
                             ) : (
                                <span className="bg-neutral-800 text-neutral-400 border border-neutral-700 px-2 py-1 rounded text-[10px] font-bold uppercase">Inactivo</span>
                             )}
                          </td>
                          <td className="p-4 text-xs font-mono text-neutral-400">
                             {m.vencimiento ? (
                                <span className={m.estado_suscripcion === 'Activo' ? 'text-green-300' : 'text-neutral-500'}>{formatFecha(m.vencimiento)}</span>
                             ) : <span>-</span>}
                          </td>
                          <td className={`p-4 text-right font-bold text-blue-400`}>{formatCLP(m.monto)}</td>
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
                            <p className="text-neutral-500 text-sm">Historial de Suscripciones</p>
                        </div>
                        <button onClick={() => setShowModal(false)} className="bg-neutral-800 hover:bg-neutral-700 text-white p-2 rounded-full transition">✕</button>
                    </div>
                    <div className="p-6 h-[400px]">
                        {modalLoading ? (
                            <div className="h-full flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div>
                        ) : selectedItem?.historial?.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={processHistorialConCeros(selectedItem.historial)}>
                                    <defs>
                                        <linearGradient id="colorModalPlan" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                    <XAxis 
                                        dataKey="fecha" 
                                        stroke="#666" 
                                        style={{fontSize: '10px'}} 
                                        tickFormatter={(str) => str.substring(5)} 
                                    />
                                    <YAxis stroke="#666" style={{fontSize: '12px'}} tickFormatter={(val) => `$${val}`} />
                                    <Tooltip contentStyle={{backgroundColor: '#171717', border:'1px solid #333'}} formatter={(val) => formatCLP(val)} />
                                    <Area type="monotone" dataKey="monto" stroke="#3B82F6" fill="url(#colorModalPlan)" strokeWidth={3} animationDuration={1000} />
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

export default ReportesPlanes;
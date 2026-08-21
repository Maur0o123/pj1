import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';

const formatCLP = (value) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(value);

const formatFechaVisual = (fechaString) => {
  if (!fechaString) return "-";
  const date = new Date(fechaString);
  const userTimezoneOffset = date.getTimezoneOffset() * 60000;
  const adjustedDate = new Date(date.getTime() + userTimezoneOffset);
  return adjustedDate.toLocaleDateString("es-CL");
};

const getFileUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://127.0.0.1:8000"; 
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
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
        <button 
          onClick={() => paginate(currentPage - 1)} 
          disabled={currentPage === 1} 
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition border border-neutral-700"
        >
          &lt;
        </button>
        
        {getPageNumbers().map((number, idx) => (
            number === '...' ? (
                <span key={idx} className="px-2 text-neutral-600 text-xs">...</span>
            ) : (
                <button 
                    key={idx} 
                    onClick={() => paginate(number)} 
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition ${currentPage === number ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white border border-neutral-700'}`}
                >
                    {number}
                </button>
            )
        ))}
  
        <button 
          onClick={() => paginate(currentPage + 1)} 
          disabled={currentPage === totalPages} 
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition border border-neutral-700"
        >
          &gt;
        </button>
      </div>
    );
};

function GestionGastos() {
  const { authToken } = useAuth();
  
  const [gastos, setGastos] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [isEditing, setIsEditing] = useState(false); 
  const fileInputRef = useRef(null);

  const [filterText, setFilterText] = useState("");
  const [filterType, setFilterType] = useState("TODOS");
  const [filterDateStart, setFilterDateStart] = useState("");
  const [filterDateEnd, setFilterDateEnd] = useState("");
  
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10); 

  const [formData, setFormData] = useState({
    id: null, descripcion: "", monto: "", tipo: "VARIABLE",
    fecha: new Date().toISOString().split('T')[0], comprobante: null
  });

  const fetchGastos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/gastos/`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setGastos(Array.isArray(data) ? data : data.results || []);
      } else {
        toast.error("Error al cargar gastos");
      }
    } catch (error) { console.error(error); toast.error("Error de conexión"); } 
    finally { setLoading(false); }
  }, [authToken]);

  useEffect(() => { fetchGastos(); }, [fetchGastos]);

  const gastosProcesados = useMemo(() => {
    if (!gastos) return [];
    
    let procesados = gastos.filter((g) => {
      // MODIFICADO: Busca en descripción O en tipo
      const term = filterText.toLowerCase();
      const matchesText = g.descripcion?.toLowerCase().includes(term) || g.tipo?.toLowerCase().includes(term);
      
      const matchesType = filterType === "TODOS" || g.tipo === filterType;
      
      let matchesDate = true;
      const gastoDate = new Date(g.fecha);
      if (filterDateStart) {
          const startDate = new Date(filterDateStart);
          if (gastoDate < startDate) matchesDate = false;
      }
      if (filterDateEnd && matchesDate) {
          const endDate = new Date(filterDateEnd);
          if (gastoDate > endDate) matchesDate = false;
      }
      return matchesText && matchesType && matchesDate;
    });

    if (sortConfig.key) {
      procesados.sort((a, b) => {
        let valA = a[sortConfig.key] || "";
        let valB = b[sortConfig.key] || "";
        
        if (sortConfig.key === 'monto' || sortConfig.key === 'id') {
          valA = Number(valA);
          valB = Number(valB);
        } else if (sortConfig.key === 'fecha') {
            valA = new Date(valA);
            valB = new Date(valB);
        } else {
          valA = valA.toString().toLowerCase();
          valB = valB.toString().toLowerCase();
        }

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return procesados;
  }, [gastos, filterText, filterType, filterDateStart, filterDateEnd, sortConfig]);

  const totalFiltrado = useMemo(() => gastosProcesados.reduce((acc, curr) => acc + Number(curr.monto), 0), [gastosProcesados]);
  
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = gastosProcesados.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(gastosProcesados.length / itemsPerPage);
  
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  useEffect(() => { setCurrentPage(1); }, [filterText, filterType, filterDateStart, filterDateEnd, itemsPerPage]);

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

  const clearFilters = () => {
      setFilterText(""); setFilterType("TODOS"); setFilterDateStart(""); setFilterDateEnd("");
      toast.success("Filtros limpiados");
  };

  const exportToCSV = () => {
      if (gastosProcesados.length === 0) return toast.error("No hay datos");
      const headers = ["ID", "Fecha", "Descripción", "Tipo", "Monto"];
      const rows = gastosProcesados.map(g => [g.id, g.fecha, `"${g.descripcion.replace(/"/g, '""')}"`, g.tipo, g.monto]);
      const csvContent = [headers.join(";"), ...rows.map(r => r.join(";"))].join("\r\n");
      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Gastos_${new Date().toISOString().slice(0,10)}.csv`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const handleOpenCreate = () => {
    setFormData({ id: null, descripcion: "", monto: "", tipo: "VARIABLE", fecha: new Date().toISOString().split('T')[0], comprobante: null });
    setIsEditing(false); setShowModal(true);
  };

  const handleRowClick = (gasto) => {
    setFormData({ id: gasto.id, descripcion: gasto.descripcion, monto: gasto.monto, tipo: gasto.tipo, fecha: gasto.fecha, comprobante: null });
    setIsEditing(true); setShowModal(true);
  };

  const handleChangeInput = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) setFormData({ ...formData, comprobante: e.target.files[0] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setProcesando(true);
    try {
      const url = isEditing ? `${API_URL}/gastos/${formData.id}/` : `${API_URL}/gastos/`;
      const method = isEditing ? "PATCH" : "POST";
      const dataToSend = new FormData();
      dataToSend.append("descripcion", formData.descripcion);
      dataToSend.append("monto", formData.monto);
      dataToSend.append("tipo", formData.tipo);
      dataToSend.append("fecha", formData.fecha);
      if (formData.comprobante instanceof File) dataToSend.append("comprobante", formData.comprobante);

      const res = await fetch(url, { method, headers: { "Authorization": `Bearer ${authToken}` }, body: dataToSend });
      if (res.ok) {
        toast.success(isEditing ? "Actualizado" : "Registrado");
        setShowModal(false); fetchGastos();
      } else { toast.error("Error al guardar"); }
    } catch (error) { toast.error("Error de conexión"); } 
    finally { setProcesando(false); }
  };

  const handleEliminar = async () => {
    if (!window.confirm("¿Eliminar gasto?")) return;
    setProcesando(true);
    try {
      const res = await fetch(`${API_URL}/gastos/${formData.id}/`, { method: "DELETE", headers: { Authorization: `Bearer ${authToken}` } });
      if (res.ok || res.status === 204) {
        toast.success("Eliminado"); setShowModal(false); fetchGastos();
      } else { toast.error("Error al eliminar"); }
    } catch (error) { toast.error("Error"); } 
    finally { setProcesando(false); }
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
      <div className="max-w-6xl mx-auto">
        
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Gestión de Egresos</h1>
            <p className="text-neutral-400">Control centralizado de gastos operativos.</p>
          </div>
          <div className="flex gap-3">
              <button onClick={exportToCSV} className="bg-neutral-800 hover:bg-neutral-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition border border-neutral-700 text-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Exportar CSV
              </button>
              <button onClick={handleOpenCreate} className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-lg transition shadow-lg flex items-center gap-2 text-sm">
                  <span className="text-lg leading-none">+</span> Nuevo Gasto
              </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
           <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
             </div>
             <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-1">Total Egresos (Filtrado)</p>
             <p className="text-3xl font-black text-red-400">▼ -{formatCLP(totalFiltrado)}</p>
           </div>
           <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex items-center justify-between">
             <div>
                <div className="flex items-center gap-2 mb-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">Registros Encontrados</p>
                </div>
                <p className="text-3xl font-black text-white">{gastosProcesados.length}</p>
             </div>
           </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 mb-6 shadow-lg">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-wide">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                    Filtros
                </h3>
            </div>
            
            <div className="flex flex-col xl:flex-row gap-4">
                {/* Buscador y Tipo */}
                <div className="flex flex-col sm:flex-row gap-4 flex-grow">
                    <div className="relative flex-grow">
                        <input 
                            type="text" 
                            placeholder="Buscar por descripción o tipo..." 
                            className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2.5 pl-4 text-sm text-white focus:border-blue-500 outline-none transition" 
                            value={filterText} 
                            onChange={(e) => setFilterText(e.target.value)} 
                        />
                    </div>
                    <select 
                        className="bg-neutral-950 border border-neutral-700 rounded-lg p-2.5 text-sm text-white focus:border-blue-500 outline-none transition cursor-pointer sm:w-48" 
                        value={filterType} 
                        onChange={(e) => setFilterType(e.target.value)}
                    >
                        <option value="TODOS">Todos los Tipos</option>
                        <option value="VARIABLE">Variable</option>
                        <option value="FIJO">Fijo</option>
                        <option value="NOMINA">Nómina</option>
                    </select>
                </div>

                {/* Fechas y Botón Limpiar */}
                <div className="flex flex-col sm:flex-row gap-4 items-end sm:items-center">
                    <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg p-1.5 px-3 w-full sm:w-auto">
                        <span className="text-xs text-neutral-500">Desde:</span>
                        <input 
                            type="date" 
                            className="bg-transparent text-sm text-white focus:outline-none transition [&::-webkit-calendar-picker-indicator]:invert" 
                            value={filterDateStart} 
                            onChange={(e) => setFilterDateStart(e.target.value)} 
                        />
                    </div>
                    <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg p-1.5 px-3 w-full sm:w-auto">
                        <span className="text-xs text-neutral-500">Hasta:</span>
                        <input 
                            type="date" 
                            className="bg-transparent text-sm text-white focus:outline-none transition [&::-webkit-calendar-picker-indicator]:invert" 
                            value={filterDateEnd} 
                            onChange={(e) => setFilterDateEnd(e.target.value)} 
                        />
                    </div>
                    <button 
                        onClick={clearFilters} 
                        className="bg-red-900/20 border border-red-900/50 hover:bg-red-900/40 text-red-400 p-2.5 rounded-lg transition flex items-center justify-center gap-2 min-w-[40px]" 
                        title="Limpiar filtros"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
           <div className="p-4 border-b border-neutral-800 bg-neutral-900/50 flex justify-between items-center">
              <span className="text-xs text-neutral-500 font-bold uppercase">Listado Detallado</span>
              
              <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-500">Filas por pág:</span>
                  <select 
                    value={itemsPerPage} 
                    onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                    className="bg-neutral-950 border border-neutral-700 text-white text-xs rounded px-2 py-1 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
              </div>
           </div>

           <div className="overflow-x-auto">
             <table className="w-full text-left text-sm">
               <thead className="bg-neutral-950 text-neutral-400 uppercase text-xs border-b border-neutral-800">
                 <tr>
                   <Th label="Fecha" sortKey="fecha" />
                   <Th label="Descripción" sortKey="descripcion" />
                   <Th label="Tipo" sortKey="tipo" />
                   <th className="p-4 text-center">Doc</th>
                   <Th label="Monto" sortKey="monto" align="right" />
                 </tr>
               </thead>
               <tbody className="divide-y divide-neutral-800 text-neutral-300">
                 {loading ? (
                   <tr><td colSpan="5" className="p-8 text-center text-neutral-500 animate-pulse">Cargando datos...</td></tr>
                 ) : currentItems.length === 0 ? (
                   <tr><td colSpan="5" className="p-12 text-center text-neutral-500">No se encontraron registros.</td></tr>
                 ) : (
                   currentItems.map((g) => (
                     <tr key={g.id} onClick={() => handleRowClick(g)} className="group hover:bg-neutral-800 transition-all duration-150 cursor-pointer" title="Click para editar">
                       <td className="p-4 whitespace-nowrap text-xs font-mono text-neutral-400">{formatFechaVisual(g.fecha)}</td>
                       <td className="p-4 font-medium text-white group-hover:text-blue-400 transition-colors">{g.descripcion}</td>
                       <td className="p-4">
                         <span className={`px-2 py-1 rounded text-[10px] font-bold border ${g.tipo === 'FIJO' ? 'bg-blue-900/20 text-blue-400 border-blue-800' : g.tipo === 'NOMINA' ? 'bg-purple-900/20 text-purple-400 border-purple-800' : 'bg-orange-900/20 text-orange-400 border-orange-800'}`}>
                           {g.tipo}
                         </span>
                       </td>
                       <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                         {g.comprobante ? (
                           <a href={getFileUrl(g.comprobante)} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 text-xs font-bold underline bg-blue-900/10 px-2 py-1 rounded hover:bg-blue-900/30 transition">Ver</a>
                         ) : <span className="text-neutral-600 text-xs">-</span>}
                       </td>
                       <td className="p-4 text-right font-bold text-red-400 group-hover:text-red-300">-{formatCLP(g.monto)}</td>
                     </tr>
                   ))
                 )}
               </tbody>
             </table>
           </div>
           
           <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-neutral-800 bg-neutral-900">
                <div className="text-xs text-neutral-500 mb-2 sm:mb-0">
                    Mostrando {indexOfFirstItem + 1} a {Math.min(indexOfLastItem, gastosProcesados.length)} de {gastosProcesados.length} resultados
                </div>
                <PaginationControls totalPages={totalPages} currentPage={currentPage} paginate={paginate} />
           </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-neutral-800 flex justify-between items-center bg-neutral-950">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span className={`w-2 h-6 rounded-full ${isEditing ? 'bg-blue-500' : 'bg-green-500'}`}></span>
                {isEditing ? "Editar Gasto" : "Registrar Gasto"}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-neutral-500 hover:text-white transition bg-neutral-800 hover:bg-neutral-700 p-1 rounded-full">✕</button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1.5 uppercase">Fecha</label>
                <input type="date" name="fecha" value={formData.fecha} onChange={handleChangeInput} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none transition" required />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1.5 uppercase">Descripción</label>
                <input type="text" name="descripcion" value={formData.descripcion} onChange={handleChangeInput} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none transition" placeholder="Ej: Pago de Luz" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-500 mb-1.5 uppercase">Monto</label>
                  <input type="number" name="monto" value={formData.monto} onChange={handleChangeInput} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none transition" placeholder="0" min="1" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-500 mb-1.5 uppercase">Tipo</label>
                  <select name="tipo" value={formData.tipo} onChange={handleChangeInput} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none cursor-pointer">
                    <option value="VARIABLE">Variable</option>
                    <option value="FIJO">Fijo</option>
                    <option value="NOMINA">Nómina</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1.5 uppercase">{isEditing ? "Cambiar Documento (Opcional)" : "Adjuntar Documento"}</label>
                <div onClick={() => fileInputRef.current.click()} className={`w-full border border-dashed rounded-lg p-4 cursor-pointer flex flex-col items-center justify-center gap-2 transition ${formData.comprobante ? 'border-green-500 bg-green-900/10 text-green-400' : 'border-neutral-700 bg-neutral-950 text-neutral-400 hover:border-blue-500 hover:text-white'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                    <span className="text-xs font-bold truncate max-w-[200px]">{formData.comprobante instanceof File ? formData.comprobante.name : "Click para subir archivo"}</span>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
              </div>
              <div className="pt-4 flex flex-col gap-3">
                <div className="flex gap-3">
                    <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-white font-bold py-3 rounded-xl transition">Cancelar</button>
                    <button type="submit" disabled={procesando} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed">
                        {procesando ? "Guardando..." : (isEditing ? "Actualizar" : "Guardar")}
                    </button>
                </div>
                {isEditing && (
                    <button type="button" onClick={handleEliminar} disabled={procesando} className="w-full bg-red-900/20 hover:bg-red-900/40 text-red-400 border border-red-900/50 font-bold py-3 rounded-xl transition flex justify-center items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        Eliminar Registro
                    </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
}

export default GestionGastos;
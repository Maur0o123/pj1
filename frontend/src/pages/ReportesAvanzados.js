import React, { useState, useEffect, useCallback, useMemo } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';

const formatCLP = (value) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(value);

const formatDateUser = (isoDateString) => {
    if (!isoDateString) return "-";
    const [year, month, day] = isoDateString.split('-');
    return `${day}/${month}/${year}`;
};

const getProductoPrincipal = (m) => {
    if (m.producto_nombre) return m.producto_nombre;
    if (m.nombre_producto) return m.nombre_producto;
    if (m.producto && typeof m.producto === 'string') return m.producto;
    if (m.producto && m.producto.nombre) return m.producto.nombre;
    if (m.item) return m.item;
    
    return m.concepto || "Sin nombre";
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

function ReportesAvanzados() {
  const { authToken } = useAuth();
  
  const [filtros, setFiltros] = useState({
      start: "",
      end: "",
      tipo: 'todos'
  });

  const [reporte, setReporte] = useState({ movimientos: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });

  const fetchReporte = useCallback(async (filtrosOverride = null) => {
      setLoading(true);
      try {
          const filtrosUsados = filtrosOverride || filtros;
          const params = new URLSearchParams(filtrosUsados).toString();
          
          const res = await fetch(`${API_URL}/contadora/reportes-avanzados/?${params}`, {
              headers: { Authorization: `Bearer ${authToken}` }
          });
          if(res.ok) {
              const data = await res.json();
              setReporte({
                  movimientos: data.movimientos || [],
                  total: data.total || 0
              });
              setCurrentPage(1); 
          }
      } catch(e) { console.error(e); toast.error("Error cargando reporte"); }
      setLoading(false);
  }, [filtros, authToken]);

  useEffect(() => {
      fetchReporte();
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  const handleChange = (e) => {
      setFiltros({ ...filtros, [e.target.name]: e.target.value });
  };

  const handleResetFilters = () => {
      const emptyFilters = {
          start: "",
          end: "",
          tipo: 'todos'
      };
      setFiltros(emptyFilters);
      setSearchTerm("");
      setCurrentPage(1);
      fetchReporte(emptyFilters); 
      toast.success("Filtros limpiados");
  };

  const filteredData = useMemo(() => {
      if (!reporte.movimientos) return [];
      
      let data = reporte.movimientos.filter(m => {
          const mainName = getProductoPrincipal(m).toLowerCase();
          return (
            m.cliente.toLowerCase().includes(searchTerm.toLowerCase()) ||
            m.concepto.toLowerCase().includes(searchTerm.toLowerCase()) ||
            mainName.includes(searchTerm.toLowerCase()) ||
            m.tipo.toLowerCase().includes(searchTerm.toLowerCase())
          );
      });

      if (sortConfig.key) {
        data.sort((a, b) => {
            let valA = a[sortConfig.key] || "";
            let valB = b[sortConfig.key] || "";

            if (sortConfig.key === 'ingreso') {
                valA = Number(valA);
                valB = Number(valB);
            } else if (sortConfig.key === 'producto') {
                valA = getProductoPrincipal(a).toString().toLowerCase();
                valB = getProductoPrincipal(b).toString().toLowerCase();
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
  }, [reporte.movimientos, searchTerm, sortConfig]);

  const chartData = useMemo(() => {
      const groups = {};
      filteredData.forEach(m => {
          if (!groups[m.fecha]) groups[m.fecha] = 0;
          groups[m.fecha] += m.ingreso;
      });
      return Object.keys(groups).sort().map(date => ({
          fecha: date, 
          monto: groups[date]
      }));
  }, [filteredData]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  useEffect(() => { setCurrentPage(1); }, [searchTerm, itemsPerPage]);

  const kpiTotal = useMemo(() => filteredData.reduce((acc, curr) => acc + curr.ingreso, 0), [filteredData]);
  const kpiAvg = filteredData.length > 0 ? kpiTotal / filteredData.length : 0;

  const exportarCSV = () => {
      if(filteredData.length === 0) return toast.error("Sin datos para exportar");
      
      const headers = ["Fecha", "Tipo", "Producto", "Detalle", "Cliente", "Ingreso"];
      const rows = filteredData.map(m => {
          const mainName = getProductoPrincipal(m);
          return [
            formatDateUser(m.fecha), 
            m.tipo,
            `"${mainName.replace(/"/g, '""')}"`,
            `"${m.concepto.replace(/"/g, '""')}"`, 
            `"${m.cliente.replace(/"/g, '""')}"`,   
            m.ingreso 
          ];
      });

      const csvContent = [headers.join(";"), ...rows.map(r => r.join(";"))].join("\r\n");
      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Reporte_${filtros.tipo}_${filtros.start || 'inicio'}_${filtros.end || 'fin'}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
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
        
        <div className="flex flex-col mb-8 gap-1">
            <h1 className="text-3xl font-black mb-1">Reportes Avanzados</h1>
            <p className="text-neutral-400">Análisis detallado de flujos de ingreso.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-fade-in">
            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
                <p className="text-neutral-500 text-xs font-bold uppercase">Ingresos Totales</p>
                <p className="text-3xl font-black text-green-400 mt-1">{loading ? "..." : formatCLP(kpiTotal)}</p>
            </div>
            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
                <p className="text-neutral-500 text-xs font-bold uppercase">Transacciones</p>
                <p className="text-3xl font-black text-white mt-1">{loading ? "..." : filteredData.length}</p>
            </div>
            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
                <p className="text-neutral-500 text-xs font-bold uppercase">Pago Promedio</p>
                <p className="text-3xl font-black text-blue-400 mt-1">{loading ? "..." : formatCLP(kpiAvg)}</p>
            </div>
        </div>

        {!loading && chartData.length > 0 && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 mb-8 h-72 flex flex-col shadow-lg">
                <h3 className="text-sm font-bold text-white mb-4 uppercase flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg>
                    Evolución en el periodo seleccionado
                </h3>
                <div className="flex-1 w-full min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="colorIngreso" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="fecha" hide />
                            <Tooltip 
                                contentStyle={{backgroundColor: '#171717', border:'1px solid #333', borderRadius:'8px', color:'#fff'}} 
                                formatter={(val)=>formatCLP(val)} 
                                labelFormatter={(label) => formatDateUser(label)}
                                labelStyle={{color:'#aaa'}} 
                            />
                            <Area type="monotone" dataKey="monto" stroke="#10B981" fillOpacity={1} fill="url(#colorIngreso)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        )}

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl animate-fade-in flex flex-col">
            
            <div className="p-5 border-b border-neutral-800 flex flex-col xl:flex-row justify-between items-center bg-neutral-900 gap-4">
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    
                    <div className="relative w-full md:w-48 lg:w-64">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-4 w-4 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div>
                        <input type="text" className="bg-neutral-950 text-white w-full pl-9 pr-4 py-2 rounded-lg border border-neutral-700 focus:border-blue-500 focus:outline-none text-xs h-8" placeholder="Buscar cliente, concepto..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>

                    <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="bg-neutral-950 border border-neutral-700 text-white text-xs rounded px-2 py-2 outline-none focus:border-blue-500 cursor-pointer">
                        <option value={10}>10 filas</option><option value={25}>25 filas</option><option value={50}>50 filas</option>
                    </select>

                    <select name="tipo" value={filtros.tipo} onChange={handleChange} className="bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-xs font-bold text-white focus:border-blue-500 outline-none cursor-pointer">
                        <option value="todos">Todo</option>
                        <option value="planes">Planes</option>
                        <option value="productos">Productos</option>
                    </select>

                    <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1">
                        <span className="text-xs text-neutral-500">Desde:</span>
                        <input type="date" name="start" value={filtros.start} onChange={handleChange} className="bg-transparent text-white text-xs outline-none [&::-webkit-calendar-picker-indicator]:invert" />
                    </div>

                    <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1">
                        <span className="text-xs text-neutral-500">Hasta:</span>
                        <input type="date" name="end" value={filtros.end} onChange={handleChange} className="bg-transparent text-white text-xs outline-none [&::-webkit-calendar-picker-indicator]:invert" />
                    </div>

                    <button onClick={() => fetchReporte()} className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-1 px-4 rounded-lg transition text-xs h-8 shadow-lg shadow-blue-900/20">Generar</button>
                </div>

                <div className="flex gap-2 w-full xl:w-auto justify-end">
                    <button onClick={handleResetFilters} className="text-xs font-bold bg-neutral-800 hover:bg-red-900/30 text-red-400 border border-red-900 px-4 py-2 rounded-lg transition flex items-center gap-2 h-8">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> Limpiar
                    </button>
                    <button onClick={exportarCSV} className="text-xs font-bold bg-neutral-800 hover:bg-green-900/30 text-green-400 border border-green-900 px-4 py-2 rounded-lg transition flex items-center gap-2 h-8">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg> Exportar
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="h-64 flex items-center justify-center text-neutral-500 bg-neutral-900/50">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mr-3"></div>
                    Actualizando...
                </div>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-neutral-950 text-neutral-400 text-xs uppercase border-b border-neutral-800">
                                <tr>
                                    <Th label="Fecha" sortKey="fecha" />
                                    <Th label="Tipo" sortKey="tipo" />
                                    <Th label="Producto / Detalle" sortKey="producto" />
                                    <Th label="Cliente" sortKey="cliente" />
                                    <Th label="Ingreso" sortKey="ingreso" align="right" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-800 text-neutral-300">
                                {currentItems.length === 0 ? (
                                    <tr><td colSpan="5" className="p-8 text-center text-neutral-500">No se encontraron registros.</td></tr>
                                ) : (
                                    currentItems.map((m, i) => {
                                        const mainName = getProductoPrincipal(m);
                                        return (
                                            <tr key={i} className="hover:bg-neutral-800/30 transition">
                                                <td className="p-4 text-neutral-400 font-mono text-xs whitespace-nowrap">{formatDateUser(m.fecha)}</td>
                                                <td className="p-4"><span className={`px-2 py-1 rounded text-[10px] font-bold ${m.tipo === 'Plan' ? 'bg-purple-900/30 text-purple-400 border border-purple-900' : 'bg-blue-900/30 text-blue-400 border border-blue-900'}`}>{m.tipo}</span></td>
                                                <td className="p-4">
                                                    <div className="text-white font-medium">{mainName}</div>
                                                    
                                                    {m.concepto && m.concepto !== mainName && (
                                                        <div className="text-xs text-neutral-500 truncate max-w-[250px]">{m.concepto}</div>
                                                    )}
                                                </td>
                                                <td className="p-4 text-neutral-400">{m.cliente}</td>
                                                <td className="p-4 text-right font-bold text-green-400">{formatCLP(m.ingreso)}</td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-neutral-800 bg-neutral-900 gap-4">
                        <div className="text-xs text-neutral-500">Mostrando {filteredData.length === 0 ? 0 : indexOfFirstItem + 1} a {Math.min(indexOfLastItem, filteredData.length)} de {filteredData.length} resultados</div>
                        <PaginationControls totalPages={totalPages} currentPage={currentPage} paginate={paginate} />
                    </div>
                </>
            )}
        </div>
      </div>
      <style jsx>{`
        .animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
export default ReportesAvanzados;
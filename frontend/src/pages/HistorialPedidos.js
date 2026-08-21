import React, { useState, useEffect, useCallback } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';
import { Link } from "react-router-dom";

const formatFecha = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  return date.toLocaleDateString("es-CL", { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const formatCLP = (value) => {
  const cleanValue = (value || "0").toString().replace(/\D/g, "");
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

const getImageUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

function HistorialPedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const { authToken } = useAuth();

  const fetchPedidos = useCallback(async () => {
    if (!authToken) { setLoading(false); return; }
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/historial-pedidos/`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (response.ok) setPedidos(await response.json());
    } catch (error) { console.error("Error fetching pedidos:", error); }
    finally { setLoading(false); }
  }, [authToken]);

  useEffect(() => { fetchPedidos(); }, [fetchPedidos]);

  const handleDescargarBoleta = async (pedidoId) => {
    const loadingToast = toast.loading('Generando boleta...');
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/pedido/${pedidoId}/boleta/`, { headers: { 'Authorization': `Bearer ${authToken}` } });
      if (!response.ok) throw new Error('Error al descargar');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `boleta-pedido-${pedidoId}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url);
      toast.dismiss(loadingToast);
      toast.success('Boleta descargada');
    } catch (error) {
      toast.dismiss(loadingToast); toast.error("Error al generar PDF");
    }
  };

  if (loading) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Cargando historial...</div>;

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex flex-col items-center">
      <div className="w-full max-w-5xl">
        <div className="flex justify-between items-end mb-8 border-b border-neutral-800 pb-4">
            <h1 className="text-3xl font-bold text-left">Mis Pedidos</h1>
            <span className="text-xs text-neutral-500 uppercase font-bold tracking-wider">Historial de Compras</span>
        </div>
        
        {pedidos.length > 0 ? (
          <div className="space-y-8">
            {pedidos.map((pedido) => {
              const totalPagado = pedido.monto_total;
              const netoCalculado = Math.round(totalPagado / 1.19);
              const ivaCalculado = totalPagado - netoCalculado;

              return (
                <div key={pedido.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-lg transition hover:border-neutral-700">
                  <div className="bg-neutral-800/50 p-5 flex flex-wrap justify-between items-start md:items-center gap-6 border-b border-neutral-800">
                    <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm flex-1">
                      <div>
                        <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-0.5">Fecha</p>
                        <p className="text-white font-medium">{formatFecha(pedido.creado_en)}</p>
                      </div>
                      <div>
                         <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-0.5">Orden #</p>
                         <p className="text-neutral-400 font-mono text-xs bg-neutral-950 px-2 py-0.5 rounded border border-neutral-800">{pedido.orden_compra}</p>
                      </div>
                      <div className="flex flex-col">
                        <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-0.5">Resumen Pago</p>
                        <div className="flex items-baseline gap-2">
                             <span className="text-xs text-neutral-400">Neto: ${formatCLP(netoCalculado)}</span>
                             <span className="text-xs text-neutral-400">|</span>
                             <span className="text-xs text-neutral-400">IVA: ${formatCLP(ivaCalculado)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="text-right">
                             <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-0.5">Total Pagado</p>
                             <p className="text-blue-400 font-bold text-xl">${formatCLP(totalPagado)}</p>
                        </div>
                        <button onClick={() => handleDescargarBoleta(pedido.id)} className="bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold px-4 py-3 rounded-xl border border-neutral-700 transition flex items-center gap-2 shadow-sm hover:shadow-md h-full">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                          <span className="hidden sm:inline">Boleta</span>
                        </button>
                    </div>
                  </div>

                  <div className="divide-y divide-neutral-800 bg-neutral-900/30">
                    {pedido.items.map((item) => {
                      const precioPagado = item.precio_al_momento_compra;
                      const descuento = item.descuento_aplicado || 0;
                      const tuvoDescuento = descuento > 0;
                      
                      let precioOriginalEstimado = precioPagado;
                      if (tuvoDescuento) precioOriginalEstimado = Math.round(precioPagado / (1 - (descuento / 100)));

                      return (
                        <div key={item.id} className="flex items-center gap-5 p-5 hover:bg-neutral-800/40 transition group">
                          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-neutral-800 rounded-xl flex-shrink-0 overflow-hidden border border-neutral-700 relative">
                              <img src={getImageUrl(item.imagen_producto) || "https://placehold.co/100x100/374151/9ca3af?text=N/A"} alt={item.nombre_producto} className="w-full h-full object-contain p-1" />
                              {tuvoDescuento && (<span className="absolute top-0 left-0 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-br shadow-md z-10">-{descuento}%</span>)}
                          </div>
                          <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-white text-base sm:text-lg truncate group-hover:text-blue-400 transition-colors">{item.nombre_producto}</h4>
                              <p className="text-sm text-neutral-400 mt-1">Cantidad: <span className="text-white font-medium">{item.cantidad}</span></p>
                          </div>
                          <div className="text-right">
                              {tuvoDescuento ? (
                                  <div className="flex flex-col items-end mb-1">
                                      <span className="text-xs text-neutral-500 line-through decoration-red-500/40 decoration-2">${formatCLP(precioOriginalEstimado)}</span>
                                      <span className="font-bold text-red-400 text-sm sm:text-base">${formatCLP(precioPagado)} <span className="text-[10px] text-neutral-500 font-normal">c/u</span></span>
                                  </div>
                              ) : (
                                  <p className="font-bold text-neutral-300 text-sm sm:text-base mb-1">${formatCLP(precioPagado)} <span className="text-[10px] text-neutral-500 font-normal">c/u</span></p>
                              )}
                              <div className="text-xs text-neutral-500 font-medium">+IVA incl.</div>
                              <div className="text-sm text-white font-bold bg-neutral-950 border border-neutral-800 px-3 py-1 rounded-lg inline-block mt-1">
                                  Total: ${formatCLP(precioPagado * item.cantidad)}
                              </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-neutral-900 rounded-2xl border border-neutral-800 border-dashed">
            <div className="text-4xl mb-4">🛍️</div>
            <h3 className="text-xl font-bold text-white mb-2">Aún no tienes pedidos</h3>
            <p className="text-neutral-500 mb-6 max-w-xs mx-auto">Tus compras realizadas aparecerán aquí.</p>
            <Link to="/" className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-lg font-bold transition shadow-lg shadow-blue-900/20">Ir a la Tienda</Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default HistorialPedidos;
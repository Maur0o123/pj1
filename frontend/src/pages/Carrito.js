import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';

const formatCLP = (value) => {
  const cleanValue = (value || "0").toString().replace(/\D/g, "");
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

const getImageUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const Pagination = ({ currentPage, totalPages, paginate }) => {
  if (totalPages <= 1) return null;
  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i++) pageNumbers.push(i);

  return (
    <div className="flex justify-center items-center space-x-2 mt-6">
      <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-1.5 rounded bg-neutral-800 text-white disabled:opacity-30 hover:bg-neutral-700 text-sm">{"<"}</button>
      {pageNumbers.map(number => (
        <button key={number} onClick={() => paginate(number)} className={`px-3 py-1.5 rounded text-sm font-bold transition ${currentPage === number ? 'bg-blue-600 text-white' : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'}`}>{number}</button>
      ))}
      <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-1.5 rounded bg-neutral-800 text-white disabled:opacity-30 hover:bg-neutral-700 text-sm">{">"}</button>
    </div>
  );
};

function Carrito() {
  const { cartItems, removeFromCart, increaseQuantity, decreaseQuantity, clearCart, itemCount, totalPrice } = useCart();
  const { authToken, user } = useAuth();
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;

  useEffect(() => {
    const inProgress = sessionStorage.getItem('webpay_in_progress');
    if (inProgress === 'true') {
      sessionStorage.removeItem('webpay_in_progress');
      navigate('/resultado?status=aborted_by_user');
    }
  }, [navigate]);

  useEffect(() => {
    const totalPages = Math.ceil(cartItems.length / itemsPerPage);
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [cartItems, currentPage]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = cartItems.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(cartItems.length / itemsPerPage);
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const montoNeto = totalPrice;
  const montoIVA = Math.round(montoNeto * 0.19);
  const totalConIVA = montoNeto + montoIVA;

  const handleIncrease = (item) => {
    if (item.cantidad >= item.stock_producto) {
      toast.error(`Stock máximo alcanzado (${item.stock_producto}).`);
      return;
    }
    increaseQuantity(item);
  };

  const handlePago = async () => {
    if (!authToken || !user?.user_id) {
      toast.error("Inicia sesión para continuar.");
      return;
    }
    
    const items_for_payment = cartItems.map(item => ({
      product_id: item.producto,
      quantity: item.cantidad,
      price: Math.round(item.precio_final * 1.19)
    }));

    const buy_order = `C${user.user_id}T${Math.floor(Date.now() / 1000)}`;
    const return_url = "http://127.0.0.1:8000/api/webpay/return/";
    const loadingToast = toast.loading('Iniciando Webpay...');

    try {
      const response = await fetch("http://127.0.0.1:8000/api/webpay/create/", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${authToken}` },
        body: JSON.stringify({
          amount: totalConIVA,
          session_id: `S${user.user_id}T${Math.floor(Date.now() / 1000)}`,
          buy_order: buy_order,
          return_url: return_url,
          items: items_for_payment
        }),
      });
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch {
        toast.dismiss(loadingToast);
        toast.error("Error del servidor.");
        return;
      }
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
        toast.error("Error al iniciar transacción: " + (data.error || "Desconocido"));
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Error de conexión al servidor.");
    }
  };

  if (itemCount === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white p-6">
        <div className="text-center space-y-6 max-w-md mx-auto">
          <div className="bg-neutral-900 p-8 rounded-full inline-block mb-4 border border-neutral-800">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
          </div>
          <h1 className="text-3xl font-bold">Tu carrito está vacío</h1>
          <p className="text-neutral-400 text-lg">¡Es hora de equiparte! Revisa nuestro catálogo para encontrar lo que necesitas.</p>
          <Link to="/" className="inline-block px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition shadow-lg shadow-blue-900/20">Ir a la Tienda</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 md:p-12">
      <div className="container mx-auto max-w-6xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-neutral-800 pb-6 gap-4">
          <h1 className="text-4xl font-bold flex items-center gap-4 text-white">
            <div className="bg-blue-900/30 p-3 rounded-2xl border border-blue-600/30">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
                </svg>
            </div>
            <span>Tu Carrito</span>
          </h1>
          <button onClick={() => clearCart(true)} className="flex items-center gap-2 text-sm font-bold text-white bg-red-600 px-6 py-3 rounded-xl hover:bg-red-700 transition-all duration-300 shadow-lg hover:shadow-red-900/40 group">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            VACIAR CARRITO
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
          <div className="lg:col-span-2 space-y-4">
            {currentItems.map((item) => {
              const precioOriginal = item.precio_producto;
              const precioFinal = item.precio_final;
              const descuentoPorcentaje = item.porcentaje_descuento;
              const tieneDescuento = descuentoPorcentaje > 0;

              return (
                <div key={item.id} className="flex gap-5 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 shadow-sm hover:border-neutral-700 transition group relative overflow-hidden">
                  <div className="w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 bg-neutral-800 rounded-xl overflow-hidden border border-neutral-700 relative">
                      <img src={getImageUrl(item.imagen_producto) || "https://placehold.co/100x100/374151/9ca3af?text=N/A"} alt={item.nombre_producto} className="w-full h-full object-contain p-1" />
                      {tieneDescuento && (<div className="absolute top-0 left-0 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-br-lg shadow-md z-10">-{descuentoPorcentaje}%</div>)}
                  </div>
                  <div className="flex-1 flex flex-col justify-between relative z-0">
                      <div className="flex justify-between items-start">
                          <div>
                              <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{item.nombre_producto}</h3>
                              <div className="mt-2">
                                  {tieneDescuento ? (
                                      <div className="flex flex-col items-start">
                                          <span className="text-neutral-500 text-xs font-medium line-through decoration-neutral-500 mb-0.5">Antes: ${formatCLP(precioOriginal)}</span>
                                          <div className="flex items-center gap-2">
                                              <span className="text-red-500 text-lg font-extrabold tracking-tight">${formatCLP(precioFinal)}</span>
                                              <span className="bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold px-1.5 rounded">-{descuentoPorcentaje}% OFF</span>
                                          </div>
                                          <span className="text-[10px] text-neutral-500">+IVA</span>
                                      </div>
                                  ) : (
                                      <div>
                                        <p className="text-neutral-300 font-bold text-lg">${formatCLP(precioOriginal)}</p>
                                        <span className="text-[10px] text-neutral-500 block">+IVA</span>
                                      </div>
                                  )}
                              </div>
                          </div>
                          <div className="text-right hidden sm:block">
                              <p className="text-xs text-neutral-500 mb-1 uppercase font-bold">Subtotal Neto</p>
                              <p className="text-xl font-bold text-white">${formatCLP(item.subtotal)}</p>
                              {tieneDescuento && <p className="text-[10px] text-green-500 font-medium">Ahorraste: ${formatCLP((precioOriginal - precioFinal) * item.cantidad)}</p>}
                          </div>
                      </div>
                      <div className="flex justify-between items-end mt-4">
                          <div className="flex items-center gap-3 bg-neutral-950 rounded-lg border border-neutral-800 p-1">
                              <button onClick={() => decreaseQuantity(item)} className="w-8 h-8 flex items-center justify-center bg-neutral-800 hover:bg-neutral-700 rounded text-white transition disabled:opacity-50">-</button>
                              <span className="w-8 text-center font-bold text-sm">{item.cantidad}</span>
                              <button onClick={() => handleIncrease(item)} className={`w-8 h-8 flex items-center justify-center rounded text-white transition ${item.cantidad >= item.stock_producto ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed' : 'bg-neutral-800 hover:bg-neutral-700'}`}>+</button>
                          </div>
                          <div className="sm:hidden text-right">
                              <p className="text-lg font-bold text-white">${formatCLP(item.subtotal)}</p>
                          </div>
                          <button onClick={() => removeFromCart(item)} className="text-sm text-neutral-500 hover:text-red-400 font-medium hover:underline flex items-center gap-1 transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                              <span className="hidden sm:inline">Eliminar</span>
                          </button>
                      </div>
                      {item.cantidad >= item.stock_producto && <p className="text-[10px] text-orange-500 mt-2 font-bold uppercase tracking-wide">¡Stock máximo alcanzado!</p>}
                  </div>
                </div>
              );
            })}
            <Pagination currentPage={currentPage} totalPages={totalPages} paginate={paginate} />
          </div>

          <div className="lg:col-span-1 sticky top-24">
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-xl">
              <h2 className="text-xl font-bold border-b border-neutral-800 pb-4 mb-6 text-white flex items-center gap-2">
                  Resumen <span className="text-neutral-500 text-sm font-normal ml-auto">{itemCount} productos</span>
              </h2>
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-neutral-400"><span>Monto Neto</span><span className="text-white font-mono">${formatCLP(montoNeto)}</span></div>
                <div className="flex justify-between text-neutral-400"><span>IVA (19%)</span><span className="text-white font-mono">${formatCLP(montoIVA)}</span></div>
                <div className="flex justify-between text-neutral-400"><span>Envío</span><span className="text-green-400 font-medium">Gratis</span></div>
              </div>
              <div className="border-t border-neutral-800 pt-6 mb-8">
                <div className="flex justify-between items-center">
                    <span className="text-lg font-medium text-white">Total Final</span>
                    <span className="text-3xl font-black text-blue-500 tracking-tight">${formatCLP(totalConIVA)}</span>
                </div>
                <p className="text-right text-xs text-neutral-500 mt-1">IVA Incluido</p>
              </div>
              <button onClick={handlePago} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-900/20 hover:shadow-blue-900/40 hover:scale-[1.02] flex justify-center items-center gap-2">
                <span>Ir a Pagar</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
              <div className="mt-6 flex justify-center gap-3 opacity-40 grayscale hover:grayscale-0 transition-all">
                 <div className="h-8 w-12 bg-white/10 rounded flex items-center justify-center text-[10px]">VISA</div>
                 <div className="h-8 w-12 bg-white/10 rounded flex items-center justify-center text-[10px]">MC</div>
                 <div className="h-8 w-12 bg-white/10 rounded flex items-center justify-center text-[10px]">AMEX</div>
              </div>
              <p className="text-center text-xs text-neutral-600 mt-4 flex items-center justify-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                  Pago 100% Seguro vía Webpay
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Carrito;
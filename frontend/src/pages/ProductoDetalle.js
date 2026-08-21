import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import API_URL from "../api";
import toast from 'react-hot-toast'; 
import { useAuth } from "../AuthContext";

const formatCLP = (value) => {
  const cleanValue = (value || "0").toString().replace(/\D/g, "");
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

const getImageUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const formatFechaReview = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  return date.toLocaleDateString("es-CL", { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const StarRating = ({ rating, setRating = null }) => { 
  return (
    <div className="flex">
      {[...Array(5)].map((_, index) => {
        const starValue = index + 1;
        return (
          <svg key={starValue} onClick={() => setRating ? setRating(starValue) : null} className={`w-5 h-5 ${starValue <= rating ? 'text-yellow-400' : 'text-neutral-600'} ${setRating ? 'cursor-pointer' : ''}`} fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.965a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.445a1 1 0 00-.364 1.118l1.287 3.965c.3.921-.755 1.688-1.54 1.118l-3.367-2.445a1 1 0 00-1.175 0l-3.367 2.445c-.784.57-1.838-.197-1.54-1.118l1.287-3.965a1 1 0 00-.364-1.118L2.07 9.392c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69L9.049 2.927z" />
          </svg>
        );
      })}
    </div>
  );
};

function ProductoDetalle({ token }) {
  const { productoId } = useParams();
  const [producto, setProducto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeImage, setActiveImage] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [reviewInfo, setReviewInfo] = useState({ comprados: 0, resenas: 0 });
  const { authToken, userRole } = useAuth();
  const { addToCart, cartItems } = useCart(); 
  const navigate = useNavigate();

  const fetchReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const headers = {};
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      const res = await fetch(`${API_URL}/productos/${productoId}/reviews/`, { headers });
      if (res.ok) setReviews(await res.json());
    } catch (err) { console.error("Error reseñas:", err); }
    setLoadingReviews(false);
  }, [productoId, authToken]); 

  const checkEligibility = useCallback(async () => {
    if (!authToken || userRole === 'admin') return;
    try {
      const res = await fetch(`${API_URL}/productos/${productoId}/can_review/`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCanReview(data.can_review);
        setReviewInfo({ comprados: data.comprados, resenas: data.resenas });
      }
    } catch (err) { console.error(err); }
  }, [productoId, authToken, userRole]);

  useEffect(() => {
    const fetchProducto = async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await fetch(`${API_URL}/productos/${productoId}/`);
        if (res.ok) {
          const data = await res.json();
          setProducto(data);
          setActiveImage(data.imagen); 
          await Promise.all([fetchReviews(), checkEligibility()]);
        } else {
          setError(true);
        }
      } catch (err) { setError(true); }
      setLoading(false);
    };
    fetchProducto();
  }, [productoId, fetchReviews, checkEligibility]); 

  const handleAddToCart = () => {
    if (!token) { navigate("/login"); return; }
    const itemInCart = cartItems.find(item => item.producto === producto.id);
    const currentQty = itemInCart ? itemInCart.cantidad : 0;
    if (currentQty + 1 > producto.stock) {
      toast.error(`Solo quedan ${producto.stock} en stock.`);
      return;
    }
    addToCart(producto);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!authToken) return toast.error("Inicia sesión para reseñar");
    if (newComment.length < 5) return toast.error("Comentario muy corto");
    setSubmitting(true);
    const loadingToast = toast.loading("Enviando...");
    try {
      const response = await fetch(`${API_URL}/productos/${productoId}/reviews/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${authToken}` },
        body: JSON.stringify({ rating: newRating, comentario: newComment }),
      });
      toast.dismiss(loadingToast);
      if (response.ok) {
        toast.success("Reseña publicada");
        setNewComment("");
        setNewRating(5);
        fetchReviews();
        checkEligibility();
      } else {
        const data = await response.json();
        toast.error(data.error || "Error al publicar");
      }
    } catch (err) { toast.dismiss(loadingToast); toast.error("Error de conexión"); }
    setSubmitting(false);
  };

  const handleToggleVisibility = async (reviewId, currentVisibility) => {
    const newVisibility = !currentVisibility;
    const loadingToast = toast.loading(`Actualizando...`);
    try {
      const response = await fetch(`${API_URL}/reviews/${reviewId}/moderate/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${authToken}` },
        body: JSON.stringify({ is_visible: newVisibility }),
      });
      toast.dismiss(loadingToast);
      if (!response.ok) throw new Error('Error moderando');
      const updatedReview = await response.json();
      setReviews(prev => prev.map(r => r.id === updatedReview.id ? updatedReview : r));
      toast.success('Actualizado');
    } catch (err) { toast.dismiss(loadingToast); toast.error(err.message); }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white">Cargando...</div>;
  if (error || !producto) return <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white">Producto no encontrado</div>;

  const allImages = [producto.imagen, ...(producto.imagenes || []).map(img => img.imagen)].filter(Boolean);
  const activeImageUrl = getImageUrl(activeImage);
  const itemInCart = cartItems.find(item => item.producto === producto.id);
  const qtyInCart = itemInCart ? itemInCart.cantidad : 0;
  const isAdmin = userRole === 'admin'; 
  
  const tieneDescuento = producto.porcentaje_descuento > 0;
  const sinStock = producto.stock === 0;
  const pocoStock = producto.stock > 0 && producto.stock <= 5;

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6">
      <div className="container mx-auto max-w-4xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          <div className="flex flex-col gap-4">
              <div className="bg-neutral-800 rounded-xl overflow-hidden border border-neutral-700/50 shadow-lg aspect-square relative">
                <img src={activeImageUrl || "https://placehold.co/600x600/374151/9ca3af?text=Sin+Imagen"} alt={producto.nombre} className="w-full h-full object-cover transition-opacity duration-300" />
                {tieneDescuento && !sinStock && (
                    <div className="absolute top-4 left-4 bg-red-600 text-white text-sm font-bold px-3 py-1 rounded shadow-lg animate-pulse">
                        -{producto.porcentaje_descuento}% OFF
                    </div>
                )}
                {sinStock && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="text-white font-black text-3xl tracking-widest border-4 border-white px-6 py-2 -rotate-12 opacity-80">AGOTADO</span>
                    </div>
                )}
              </div>
              {allImages.length > 1 && (
                  <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                      {allImages.map((img, index) => {
                          const url = getImageUrl(img);
                          const isActive = img === activeImage;
                          return (
                              <button key={index} onClick={() => setActiveImage(img)} className={`relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${isActive ? 'border-blue-500 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                                  <img src={url} alt={`Vista ${index}`} className="w-full h-full object-cover" />
                              </button>
                          );
                      })}
                  </div>
              )}
          </div>

          <div className="flex flex-col gap-4 relative"> 
            {qtyInCart > 0 && <div className="bg-blue-600/20 border border-blue-600 text-blue-300 px-4 py-2 rounded-lg self-start mb-2 font-semibold text-sm">🛒 Tienes {qtyInCart} en tu carrito</div>}
            
            <h1 className="text-4xl font-black text-white leading-tight">{producto.nombre}</h1>
            
            <div className="mt-2">
                {tieneDescuento ? (
                    <div className="flex flex-col items-start">
                        <div className="flex items-center gap-3">
                            <span className="text-xl text-neutral-500 line-through decoration-red-500/50">
                                ${formatCLP(producto.precio)}
                            </span>
                            <span className="bg-red-900/30 border border-red-600/50 text-red-400 text-xs font-bold px-2 py-0.5 rounded">
                                OFERTA FLASH
                            </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-5xl font-black text-white tracking-tight">
                                ${formatCLP(producto.precio_final)}
                            </span>
                            <span className="text-sm text-neutral-400 font-medium">+IVA</span>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-black text-blue-400 tracking-tight">
                            ${formatCLP(producto.precio)}
                        </span>
                        <span className="text-sm text-neutral-400 font-medium">+IVA</span>
                    </div>
                )}
            </div>

            <span className={`text-sm font-bold px-3 py-1.5 rounded-full self-start flex items-center gap-2 mt-2 ${
                sinStock 
                    ? 'bg-red-900/30 text-red-400 border border-red-800' 
                    : pocoStock 
                        ? 'bg-amber-900/30 text-amber-400 border border-amber-800' 
                        : 'bg-green-900/30 text-green-400 border border-green-800'
            }`}>
              <span className={`w-2 h-2 rounded-full ${sinStock ? 'bg-red-500' : pocoStock ? 'bg-amber-500' : 'bg-green-500'}`}></span>
              {sinStock 
                ? "Agotado" 
                : pocoStock 
                    ? `¡Quedan solo ${producto.stock}!` 
                    : `${producto.stock} Disponibles`
              }
            </span>

            <div className="border-t border-neutral-800 my-4"></div>
            
            <h2 className="text-xl font-semibold text-white">Descripción</h2>
            <p className="text-neutral-300 text-base leading-relaxed whitespace-pre-line">
                {producto.descripcion || "Este producto no tiene descripción."}
            </p>
            
            <button 
                onClick={handleAddToCart} 
                disabled={producto.stock === 0} 
                className={`w-full mt-6 text-white font-bold py-4 rounded-xl transition duration-300 text-lg shadow-lg ${
                    producto.stock > 0 
                        ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/20 hover:shadow-blue-900/40 hover:-translate-y-1' 
                        : 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-neutral-700'
                }`}
            >
              {producto.stock > 0 ? "Añadir al Carrito" : "No Disponible"}
            </button>
          </div>
        </div>

        <div className="mt-16 border-t border-neutral-800 pt-10">
          <div className="flex items-center gap-4 mb-8">
              <h2 className="text-3xl font-bold text-white">Reseñas</h2>
              <span className="bg-neutral-800 text-neutral-300 px-3 py-1 rounded-full text-sm font-bold border border-neutral-700">
                  {reviews.filter(r => r.is_visible).length}
              </span>
          </div>

          {token && canReview && !isAdmin && ( 
            <form onSubmit={handleSubmitReview} className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl mb-10 shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-white">Escribe tu reseña</h3>
                <span className="text-xs text-green-400 font-bold bg-green-900/20 border border-green-800 px-3 py-1 rounded-full flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    Compra Verificada
                </span>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-neutral-400 mb-2">Puntuación</label>
                <StarRating rating={newRating} setRating={setNewRating} />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-neutral-400 mb-2">Comentario</label>
                <textarea 
                    value={newComment} 
                    onChange={(e) => setNewComment(e.target.value)} 
                    rows="4" 
                    className="w-full p-3 rounded-xl bg-neutral-800 border border-neutral-700 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition" 
                    placeholder="Cuéntanos qué te pareció el producto..."
                    required 
                />
              </div>
              <button type="submit" disabled={submitting} className="bg-blue-600 text-white font-bold py-2.5 px-6 rounded-xl transition hover:bg-blue-500 disabled:opacity-50 shadow-lg shadow-blue-900/20">
                  {submitting ? "Enviando..." : "Publicar Reseña"}
              </button>
            </form>
          )}

          {token && !canReview && reviewInfo.comprados > 0 && !isAdmin && (
            <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl mb-8 text-center">
              <p className="text-neutral-300 mb-1 font-medium">Gracias por tus opiniones.</p>
              <p className="text-sm text-neutral-500">Has comprado este producto {reviewInfo.comprados} veces y has dejado {reviewInfo.resenas} reseñas.</p>
            </div>
          )}

          {token && reviewInfo.comprados === 0 && !isAdmin && (
            <div className="bg-neutral-900 border border-yellow-900/30 p-6 rounded-2xl mb-8 text-center">
              <p className="text-yellow-500/80 font-medium text-sm">💡 Para dejar una reseña, primero debes comprar este producto.</p>
            </div>
          )}

          <div className="space-y-4">
            {loadingReviews ? <p className="text-neutral-400">Cargando...</p> : reviews.length === 0 ? <p className="text-neutral-500 italic">Aún no hay reseñas para este producto.</p> : 
              reviews.map((review) => (
                <div key={review.id} className={`p-6 rounded-2xl border border-neutral-800 bg-neutral-900/50 ${!review.is_visible ? 'opacity-60 border-red-900/30' : ''}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-inner">
                          {review.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                          <h4 className="text-base font-bold text-white leading-none mb-1">{review.username}</h4>
                          <span className="text-xs text-neutral-500">{formatFechaReview(review.creado_en)}</span>
                      </div>
                      {!review.is_visible && isAdmin && <span className="text-[10px] font-bold text-red-400 bg-red-900/20 px-2 py-0.5 rounded border border-red-900/50 ml-2">OCULTO</span>}
                    </div>
                    <StarRating rating={review.rating} />
                  </div>
                  <p className="text-neutral-300 leading-relaxed text-sm pl-1">{review.comentario}</p>
                  
                  {isAdmin && (
                    <div className="mt-4 flex justify-end">
                        <button onClick={() => handleToggleVisibility(review.id, review.is_visible)} className={`text-xs font-bold px-3 py-1.5 rounded-lg transition border ${review.is_visible ? 'border-red-900/50 text-red-400 hover:bg-red-900/20' : 'border-green-900/50 text-green-400 hover:bg-green-900/20'}`}>
                        {review.is_visible ? 'Ocultar Reseña' : 'Mostrar Reseña'}
                        </button>
                    </div>
                  )}
                </div>
              ))
            }
          </div>
        </div>
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #262626; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #525252; border-radius: 4px; }
      `}</style>
    </div>
  );
}

export default ProductoDetalle;
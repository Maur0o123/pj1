import React, { useState, useEffect, useCallback } from "react";
import API_URL from "../api";
import { Link, useSearchParams } from "react-router-dom"; 
import { useCart } from "../context/CartContext";

const ITEMS_PER_PAGE = 12; 

const CATEGORIAS = [
  "Agarres para Gimnasio", "Almohadillas para Barras", "Barras", "Barras Push Up",
  "Barras para Dominadas", "Chalecos de Peso", "Correas para Levantamiento", "Discos",
  "Hand Grips", "Kits de Barras y Discos", "Mancuernas", "Pesas Rusas",
  "Porta Pesas y Barras", "Tobilleras y Muñequeras", "Topes para Barras y Mancuernas",
  "Suplementos", "Otros"
];

const formatCLP = (value) => {
  const cleanValue = (value || "0").toString().replace(/\D/g, "");
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

const getImageUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const formatVentas = (cantidad) => {
    if (!cantidad) return "Nuevo";
    if (cantidad < 10) return `${cantidad} vendidos`;
    if (cantidad < 100) return "+10 vendidos";
    return "+100 vendidos";
};

const ProductCard = ({ producto, cantidadEnCarro }) => { 
  const imageUrl = getImageUrl(producto.imagen);
  const tieneDescuento = producto.porcentaje_descuento > 0;
  
  const stock = producto.stock || 0;
  const sinStock = stock === 0;
  const pocoStock = stock > 0 && stock <= 5;

  return (
    <div className={`group relative flex flex-col bg-neutral-900/60 backdrop-blur-md border border-neutral-800 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-blue-900/10 hover:border-blue-500/30 hover:-translate-y-1 ${sinStock ? 'opacity-80 grayscale-[0.3]' : ''}`}>
      <Link to={`/producto/${producto.id}`} className="flex flex-col flex-1 relative">
        
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1">
            {tieneDescuento && !sinStock && (
                <div className="bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded shadow-lg animate-pulse">
                    -{producto.porcentaje_descuento}% OFF
                </div>
            )}
            {sinStock && (
                <div className="bg-neutral-800 text-neutral-400 border border-neutral-600 text-[10px] font-bold px-2 py-1 rounded shadow-lg">
                    AGOTADO
                </div>
            )}
        </div>

        {cantidadEnCarro > 0 && (
          <div className="absolute top-3 right-3 z-10 bg-blue-600/90 backdrop-blur text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg border border-blue-400/30">
            En carro: {cantidadEnCarro}
          </div>
        )}

        <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-800 relative">
          <img src={imageUrl || "https://placehold.co/400x400/374151/9ca3af?text=Sin+Imagen"} alt={producto.nombre} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {sinStock && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <span className="text-white font-black text-xl tracking-widest border-2 border-white px-4 py-1 -rotate-12 opacity-80">AGOTADO</span>
              </div>
          )}
        </div>

        <div className="flex-1 p-5 flex flex-col gap-2">
          <h3 className="text-lg font-bold text-white leading-tight line-clamp-2 group-hover:text-blue-400 transition-colors">{producto.nombre}</h3>
          
          <div className="flex items-center gap-3 mb-1"> 
            <div className="flex items-center gap-1 bg-yellow-500/10 px-2 py-0.5 rounded text-xs font-bold text-yellow-400 border border-yellow-500/20">
                <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.965a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.445a1 1 0 00-.364 1.118l1.287 3.965c.3.921-.755 1.688-1.54 1.118l-3.367-2.445a1 1 0 00-1.175 0l-3.367 2.445c-.784.57-1.838-.197-1.54-1.118l1.287-3.965a1 1 0 00-.364-1.118L2.07 9.392c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69L9.049 2.927z" /></svg>
                <span>{producto.rating_promedio}</span>
            </div>
            <span className="text-xs text-neutral-400 font-medium border-l border-neutral-700 pl-3">{formatVentas(producto.total_vendidos)}</span>
          </div>

          <div className="mb-1">
             {sinStock ? (
                 <span className="text-xs font-bold text-red-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Sin Stock
                 </span>
             ) : pocoStock ? (
                 <span className="text-xs font-bold text-amber-500 flex items-center gap-1 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> ¡Quedan solo {stock}!
                 </span>
             ) : (
                 <span className="text-xs font-medium text-green-500/80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> Stock: {stock}
                 </span>
             )}
          </div>

          <div className="mt-auto pt-4 border-t border-neutral-800">
            <div className="flex flex-col">
                {tieneDescuento && !sinStock ? (
                    <>
                        <span className="text-xs text-neutral-500 line-through">${formatCLP(producto.precio)}</span>
                        <span className="text-2xl font-extrabold text-red-400 tracking-tight">${formatCLP(producto.precio_final)}</span>
                    </>
                ) : (
                    <>
                        <span className="text-xs text-neutral-500 font-medium mb-0.5">Precio</span>
                        <span className="text-2xl font-extrabold text-white tracking-tight">${formatCLP(producto.precio)}</span>
                    </>
                )}
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
};

const Pagination = ({ currentPage, totalPages, paginate }) => {
    if (totalPages <= 1) return null;
    const pageNumbers = [];
    for (let i = 1; i <= totalPages; i++) pageNumbers.push(i);

    return (
        <div className="flex justify-center items-center space-x-2 mt-12">
            <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-2 rounded-lg bg-neutral-800 text-white disabled:opacity-30 hover:bg-neutral-700">&lt;</button>
            {pageNumbers.map(number => (
                <button key={number} onClick={() => paginate(number)} className={`px-4 py-2 rounded-lg font-bold transition ${currentPage === number ? 'bg-blue-600 text-white' : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'}`}>{number}</button>
            ))}
            <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-2 rounded-lg bg-neutral-800 text-white disabled:opacity-30 hover:bg-neutral-700">&gt;</button>
        </div>
    );
};

function Home({ token }) {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const { cartItems } = useCart(); 
  const [searchParams, setSearchParams] = useSearchParams();
  const [tempSearch, setTempSearch] = useState(searchParams.get("search") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "");

  const currentCategory = searchParams.get("categoria");
  const currentSearch = searchParams.get("search");
  const currentMinPrice = searchParams.get("min_price");
  const currentMaxPrice = searchParams.get("max_price");
  const currentOferta = searchParams.get("oferta");

  const fetchProductos = useCallback(async () => {
    setLoading(true);
    try {
      let url = `${API_URL}/productos/`;
      const params = new URLSearchParams();
      if (currentCategory) params.append("categoria", currentCategory);
      if (currentSearch) params.append("search", currentSearch);
      if (currentMinPrice) params.append("min_price", currentMinPrice);
      if (currentMaxPrice) params.append("max_price", currentMaxPrice);
      if (currentOferta) params.append("oferta", currentOferta);

      const res = await fetch(`${url}?${params.toString()}`);
      if (res.ok) {
        setProductos(await res.json());
        setCurrentPage(1);
      }
    } catch (err) { console.error("Error:", err); }
    setLoading(false);
  }, [currentCategory, currentSearch, currentMinPrice, currentMaxPrice, currentOferta]); 

  useEffect(() => { fetchProductos(); }, [fetchProductos]);

  const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
  const currentProducts = productos.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(productos.length / ITEMS_PER_PAGE);
  const paginate = (pageNumber) => { setCurrentPage(pageNumber); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const getQuantityInCart = (productoId) => { const item = cartItems.find(item => item.producto === productoId); return item ? item.cantidad : 0; };

  const handleSearchSubmit = (e) => {
      e.preventDefault();
      const newParams = new URLSearchParams(searchParams);
      if (tempSearch) newParams.set("search", tempSearch); else newParams.delete("search");
      setSearchParams(newParams);
  };

  const handlePriceSubmit = () => {
      const newParams = new URLSearchParams(searchParams);
      if (minPrice) newParams.set("min_price", minPrice); else newParams.delete("min_price");
      if (maxPrice) newParams.set("max_price", maxPrice); else newParams.delete("max_price");
      setSearchParams(newParams);
  };

  const handleCategoryChange = (cat) => {
      const newParams = new URLSearchParams(searchParams);
      if (cat) newParams.set("categoria", cat); else newParams.delete("categoria");
      setSearchParams(newParams);
  };
  
  const handleOfertaChange = (e) => {
      const isChecked = e.target.checked;
      const newParams = new URLSearchParams(searchParams);
      if (isChecked) newParams.set("oferta", "true"); else newParams.delete("oferta");
      setSearchParams(newParams);
  };

  const clearFilters = () => { setSearchParams({}); setTempSearch(""); setMinPrice(""); setMaxPrice(""); };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 md:p-8"> 
      <div className="container mx-auto max-w-7xl">
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
            <div>
                <h1 className="text-3xl font-black text-white tracking-tight">
                    Catálogo <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">Fitness</span>
                </h1>
                <p className="text-neutral-400 text-sm mt-1">Encuentra tu equipamiento ideal</p>
            </div>
            <form onSubmit={handleSearchSubmit} className="w-full md:w-1/2 relative group">
                <input type="text" className="w-full bg-neutral-900 border border-neutral-800 rounded-full pl-6 pr-6 py-3 text-white focus:border-blue-500/50 outline-none shadow-sm" placeholder="Buscar productos..." value={tempSearch} onChange={(e) => setTempSearch(e.target.value)} />
                <button type="submit" className="absolute right-2 top-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded-full font-bold text-sm transition">Buscar</button>
            </form>
        </div>
        <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="w-full md:w-1/4 flex-shrink-0 space-y-6">
                <div className="bg-neutral-900/50 backdrop-blur p-5 rounded-2xl border border-neutral-800/60 sticky top-24">
                    <div className="mb-6 pb-6 border-b border-neutral-800">
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input type="checkbox" className="w-5 h-5 rounded border-neutral-600 bg-neutral-800 text-red-600 focus:ring-red-500 focus:ring-offset-neutral-900" checked={currentOferta === 'true'} onChange={handleOfertaChange} />
                            <span className={`font-bold transition ${currentOferta ? 'text-red-400' : 'text-neutral-400 group-hover:text-white'}`}>Solo Ofertas 🔥</span>
                        </label>
                    </div>
                    <div className="mb-6">
                        <div className="flex justify-between items-center mb-4 border-b border-neutral-800 pb-2">
                            <h2 className="text-sm font-bold text-neutral-400 uppercase tracking-wider">Categorías</h2>
                            {(currentCategory || currentSearch || currentMinPrice || currentMaxPrice || currentOferta) && <button onClick={clearFilters} className="text-[10px] text-red-400 hover:underline font-medium">Limpiar</button>}
                        </div>
                        <ul className="space-y-1 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                            <li><button onClick={() => handleCategoryChange(null)} className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${!currentCategory ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'}`}>Todas</button></li>
                            {CATEGORIAS.map(cat => (<li key={cat}><button onClick={() => handleCategoryChange(cat)} className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all truncate ${currentCategory === cat ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'}`} title={cat}>{cat}</button></li>))}
                        </ul>
                    </div>
                    <div className="pt-6 border-t border-neutral-800">
                        <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-3">Precio</h3>
                        <div className="flex gap-2 mb-3">
                            <input type="number" placeholder="Mín" className="w-1/2 bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-xs text-white focus:border-blue-500 outline-none" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
                            <input type="number" placeholder="Máx" className="w-1/2 bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-xs text-white focus:border-blue-500 outline-none" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
                        </div>
                        <button onClick={handlePriceSubmit} className="w-full bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700 font-semibold py-2 rounded-lg transition text-xs">Aplicar Precio</button>
                    </div>
                </div>
            </div>
            <div className="w-full md:w-3/4">
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1,2,3,4,5,6].map(i => <div key={i} className="bg-neutral-900/50 rounded-2xl h-80 animate-pulse border border-neutral-800"></div>)}
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {currentProducts.length > 0 ? (
                            currentProducts.map((producto) => (
                                <ProductCard key={producto.id} producto={producto} cantidadEnCarro={getQuantityInCart(producto.id)} />
                            ))
                            ) : (
                            <div className="col-span-full flex flex-col items-center justify-center py-24 bg-neutral-900/30 rounded-3xl border border-dashed border-neutral-800 text-center">
                                <div className="text-5xl mb-4">🔍</div>
                                <h3 className="text-xl font-bold text-white mb-2">No encontramos resultados</h3>
                                <button onClick={clearFilters} className="text-blue-400 hover:text-blue-300 font-semibold underline">Limpiar filtros</button>
                            </div>
                            )}
                        </div>
                        <Pagination currentPage={currentPage} totalPages={totalPages} paginate={paginate} />
                    </>
                )}
            </div>
        </div>
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #374151; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #4b5563; }
      `}</style>
    </div>
  );
}

export default Home;
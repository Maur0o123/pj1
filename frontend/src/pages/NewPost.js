import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import API_URL from "../api";
import toast from 'react-hot-toast';

const formatCLP = (value) => {
  const cleanValue = value.toString().replace(/\D/g, "");
  if (cleanValue === "") return "";
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

const cleanCLP = (formattedValue) => formattedValue.toString().replace(/\./g, "");

const getImageUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const CATEGORIAS = [
  "Agarres para Gimnasio", "Almohadillas para Barras", "Barras", "Barras Push Up",
  "Barras para Dominadas", "Chalecos de Peso", "Correas para Levantamiento", "Discos",
  "Hand Grips", "Kits de Barras y Discos", "Mancuernas", "Pesas Rusas",
  "Porta Pesas y Barras", "Tobilleras y Muñequeras", "Topes para Barras y Mancuernas",
  "Suplementos", "Otros"
];

function NewPost() {
  const [productos, setProductos] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  
  const [editingProduct, setEditingProduct] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [precio, setPrecio] = useState("");
  const [stock, setStock] = useState("");
  const [descuento, setDescuento] = useState(0);
  const [categoria, setCategoria] = useState("Otros");
  const [activo, setActivo] = useState(true);
  
  const [galleryItems, setGalleryItems] = useState([]);
  const [idsToDelete, setIdsToDelete] = useState([]);
  const [shouldClearMainImage, setShouldClearMainImage] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const fileInputRef = useRef(null);
  const token = localStorage.getItem("token");

  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info", 
    onConfirm: null
  });

  const fetchProductos = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/productos/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) setProductos(await response.json());
    } catch (error) { console.error(error); }
  }, [token]);

  useEffect(() => { fetchProductos(); }, [fetchProductos]);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'asc') direction = 'desc';
      else if (sortConfig.direction === 'desc') direction = null;
    }
    setSortConfig({ key, direction });
  };

  const productosProcesados = useMemo(() => {
    let processed = [...productos];

    if (filtroEstado === 'activos') processed = processed.filter(p => p.activo === true);
    if (filtroEstado === 'inactivos') processed = processed.filter(p => p.activo === false);

    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        processed = processed.filter(p => 
            p.nombre.toLowerCase().includes(term) ||
            (p.categoria || "").toLowerCase().includes(term) ||
            p.precio.toString().includes(term)
        );
    }

    if (sortConfig.key && sortConfig.direction) {
      processed.sort((a, b) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];

        if (valA === null || valA === undefined) valA = "";
        if (valB === null || valB === undefined) valB = "";

        if (sortConfig.key === 'precio' || sortConfig.key === 'stock' || sortConfig.key === 'porcentaje_descuento') {
             valA = Number(valA);
             valB = Number(valB);
        } else {
             valA = valA.toString().toLowerCase();
             valB = valB.toString().toLowerCase();
        }

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return processed;
  }, [productos, filtroEstado, searchTerm, sortConfig]);

  const SortIcon = ({ columnKey }) => {
    if (sortConfig.key !== columnKey || !sortConfig.direction) return <span className="text-neutral-600 ml-1 text-[10px]">▲▼</span>;
    if (sortConfig.direction === 'asc') return <span className="text-blue-400 ml-1">▲</span>;
    return <span className="text-blue-400 ml-1">▼</span>;
  };

  const Th = ({ label, sortKey, align = "left", className = "" }) => (
    <th 
      className={`p-4 font-medium cursor-pointer hover:bg-neutral-800 transition select-none ${className}`} 
      onClick={() => handleSort(sortKey)}
    >
      <div className={`flex items-center gap-1 ${align === "right" ? "justify-end" : align === "center" ? "justify-center" : "justify-start"}`}>
        {label} <SortIcon columnKey={sortKey} />
      </div>
    </th>
  );
  const closeModal = () => {
    setModalConfig({ ...modalConfig, isOpen: false });
  };

  const confirmAction = () => {
    if (modalConfig.onConfirm) modalConfig.onConfirm();
    closeModal();
  };

  const toggleProductStatus = async (producto) => {
    const newStatus = !producto.activo;
    const loadingToast = toast.loading('Actualizando estado...');
    try {
        const formData = new FormData();
        formData.append("activo", newStatus ? 'True' : 'False');
        const response = await fetch(`${API_URL}/productos/${producto.id}/`, {
            method: "PATCH", 
            headers: { Authorization: `Bearer ${token}` },
            body: formData
        });
        toast.dismiss(loadingToast);
        if (response.ok) { 
            fetchProductos(); 
            toast.success(`Producto ${newStatus ? 'activado' : 'desactivado'}`); 
        } else { toast.error("No se pudo actualizar el estado"); }
    } catch (error) { 
       toast.dismiss(loadingToast); toast.error("Error de conexión"); 
    }
  };

  const handleDeleteDefinitivo = async (id) => {
    const loadingToast = toast.loading('Procesando eliminación...');
    try {
        const response = await fetch(`${API_URL}/productos/${id}/`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
        });
        toast.dismiss(loadingToast);
        
        if (response.ok || response.status === 204) {
            toast.success("Producto eliminado correctamente");
            fetchProductos(); 
        } else {
            toast.error("Error al eliminar");
        }
    } catch (error) {
        toast.dismiss(loadingToast);
        toast.error("Error de conexión");
    }
  };

  const requestToggle = (prod) => {
    setModalConfig({
        isOpen: true,
        title: prod.activo ? "Desactivar Producto" : "Activar Producto",
        message: `¿Estás seguro de que deseas ${prod.activo ? 'ocultar' : 'hacer visible'} el producto "${prod.nombre}" en la tienda?`,
        type: prod.activo ? "warning" : "success",
        onConfirm: () => toggleProductStatus(prod)
    });
  };

  const requestDelete = (prod) => {
    const tieneVentas = prod.veces_vendido > 0;
    setModalConfig({
        isOpen: true,
        title: tieneVentas ? "Archivar Producto (Ya vendido)" : "Eliminar Producto",
        message: tieneVentas 
            ? `Este producto se ha vendido ${prod.veces_vendido} veces. No se borrará de la base de datos (para mantener el historial), pero se marcará como eliminado y desaparecerá de esta lista.` 
            : "Este producto no tiene ventas. Se eliminará permanentemente de la base de datos.",
        type: "danger",
        onConfirm: () => handleDeleteDefinitivo(prod.id)
    });
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      const newItems = files.map(file => ({
        id: null, url: URL.createObjectURL(file), file: file, isMain: false
      }));
      if (galleryItems.length === 0 && newItems.length > 0) newItems[0].isMain = true;
      setGalleryItems(prev => [...prev, ...newItems]);
    }
  };

  const nextImage = (e) => { e.stopPropagation(); setCurrentIndex((prev) => (prev + 1) % galleryItems.length); };
  const prevImage = (e) => { e.stopPropagation(); setCurrentIndex((prev) => (prev - 1 + galleryItems.length) % galleryItems.length); };

  const removeCurrentImage = (e) => {
    e.stopPropagation();
    const itemToRemove = galleryItems[currentIndex];
    if (itemToRemove.id) setIdsToDelete(prev => [...prev, itemToRemove.id]);
    if (editingProduct && itemToRemove.isOriginalMain) setShouldClearMainImage(true);
    setGalleryItems(prev => prev.filter((_, i) => i !== currentIndex));
    if (currentIndex >= galleryItems.length - 1) setCurrentIndex(Math.max(0, galleryItems.length - 2));
  };

  const handleStockChange = (e) => setStock(e.target.value.replace(/\D/g, ""));
  const handlePriceChange = (e) => setPrecio(formatCLP(e.target.value));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nombreNormalizado = nombre.trim().toLowerCase();
    const existeDuplicado = productos.some(p => 
        p.nombre.trim().toLowerCase() === nombreNormalizado &&
        (!editingProduct || p.id !== editingProduct.id)
    );

    if (existeDuplicado) {
        toast.error("Ya existe un producto con este nombre");
        return;
    }

    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("descripcion", descripcion);
    formData.append("precio", cleanCLP(precio));
    formData.append("stock", stock);
    formData.append("porcentaje_descuento", descuento);
    formData.append("categoria", categoria);
    formData.append("activo", activo ? 'True' : 'False');
    
    if (idsToDelete.length > 0) formData.append("ids_json", JSON.stringify(idsToDelete));
    
    const firstItem = galleryItems[0];
    if (firstItem && firstItem.file) {
        formData.append("imagen", firstItem.file);
    } else if (editingProduct && shouldClearMainImage) {
        formData.append("clear_main_image", "true");
    }
    galleryItems.forEach((item, index) => {
        if (item.file && index > 0) formData.append("imagenes_extra", item.file);
    });

    const url = editingProduct ? `${API_URL}/productos/${editingProduct.id}/` : `${API_URL}/productos/`;
    const method = editingProduct ? "PUT" : "POST";
    const loadingToast = toast.loading('Guardando...');

    try {
      const response = await fetch(url, {
        method: method,
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      toast.dismiss(loadingToast);
      if (response.ok) {
        toast.success(editingProduct ? "Producto actualizado" : "Producto creado");
        resetForm();
        fetchProductos();
      } else {
        toast.error("Error al guardar");
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Error de red");
    }
  };

  const handleEdit = (producto) => {
    setEditingProduct(producto);
    setShowCreateForm(true); 
    setNombre(producto.nombre);
    setDescripcion(producto.descripcion);
    setPrecio(formatCLP(producto.precio.toString()));
    setStock(producto.stock.toString());
    setDescuento(producto.porcentaje_descuento || 0);
    setCategoria(producto.categoria || "Otros");
    setActivo(producto.activo);
    setIdsToDelete([]); setShouldClearMainImage(false);
    const initialGallery = [];
    if (producto.imagen) {
        initialGallery.push({ id: null, url: getImageUrl(producto.imagen), file: null, isMain: true, isOriginalMain: true });
    }
    if (producto.imagenes && producto.imagenes.length > 0) {
        producto.imagenes.forEach(img => {
            initialGallery.push({ id: img.id, url: getImageUrl(img.imagen), file: null, isMain: false });
        });
    }
    setGalleryItems(initialGallery);
    setCurrentIndex(0);
    window.scrollTo(0, 0);
  };

  const resetForm = () => {
    setEditingProduct(null); 
    setNombre(""); setDescripcion(""); setPrecio(""); setStock(""); setDescuento(0);
    setCategoria("Otros"); setActivo(true); setGalleryItems([]); setIdsToDelete([]); setShouldClearMainImage(false);
    setCurrentIndex(0);
    setShowCreateForm(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex flex-col items-center relative">
      <div className="w-full max-w-6xl">
        
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
            <div>
               <h1 className="text-3xl font-bold tracking-wide">Gestión de Productos</h1>
               <p className="text-neutral-400">Inventario y control de stock.</p>
            </div>
        </div>


        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl mb-6 flex flex-col xl:flex-row justify-between items-center gap-4 shadow-lg">
            <div className="relative w-full xl:w-96">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
                <input 
                    type="text" 
                    className="bg-neutral-950 text-white w-full pl-10 pr-4 py-2 rounded-lg border border-neutral-700 focus:border-blue-500 focus:outline-none placeholder-neutral-600 transition" 
                    placeholder="Buscar producto, categoría..." 
                    value={searchTerm} 
                    onChange={(e) => setSearchTerm(e.target.value)} 
                />
            </div>

            <div className="flex gap-2 bg-neutral-950 p-1 rounded-lg border border-neutral-800">
                <button onClick={() => setFiltroEstado('todos')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition ${filtroEstado === 'todos' ? 'bg-blue-600 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'}`}>Todos</button>
                <button onClick={() => setFiltroEstado('activos')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition ${filtroEstado === 'activos' ? 'bg-green-600 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'}`}>Activos</button>
                <button onClick={() => setFiltroEstado('inactivos')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition ${filtroEstado === 'inactivos' ? 'bg-red-600 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'}`}>Inactivos</button>
            </div>
            
            {!showCreateForm && (
                <button 
                    onClick={() => setShowCreateForm(true)} 
                    className="w-full xl:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-blue-900/20 transition flex items-center justify-center gap-2 whitespace-nowrap"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    Crear Producto
                </button>
            )}
        </div>
        
        {showCreateForm && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start mb-12 animate-fade-in">
              <div className="lg:col-span-2 bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800">
                <div className="flex justify-between items-center border-b border-neutral-800 pb-4 mb-6">
                    <h2 className="text-xl font-semibold text-blue-400">{editingProduct ? "Editar Producto" : "Nuevo Producto"}</h2>
                    <button type="button" onClick={resetForm} className="text-neutral-400 hover:text-white transition text-sm">✕ Cerrar</button>
                </div>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2"><label className="block text-neutral-400 text-sm mb-1">Nombre</label><input className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded focus:border-blue-500 outline-none" value={nombre} onChange={(e) => setNombre(e.target.value)} required /></div>
                  <div><label className="block text-neutral-400 text-sm mb-1">Precio Base</label><input className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded focus:border-blue-500 outline-none" value={precio} onChange={handlePriceChange} required /></div>
                  <div><label className="block text-neutral-400 text-sm mb-1">Stock</label><input className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded focus:border-blue-500 outline-none" value={stock} onChange={handleStockChange} required /></div>
                  <div>
                      <label className="block text-neutral-400 text-sm mb-1">Descuento (%)</label>
                      <input type="number" min="0" max="100" className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded text-yellow-400 font-bold focus:border-blue-500 outline-none" value={descuento} onChange={(e) => setDescuento(e.target.value)} />
                  </div>
                  <div>
                      <label className="block text-neutral-400 text-sm mb-1">Categoría</label>
                      <select className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded text-white focus:border-blue-500 outline-none" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                          {CATEGORIAS.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                      </select>
                  </div>
                  <div className="md:col-span-2 mt-2 bg-neutral-800 p-3 rounded border border-neutral-700">
                     <label className="flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-blue-500"/>
                        <span className="text-sm font-medium text-white">Producto Visible en Tienda</span>
                     </label>
                  </div>
                  <div className="md:col-span-2"><label className="block text-neutral-400 text-sm mb-1">Descripción</label><textarea className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded focus:border-blue-500 outline-none" rows="4" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} /></div>
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleImageChange} />
                  <div className="md:col-span-2 flex gap-3 mt-4">
                      <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition shadow-lg shadow-blue-900/20">{editingProduct ? "Guardar Cambios" : "Crear Producto"}</button>
                      <button type="button" onClick={resetForm} className="bg-neutral-800 hover:bg-neutral-700 px-6 py-3 rounded-lg border border-neutral-700 font-medium transition">Cancelar</button>
                  </div>
                </form>
              </div>

              <div className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800 flex flex-col items-center sticky top-28 h-fit">
                    <h3 className="text-lg font-medium mb-4 text-neutral-300 w-full text-left border-b border-neutral-800 pb-2">Galería ({galleryItems.length})</h3>
                    <div onClick={() => fileInputRef.current.click()} className="relative w-full aspect-square bg-neutral-800 rounded-xl border-2 border-dashed border-neutral-700 flex items-center justify-center overflow-hidden mb-4 cursor-pointer hover:border-blue-500 transition group">
                        {galleryItems.length > 0 ? (
                            <img src={galleryItems[currentIndex].url} className="w-full h-full object-cover group-hover:opacity-80 transition" alt="" />
                        ) : (
                            <div className="text-center text-neutral-500">
                                <span className="text-4xl block mb-2">📷</span>
                                <span className="text-xs">Click para subir</span>
                            </div>
                        )}
                    </div>
                    
                    {galleryItems.length > 1 && (
                        <div className="flex gap-2 w-full mb-4">
                            <button type="button" onClick={prevImage} className="flex-1 bg-neutral-800 hover:bg-neutral-700 p-2 rounded border border-neutral-700">◀</button>
                            <button type="button" onClick={nextImage} className="flex-1 bg-neutral-800 hover:bg-neutral-700 p-2 rounded border border-neutral-700">▶</button>
                        </div>
                    )}
                    
                    {galleryItems.length > 0 && (
                        <button onClick={removeCurrentImage} className="w-full py-2 rounded bg-red-900/20 text-red-400 hover:bg-red-900/40 border border-red-900/50 text-xs font-bold transition">
                            Eliminar Imagen Actual
                        </button>
                    )}
                    
                    {galleryItems.length === 0 && (
                        <p className="text-xs text-neutral-500 text-center mt-2">Sube al menos una imagen para la portada.</p>
                    )}
              </div>
            </div>
        )}

        <div className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800 overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="text-neutral-400 text-xs uppercase tracking-wider border-b border-neutral-800">
                        <Th label="Producto" sortKey="nombre" />
                        <Th label="Precio" sortKey="precio" />
                        <Th label="Desc." sortKey="porcentaje_descuento" />
                        <Th label="Stock" sortKey="stock" className="text-center" align="center" />
                        <th className="p-4 font-medium text-right">Acciones</th>
                    </tr>
                </thead>
                <tbody>
                  {productosProcesados.map((prod) => (
                    <tr key={prod.id} className={`border-b border-neutral-800 transition ${!prod.activo ? 'bg-red-900/5' : 'hover:bg-neutral-800/30'}`}>
                      <td className="p-4 flex items-center gap-4">
                        <div className="w-10 h-10 bg-neutral-800 rounded-lg overflow-hidden flex-shrink-0 border border-neutral-700">{prod.imagen ? <img src={getImageUrl(prod.imagen)} className="w-full h-full object-cover" alt="" /> : null}</div>
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="font-bold text-white text-sm">{prod.nombre}</p>
                                {prod.veces_vendido > 0 && (
                                    <span title="Ventas Totales" className="text-[10px] bg-blue-900/30 text-blue-300 border border-blue-800 px-1.5 rounded font-mono cursor-help">
                                        ★ {prod.veces_vendido}
                                    </span>
                                )}
                            </div>
                            {!prod.activo ? <span className="text-[9px] text-red-400 font-bold uppercase tracking-wider">● Inactivo</span> : <span className="text-[9px] text-green-500 font-bold uppercase tracking-wider">● Activo</span>}
                        </div>
                      </td>
                      <td className="p-4 text-neutral-300 font-mono text-sm">${formatCLP(prod.precio.toString())}</td>
                      <td className="p-4 text-yellow-400 font-bold text-sm">{prod.porcentaje_descuento > 0 ? `-${prod.porcentaje_descuento}%` : <span className="text-neutral-600">-</span>}</td>
                      <td className="p-4 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${prod.stock === 0 ? 'bg-red-900/30 text-red-400' : 'text-neutral-300 bg-neutral-800'}`}>{prod.stock}</span>
                      </td>
                      <td className="p-4 text-right flex justify-end items-center gap-3">
                          <button onClick={() => handleEdit(prod)} className="text-blue-400 hover:text-blue-300 text-sm font-medium hover:underline">Editar</button>
                          <button 
                            onClick={() => requestToggle(prod)} 
                            className={`text-sm font-medium transition hover:underline ${prod.activo ? 'text-neutral-500 hover:text-neutral-300' : 'text-green-400 hover:text-green-300'}`}
                          >
                            {prod.activo ? "Ocultar" : "Publicar"}
                          </button>
                          <button onClick={() => requestDelete(prod)} className="text-red-500 hover:text-red-400 text-sm font-medium hover:underline ml-2">Eliminar</button>
                      </td>
                    </tr>
                  ))}
                  {productosProcesados.length === 0 && ( <tr><td colSpan="5" className="p-8 text-center text-neutral-500 text-sm">No se encontraron productos.</td></tr> )}
                </tbody>
            </table>
        </div>
      </div>

      {modalConfig.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="bg-neutral-900 border border-neutral-700 rounded-2xl p-6 max-w-md w-full shadow-2xl transform transition-all scale-100">
                <div className={`mb-4 w-12 h-12 rounded-full flex items-center justify-center ${modalConfig.type === 'danger' ? 'bg-red-900/30 text-red-500' : modalConfig.type === 'warning' ? 'bg-yellow-900/30 text-yellow-500' : 'bg-green-900/30 text-green-500'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={modalConfig.type === 'danger' ? "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" : "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"} />
                    </svg>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{modalConfig.title}</h3>
                <p className="text-neutral-400 mb-6 text-sm leading-relaxed">{modalConfig.message}</p>
                <div className="flex gap-3 justify-end">
                    <button onClick={closeModal} className="px-4 py-2 rounded-lg bg-neutral-800 text-white hover:bg-neutral-700 transition font-medium text-sm">Cancelar</button>
                    <button 
                        onClick={confirmAction} 
                        className={`px-4 py-2 rounded-lg text-white font-bold transition shadow-lg text-sm ${modalConfig.type === 'danger' ? 'bg-red-600 hover:bg-red-700 shadow-red-900/20' : modalConfig.type === 'warning' ? 'bg-yellow-600 hover:bg-yellow-700 shadow-yellow-900/20' : 'bg-green-600 hover:bg-green-700 shadow-green-900/20'}`}
                    >
                        Confirmar
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}

export default NewPost;
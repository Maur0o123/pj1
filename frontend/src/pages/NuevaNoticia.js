import React, { useState, useEffect, useRef } from "react";
import API_URL from "../api";
import toast from 'react-hot-toast';
import { useAuth } from "../AuthContext";

const getImageUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const formatFecha = (isoString) => {
  const date = new Date(isoString);
  return date.toLocaleDateString("es-CL", { day: 'numeric', month: 'numeric', year: 'numeric' });
};

function NuevaNoticia() {
  const [noticias, setNoticias] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [titulo, setTitulo] = useState("");
  const [contenido, setContenido] = useState("");
  const [etiqueta, setEtiqueta] = useState("Aviso");
  const [imagen, setImagen] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);
  const { authToken } = useAuth();

  const fetchNoticias = async () => {
    try {
      const res = await fetch(`${API_URL}/noticias/`);
      if (res.ok) setNoticias(await res.json());
    } catch (error) { console.error("Error:", error); }
  };

  useEffect(() => { fetchNoticias(); }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImagen(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!titulo || !contenido) return toast.error("Faltan datos obligatorios");
    const formData = new FormData();
    formData.append("titulo", titulo);
    formData.append("contenido", contenido);
    formData.append("etiqueta", etiqueta);
    if (imagen) formData.append("imagen", imagen);

    setLoading(true);
    const loadingToast = toast.loading(editingId ? "Actualizando..." : "Publicando...");
    const url = editingId ? `${API_URL}/noticias/${editingId}/` : `${API_URL}/noticias/`;
    const method = editingId ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method: method,
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });
      toast.dismiss(loadingToast);
      if (response.ok) {
        toast.success(editingId ? "Noticia actualizada" : "Noticia publicada");
        resetForm();
        fetchNoticias();
      } else {
        await response.json();
        toast.error("Error al guardar");
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Error de conexión");
    } finally {
        setLoading(false);
    }
  };

  const handleEdit = (noticia) => {
    setEditingId(noticia.id);
    setTitulo(noticia.titulo);
    setContenido(noticia.contenido);
    setEtiqueta(noticia.etiqueta);
    setPreviewUrl(noticia.imagen ? getImageUrl(noticia.imagen) : null);
    setImagen(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast("Modo edición activado", { icon: '✏️' });
  };

  const handleDelete = async (id) => {
    if(!window.confirm("¿Eliminar esta noticia permanentemente?")) return;
    try {
      const res = await fetch(`${API_URL}/noticias/${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        toast.success("Noticia eliminada");
        fetchNoticias();
        if(editingId === id) resetForm();
      } else {
        toast.error("Error al eliminar");
      }
    } catch (error) { toast.error("Error de red"); }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitulo("");
    setContenido("");
    setEtiqueta("Aviso");
    setImagen(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex flex-col items-center">
      <div className="w-full max-w-6xl">
        <h1 className="text-3xl font-bold mb-8 text-center tracking-wide">Gestión de Novedades</h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-1 bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800 sticky top-24">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-blue-400">{editingId ? "Editar Noticia" : "Nueva Noticia"}</h2>
              {editingId && <button onClick={resetForm} className="text-xs text-neutral-400 hover:text-white underline">Cancelar Edición</button>}
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1 uppercase font-bold">Título</label>
                <input className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded focus:border-blue-500 text-white outline-none transition" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Título llamativo" required />
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1 uppercase font-bold">Etiqueta</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Aviso', 'Evento', 'Promo', 'Fitness'].map(tag => (
                    <button key={tag} type="button" onClick={() => setEtiqueta(tag)} className={`py-1.5 text-xs font-bold rounded border transition ${etiqueta === tag ? 'bg-blue-600 border-blue-500 text-white' : 'bg-neutral-800 border-neutral-700 text-neutral-500 hover:bg-neutral-700'}`}>
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1 uppercase font-bold">Contenido</label>
                <textarea className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded focus:border-blue-500 text-white h-32 resize-none outline-none transition" value={contenido} onChange={(e) => setContenido(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1 uppercase font-bold">Imagen</label>
                <div onClick={() => fileInputRef.current.click()} className="h-32 border-2 border-dashed border-neutral-700 rounded-lg flex items-center justify-center cursor-pointer hover:border-blue-500 transition overflow-hidden relative group bg-neutral-800">
                  {previewUrl ? (
                    <>
                      <img src={previewUrl} alt="Preview" className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/50 text-white text-xs font-bold transition">Cambiar</div>
                    </>
                  ) : <span className="text-neutral-500 text-xs">Click para subir</span>}
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageChange} />
              </div>
              <button type="submit" disabled={loading} className={`w-full text-white py-3 rounded-lg font-bold shadow-lg disabled:opacity-50 transition ${editingId ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                {loading ? "Procesando..." : (editingId ? "Actualizar Noticia" : "Publicar Noticia")}
              </button>
            </form>
          </div>
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold text-white mb-4 border-b border-neutral-800 pb-2">Historial de Publicaciones ({noticias.length})</h2>
            {noticias.length === 0 ? (
              <div className="text-center py-10 bg-neutral-900 rounded-xl border border-neutral-800 border-dashed">
                <p className="text-neutral-500">No hay noticias publicadas.</p>
              </div>
            ) : (
              noticias.map((noticia) => (
                <div key={noticia.id} className={`bg-neutral-900 border rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start transition ${editingId === noticia.id ? 'border-blue-500 bg-blue-900/10' : 'border-neutral-800 hover:border-neutral-600'}`}>
                  <div className="w-full sm:w-32 h-32 flex-shrink-0 bg-neutral-800 rounded-lg overflow-hidden border border-neutral-700">
                    {noticia.imagen ? <img src={getImageUrl(noticia.imagen)} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">Sin Foto</div>}
                  </div>
                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${noticia.etiqueta === 'Promo' ? 'bg-green-900/30 text-green-400 border-green-800' : noticia.etiqueta === 'Evento' ? 'bg-purple-900/30 text-purple-400 border-purple-800' : 'bg-blue-900/30 text-blue-400 border-blue-800'}`}>
                          {noticia.etiqueta}
                        </span>
                        <span className="text-xs text-neutral-500">{formatFecha(noticia.creado_en)}</span>
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-white truncate mb-1">{noticia.titulo}</h3>
                    <p className="text-sm text-neutral-400 line-clamp-2">{noticia.contenido}</p>
                    <div className="flex gap-3 mt-4">
                      <button onClick={() => handleEdit(noticia)} className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        Editar
                      </button>
                      <button onClick={() => handleDelete(noticia.id)} className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default NuevaNoticia;
import React, { useState, useEffect, useRef } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';

const getImageUrl = (path) => {
  if (!path) return "https://placehold.co/400x500/1a1a1a/666?text=Sin+Foto";
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const TrainerModal = ({ trainer, onClose }) => {
  if (!trainer) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-fade-in" onClick={onClose}>
      <div className="bg-neutral-900/90 border border-white/10 w-full max-w-5xl rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(37,99,235,0.2)] flex flex-col md:flex-row max-h-[90vh] h-auto relative" onClick={e => e.stopPropagation()}>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="w-full md:w-2/5 h-64 md:h-auto relative flex-shrink-0 bg-black">
          <img src={getImageUrl(trainer.foto)} alt={trainer.nombre} className="w-full h-full object-cover opacity-90" />
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-neutral-900/90"></div>
        </div>
        <div className="flex-1 flex flex-col min-h-0 relative z-10">
          <div className="flex-none p-6 md:p-8 border-b border-white/5 flex justify-between items-start">
            <div>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-1 tracking-tight">{trainer.nombre}</h2>
              <p className="text-blue-400 font-bold uppercase tracking-widest text-xs md:text-sm glow-text">{trainer.especialidad}</p>
            </div>
            <button onClick={onClose} className="text-neutral-400 hover:text-white transition p-2 hover:bg-white/10 rounded-full flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-8">
            <h3 className="text-neutral-500 text-xs font-bold uppercase tracking-widest mb-4 border-l-2 border-blue-500 pl-3">Sobre mí</h3>
            <div className="prose prose-invert prose-lg text-neutral-300 leading-relaxed whitespace-pre-line break-words max-w-none font-light">
              {trainer.descripcion || "Sin biografía disponible."}
            </div>
            <div className="mt-10 pt-6 border-t border-white/5">
              <h3 className="text-neutral-500 text-xs font-bold uppercase tracking-widest mb-4 border-l-2 border-pink-500 pl-3">Conectemos</h3>
              <div className="flex flex-wrap gap-3">
                {trainer.telefono && (
                  <a href={`tel:${trainer.telefono}`} className="flex items-center gap-3 bg-white/5 hover:bg-green-500/20 text-white px-5 py-3 rounded-xl transition border border-white/10 hover:border-green-500 group">
                    <svg className="w-5 h-5 text-green-500 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                    <span className="font-mono font-bold">{trainer.telefono}</span>
                  </a>
                )}
                {trainer.instagram && (
                  <a href={`https://instagram.com/${trainer.instagram}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-white/5 hover:bg-pink-500/20 text-white px-5 py-3 rounded-xl transition border border-white/10 hover:border-pink-500 group">
                    <svg className="w-5 h-5 text-pink-500 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                    Instagram
                  </a>
                )}
                {trainer.tiktok && (
                  <a href={`https://tiktok.com/@${trainer.tiktok}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-white/5 hover:bg-black/50 text-white px-5 py-3 rounded-xl transition border border-white/10 hover:border-white group">
                    <svg className="w-5 h-5 text-white group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.03 5.84-.02 8.75-.08 1.46-.54 2.94-1.34 4.22-2.38 3.62-7.63 3.93-10.34 1.14-2.61-2.7-2.06-7.28 1.3-9.31 1.67-1.03 3.8-1.08 5.56-.25l1.6-2.65c-2.08-1.27-4.57-1.43-6.88-.76-4.97 1.34-7.8 6.93-5.74 11.46 2.07 4.65 8.04 6.55 12.38 4.1 2.85-1.62 4.54-4.7 4.54-7.98v-10.02c1.47-.12 2.86-.69 4.03-1.58 1.02-.77 1.83-1.76 2.42-2.89H12.52v.02z"/></svg>
                    TikTok
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function Entrenadores() {
  const [entrenadores, setEntrenadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [nombre, setNombre] = useState("");
  const [especialidad, setEspecialidad] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [telefono, setTelefono] = useState("");
  const [instagram, setInstagram] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [foto, setFoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);
  const { authToken, userRole } = useAuth();
  const isAdmin = userRole === 'admin';

  const fetchEntrenadores = async () => {
    try {
      const res = await fetch(`${API_URL}/entrenadores/`);
      if (res.ok) setEntrenadores(await res.json());
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { fetchEntrenadores(); }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFoto(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading(isEditing ? "Actualizando..." : "Guardando...");
    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("especialidad", especialidad);
    formData.append("descripcion", descripcion);
    formData.append("telefono", telefono);
    formData.append("instagram", instagram);
    formData.append("tiktok", tiktok);
    if (foto) formData.append("foto", foto);
    const url = isEditing ? `${API_URL}/entrenadores/${editingId}/` : `${API_URL}/entrenadores/`;
    const method = isEditing ? "PATCH" : "POST";
    try {
      const res = await fetch(url, { method: method, headers: { Authorization: `Bearer ${authToken}` }, body: formData });
      toast.dismiss(loadingToast);
      if (res.ok) {
        toast.success(isEditing ? "Entrenador actualizado" : "Entrenador agregado");
        resetForm();
        fetchEntrenadores();
      } else {
        toast.error("Error al guardar");
      }
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error("Error de conexión");
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm("¿Eliminar a este entrenador?")) return;
    try {
      await fetch(`${API_URL}/entrenadores/${id}/`, { method: "DELETE", headers: { Authorization: `Bearer ${authToken}` } });
      toast.success("Eliminado");
      fetchEntrenadores();
    } catch (e) { toast.error("Error"); }
  };

  const handleEdit = (e, ent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditingId(ent.id);
    setNombre(ent.nombre);
    setEspecialidad(ent.especialidad);
    setDescripcion(ent.descripcion || "");
    setTelefono(ent.telefono || "");
    setInstagram(ent.instagram || "");
    setTiktok(ent.tiktok || "");
    setPreviewUrl(getImageUrl(ent.foto));
    setFoto(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setIsEditing(false); setEditingId(null); setNombre(""); setEspecialidad(""); setDescripcion("");
    setTelefono(""); setInstagram(""); setTiktok(""); setFoto(null); setPreviewUrl(null); setShowForm(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen relative bg-neutral-950 text-white overflow-x-hidden">
      <div className="fixed inset-0 z-0">
         <img src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80" alt="Gym Background" className="w-full h-full object-cover"/>
         <div className="absolute inset-0 bg-gradient-to-b from-neutral-950 via-neutral-900/90 to-neutral-950"></div>
         <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-blue-900/20 to-purple-900/20 mix-blend-overlay"></div>
      </div>
      <div className="relative z-10 p-6 flex flex-col items-center">
        <div className="w-full max-w-7xl">
            <TrainerModal trainer={selectedTrainer} onClose={() => setSelectedTrainer(null)} />
            <div className="text-center mb-16 pt-8">
                <span className="inline-block py-1 px-3 rounded-full bg-blue-600/20 text-blue-400 text-xs font-bold tracking-widest uppercase border border-blue-600/30 mb-4 backdrop-blur-sm">Profesionales de Elite</span>
                <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tighter drop-shadow-2xl">Nuestro <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-500">Equipo</span></h1>
                <p className="text-neutral-300 max-w-3xl mx-auto text-lg font-light leading-relaxed">Conoce a nuestros expertos dedicados a transformar tu vida. Cada miembro de nuestro equipo combina pasión, conocimiento y experiencia para diseñar planes personalizados que te llevarán a superar tus límites.</p>
            </div>
            {isAdmin && (
                <div className="mb-16 max-w-4xl mx-auto">
                    {!showForm ? (
                        <button onClick={() => setShowForm(true)} className="w-full py-6 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl hover:scale-[1.02] transition-all shadow-[0_0_30px_rgba(37,99,235,0.3)] group relative overflow-hidden">
                            <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-700 transform -skew-x-12 -translate-x-full"></div>
                            <span className="relative z-10 font-bold text-white text-lg flex items-center justify-center gap-3"><span className="text-2xl">✨</span> Agregar Nuevo Entrenador</span>
                        </button>
                    ) : (
                        <div className="bg-neutral-900/90 border border-white/10 p-8 rounded-3xl shadow-2xl backdrop-blur-md animate-fade-in">
                            <div className="flex justify-between mb-8">
                                <h2 className="text-2xl font-bold text-white">{isEditing ? "Editar Entrenador" : "Nuevo Entrenador"}</h2>
                                <button onClick={resetForm} className="text-sm text-red-400 hover:text-red-300 font-medium">✕ Cancelar</button>
                            </div>
                            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs text-neutral-400 font-bold uppercase ml-1">Fotografía</label>
                                    <div onClick={() => fileInputRef.current.click()} className="flex-1 min-h-[300px] bg-black/40 border-2 border-dashed border-neutral-600 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-blue-500/5 transition relative group overflow-hidden">
                                        {previewUrl ? <img src={previewUrl} className="w-full h-full object-cover absolute inset-0" alt="Preview"/> : <div className="text-center space-y-2"><span className="text-4xl block">📸</span><span className="text-neutral-500 text-sm font-medium">Click para subir</span></div>}
                                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition font-bold text-white tracking-widest">CAMBIAR</div>
                                    </div>
                                    <input type="file" ref={fileInputRef} className="hidden" onChange={handleImageChange} accept="image/*" />
                                </div>
                                <div className="space-y-5">
                                    <div><label className="text-xs text-neutral-400 font-bold uppercase ml-1">Nombre</label><input className="w-full bg-black/40 border border-neutral-700 p-4 rounded-xl text-white focus:border-blue-500 outline-none transition" placeholder="Nombre Completo" value={nombre} onChange={e => setNombre(e.target.value)} required /></div>
                                    <div><label className="text-xs text-neutral-400 font-bold uppercase ml-1">Especialidad</label><input className="w-full bg-black/40 border border-neutral-700 p-4 rounded-xl text-white focus:border-blue-500 outline-none transition" placeholder="Ej: Crossfit" value={especialidad} onChange={e => setEspecialidad(e.target.value)} required /></div>
                                    <div><label className="text-xs text-neutral-400 font-bold uppercase ml-1">Biografía</label><textarea className="w-full bg-black/40 border border-neutral-700 p-4 rounded-xl text-white focus:border-blue-500 outline-none h-32 resize-none custom-scrollbar transition" placeholder="Historia del entrenador..." value={descripcion} onChange={e => setDescripcion(e.target.value)} /></div>
                                    <div><label className="text-xs text-neutral-400 font-bold uppercase ml-1">Contacto</label><input className="w-full bg-black/40 border border-neutral-700 p-4 rounded-xl text-white focus:border-blue-500 outline-none transition" placeholder="Teléfono" value={telefono} onChange={e => setTelefono(e.target.value)} /></div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div><label className="text-xs text-neutral-400 font-bold uppercase ml-1">IG (User)</label><input className="w-full bg-black/40 border border-neutral-700 p-4 rounded-xl text-white focus:border-blue-500 outline-none transition" placeholder="usuario" value={instagram} onChange={e => setInstagram(e.target.value)} /></div>
                                        <div><label className="text-xs text-neutral-400 font-bold uppercase ml-1">TT (User)</label><input className="w-full bg-black/40 border border-neutral-700 p-4 rounded-xl text-white focus:border-blue-500 outline-none transition" placeholder="usuario" value={tiktok} onChange={e => setTiktok(e.target.value)} /></div>
                                    </div>
                                </div>
                                <button type="submit" className="md:col-span-2 w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-xl font-bold shadow-lg transition text-lg hover:shadow-blue-500/40">{isEditing ? "Actualizar" : "Guardar"}</button>
                            </form>
                        </div>
                    )}
                </div>
            )}
            {loading ? <p className="text-center text-neutral-500 animate-pulse">Cargando staff...</p> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 mb-24">
                    {entrenadores.map((ent) => (
                        <div key={ent.id} onClick={() => setSelectedTrainer(ent)} className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl overflow-hidden hover:border-blue-500/50 transition-all duration-500 hover:shadow-[0_0_30px_rgba(59,130,246,0.15)] hover:-translate-y-3 cursor-pointer flex flex-col h-full">
                            <div className="h-[400px] overflow-hidden relative">
                                <img src={getImageUrl(ent.foto)} alt={ent.nombre} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 group-hover:rotate-1" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity duration-500"></div>
                                <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black via-black/80 to-transparent">
                                    <h3 className="text-3xl font-black text-white mb-1 drop-shadow-md">{ent.nombre}</h3>
                                    <p className="text-blue-400 font-bold uppercase tracking-widest text-xs">{ent.especialidad}</p>
                                </div>
                            </div>
                            <div className="p-6 flex flex-col flex-grow bg-black/20 relative">
                                <div className="mb-6 flex-grow relative pl-4 border-l-2 border-white/20">
                                    {ent.descripcion ? <p className="text-neutral-400 text-sm line-clamp-3 italic leading-relaxed break-words">"{ent.descripcion}"</p> : <p className="text-neutral-600 text-sm italic">Sin descripción disponible.</p>}
                                </div>
                                <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                                    <span className="text-xs font-bold text-white/80 uppercase tracking-wider flex items-center gap-2 group-hover:text-blue-400 transition-colors">Ver Perfil Completo <span className="text-lg">→</span></span>
                                </div>
                                {isAdmin && (
                                    <div className="absolute top-4 right-4 flex gap-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <button onClick={(e) => handleEdit(e, ent)} className="bg-blue-600 text-white p-2 rounded-full shadow-lg hover:scale-110 transition"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>
                                        <button onClick={(e) => handleDelete(e, ent.id)} className="bg-red-600 text-white p-2 rounded-full shadow-lg hover:scale-110 transition"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <div className="mt-20 mb-12 border-t border-white/10 pt-16">
                <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Nuestra Filosofía</h2>
                    <p className="text-neutral-400 max-w-2xl mx-auto">Más que entrenadores, somos mentores comprometidos con tu evolución.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="bg-white/5 backdrop-blur p-8 rounded-3xl border border-white/5 text-center hover:bg-white/10 transition duration-300">
                        <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-3xl">🎓</div>
                        <h3 className="text-xl font-bold text-white mb-3">Certificación Experta</h3>
                        <p className="text-neutral-400 text-sm leading-relaxed">Todos nuestros entrenadores cuentan con certificaciones internacionales y actualización constante en ciencias del deporte.</p>
                    </div>
                    <div className="bg-white/5 backdrop-blur p-8 rounded-3xl border border-white/5 text-center hover:bg-white/10 transition duration-300">
                        <div className="w-16 h-16 bg-purple-600/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-3xl">🔥</div>
                        <h3 className="text-xl font-bold text-white mb-3">Pasión por Enseñar</h3>
                        <p className="text-neutral-400 text-sm leading-relaxed">No solo te decimos qué hacer, te enseñamos el por qué. Buscamos que entiendas tu cuerpo y disfrutes el proceso.</p>
                    </div>
                    <div className="bg-white/5 backdrop-blur p-8 rounded-3xl border border-white/5 text-center hover:bg-white/10 transition duration-300">
                        <div className="w-16 h-16 bg-green-600/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-3xl">🤝</div>
                        <h3 className="text-xl font-bold text-white mb-3">Compromiso Real</h3>
                        <p className="text-neutral-400 text-sm leading-relaxed">Tu meta es nuestra meta. Creamos un ambiente de apoyo mutuo donde celebramos cada uno de tus logros.</p>
                    </div>
                </div>
            </div>
        </div>
      </div>
      <style jsx>{`
        .animate-fade-in { animation: fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .glow-text { text-shadow: 0 0 20px rgba(59, 130, 246, 0.5); }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #4b5563; border-radius: 10px; }
      `}</style>
    </div>
  );
}

export default Entrenadores;
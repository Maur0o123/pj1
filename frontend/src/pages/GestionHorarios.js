import React, { useState, useEffect, useCallback } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';

const generateTimeOptions = () => {
  const options = [];
  for (let i = 8; i <= 22; i++) {
    const hour = i.toString().padStart(2, '0');
    options.push(`${hour}:00`);
    if (i !== 22) options.push(`${hour}:30`);
  }
  return options;
};

const TIME_SLOTS = generateTimeOptions();

function GestionHorarios() {
  const { authToken } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [clases, setClases] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [fecha, setFecha] = useState("");
  const [horaInicio, setHoraInicio] = useState("08:00");
  const [horaFin, setHoraFin] = useState("09:00");
  const [actividad, setActividad] = useState("Entrenamiento Personalizado");

  useEffect(() => {
    const fetchUsers = async () => {
      setLoadingUsers(true);
      try {
        const res = await fetch(`${API_URL}/usuarios/?plan_nombre=Plan Pro`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (res.ok) {
          const data = await res.json();
          setUsuarios(data);
          if(data.length === 0) toast("No hay usuarios activos con Plan Pro", { icon: "ℹ️" });
        }
      } catch(e) { 
        console.error(e); 
        toast.error("Error cargando usuarios Pro");
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, [authToken]);

  const fetchClasesUsuario = useCallback(async (userId) => {
    if (!userId) return;
    try {
      const res = await fetch(`${API_URL}/clases/?cliente_id=${userId}`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (res.ok) setClases(await res.json());
    } catch(e) { console.error(e); }
  }, [authToken]);

  useEffect(() => {
    if (selectedUser) {
      fetchClasesUsuario(selectedUser);
      resetForm();
    } else {
      setClases([]);
    }
  }, [selectedUser, fetchClasesUsuario]);

  const handleInicioChange = (e) => {
    const nuevoInicio = e.target.value;
    setHoraInicio(nuevoInicio);
    if (nuevoInicio >= horaFin) {
      const index = TIME_SLOTS.indexOf(nuevoInicio);
      if (index + 2 < TIME_SLOTS.length) {
        setHoraFin(TIME_SLOTS[index + 2]);
      } else if (index + 1 < TIME_SLOTS.length) {
        setHoraFin(TIME_SLOTS[index + 1]);
      }
    }
  };

  const handleEdit = (clase) => {
    setEditingId(clase.id);
    setFecha(clase.fecha);
    setHoraInicio(clase.hora_inicio.slice(0,5));
    setHoraFin(clase.hora_fin.slice(0,5));
    setActividad(clase.actividad);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast("Modo edición activado", { icon: '✏️' });
  };

  const resetForm = () => {
    setEditingId(null);
    setFecha("");
    setHoraInicio("08:00");
    setHoraFin("09:00");
    setActividad("Entrenamiento Personalizado");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUser) return toast.error("Selecciona un cliente primero");
    if (horaInicio >= horaFin) return toast.error("La hora de término debe ser después del inicio.");
    const loadingToast = toast.loading(editingId ? "Actualizando..." : "Agendando y Notificando...");
    const url = editingId ? `${API_URL}/clases/${editingId}/` : `${API_URL}/clases/`;
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          cliente: selectedUser,
          fecha,
          hora_inicio: horaInicio,
          hora_fin: horaFin,
          actividad,
          notificar_solo_a_usuario_id: selectedUser,
          tipo_notificacion: "INDIVIDUAL",
          mensaje_privado: true
        })
      });
      toast.dismiss(loadingToast);
      if (res.ok) {
        toast.success(editingId ? "Clase actualizada" : `Clase agendada. Notificación enviada solo al usuario.`);
        fetchClasesUsuario(selectedUser);
        resetForm();
      } else {
        toast.error("Error al guardar. Revisa los datos.");
      }
    } catch(e) {
      toast.dismiss(loadingToast);
      toast.error("Error de red");
    }
  };

  const handleDelete = async (id) => {
    if(!window.confirm("¿Borrar clase? Esto eliminará el registro.")) return;
    try {
      await fetch(`${API_URL}/clases/${id}/`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
      toast.success("Clase cancelada");
      fetchClasesUsuario(selectedUser);
      if (editingId === id) resetForm();
    } catch(e) { toast.error("Error"); }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex flex-col items-center">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">Gestión de Horarios</h1>
          <span className="text-yellow-500 font-bold text-sm tracking-widest uppercase border border-yellow-500/50 bg-yellow-900/20 px-3 py-1 rounded-full mt-2 inline-block">Exclusivo Plan Pro</span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 shadow-lg sticky top-24">
            <div className="mb-6">
              <label className="block text-sm mb-2 text-neutral-400 font-bold">Seleccionar Cliente Pro</label>
              {loadingUsers ? (
                <p className="text-sm text-neutral-500 animate-pulse">Buscando usuarios Pro...</p>
              ) : (
                <select className="w-full p-3 bg-neutral-800 border border-neutral-600 rounded text-white focus:border-yellow-500 outline-none" onChange={(e) => setSelectedUser(e.target.value)} value={selectedUser || ""} disabled={!!editingId}>
                  <option value="">-- Clientes con Plan Pro --</option>
                  {usuarios.map(u => (
                    <option key={u.id} value={u.id}>{u.nombre} {u.apellidos} ({u.username})</option>
                  ))}
                </select>
              )}
              {!loadingUsers && usuarios.length === 0 && (<p className="text-xs text-red-400 mt-2">No hay clientes con "Plan Pro" activo.</p>)}
            </div>
            {selectedUser && (
              <form onSubmit={handleSubmit} className="space-y-5 border-t border-neutral-800 pt-6 animate-fadeIn">
                <div className="flex justify-between items-center">
                  <h3 className={`font-bold text-lg ${editingId ? 'text-yellow-500' : 'text-blue-400'}`}>{editingId ? "Editar Clase" : "Agendar Privadamente"}</h3>
                  {editingId && (<button type="button" onClick={resetForm} className="text-xs text-neutral-400 hover:text-white underline">Cancelar</button>)}
                </div>
                <div>
                  <label className="block text-xs mb-1 text-neutral-400 uppercase font-bold">Fecha</label>
                  <input type="date" required className="w-full bg-neutral-800 p-2.5 rounded border border-neutral-600 text-white focus:border-blue-500 outline-none" value={fecha} onChange={e => setFecha(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs mb-1 text-neutral-400 uppercase font-bold">Inicio</label>
                    <select className="w-full bg-neutral-800 p-2.5 rounded border border-neutral-600 text-white focus:border-blue-500 outline-none" value={horaInicio} onChange={handleInicioChange}>
                      {TIME_SLOTS.map(time => (<option key={`start-${time}`} value={time}>{time}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs mb-1 text-neutral-400 uppercase font-bold">Fin</label>
                    <select className="w-full bg-neutral-800 p-2.5 rounded border border-neutral-600 text-white focus:border-blue-500 outline-none" value={horaFin} onChange={e => setHoraFin(e.target.value)}>
                      {TIME_SLOTS.map(time => (<option key={`end-${time}`} value={time} disabled={time <= horaInicio}>{time}</option>))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs mb-1 text-neutral-400 uppercase font-bold">Actividad</label>
                  <input type="text" className="w-full bg-neutral-800 p-2.5 rounded border border-neutral-600 text-white focus:border-blue-500 outline-none" value={actividad} onChange={e => setActividad(e.target.value)} placeholder="Ej: Pesas, Cardio, CrossFit..." />
                </div>
                <button type="submit" className={`w-full text-white py-3 rounded-lg font-bold shadow-md transition-all ${editingId ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                  {editingId ? "Actualizar Clase" : "Confirmar y Notificar al Usuario"}
                </button>
                <p className="text-[10px] text-center text-neutral-500 mt-2">Se enviará una notificación únicamente a este usuario.</p>
              </form>
            )}
          </div>
          <div className="lg:col-span-2 bg-neutral-900 p-6 rounded-xl border border-neutral-800 min-h-[500px]">
            <h2 className="text-xl font-bold mb-6 border-b border-neutral-800 pb-2">{selectedUser ? "Horario Actual del Cliente" : "Selecciona un cliente Pro..."}</h2>
            {selectedUser && (
              <div className="space-y-3">
                {clases.length === 0 && (
                  <div className="text-center py-10 text-neutral-500 bg-neutral-800/30 rounded-lg border border-dashed border-neutral-700"><p>No hay clases agendadas para este usuario.</p></div>
                )}
                {clases.map(clase => (
                  <div key={clase.id} className={`flex justify-between items-center p-4 rounded-lg border transition group ${editingId === clase.id ? 'bg-blue-900/20 border-blue-500' : 'bg-neutral-800 border-neutral-700 hover:border-neutral-500'}`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        <p className="font-bold text-white">{clase.actividad}</p>
                        {editingId === clase.id && <span className="text-xs text-blue-400 font-bold ml-2 animate-pulse">EDITANDO</span>}
                      </div>
                      <p className="text-sm text-blue-400 mt-1 pl-4">{clase.fecha} <span className="text-neutral-500">|</span> {clase.hora_inicio.slice(0,5)} - {clase.hora_fin.slice(0,5)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(clase)} disabled={!!editingId} className="text-blue-400 hover:text-blue-300 text-xs font-semibold border border-blue-900/0 hover:border-blue-500/50 px-3 py-1.5 rounded transition bg-blue-900/10 hover:bg-blue-900/30 disabled:opacity-30 disabled:cursor-not-allowed">Modificar</button>
                      <button onClick={() => handleDelete(clase.id)} disabled={!!editingId} className="text-red-500 hover:text-red-400 text-xs font-semibold border border-red-900/0 hover:border-red-500/50 px-3 py-1.5 rounded transition bg-red-900/10 hover:bg-red-900/30 disabled:opacity-30 disabled:cursor-not-allowed">Cancelar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <style jsx>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
}

export default GestionHorarios;
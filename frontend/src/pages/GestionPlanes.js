import React, { useState, useEffect, useCallback } from "react";
import API_URL from "../api";

const formatCLP = (value) => {
  const cleanValue = (value || "0").toString().replace(/\D/g, "");
  if (cleanValue === "") return "";
  return new Intl.NumberFormat("es-CL").format(parseInt(cleanValue, 10));
};

const cleanCLP = (formattedValue) => formattedValue.toString().replace(/\./g, "");

function GestionPlanes() {
  const [planes, setPlanes] = useState([]);
  const [editingPlan, setEditingPlan] = useState(null);
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [duracion, setDuracion] = useState(1);
  const [tipoDuracion, setTipoDuracion] = useState("meses");
  const [descripcion, setDescripcion] = useState("");
  const token = localStorage.getItem("token");

  const fetchPlanes = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/planes/`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setPlanes(await res.json());
    } catch (err) { console.error("Error de red:", err); }
  }, [token]);

  useEffect(() => { fetchPlanes(); }, [fetchPlanes]);

  const handleEdit = (plan) => {
    setEditingPlan(plan);
    setNombre(plan.nombre);
    setPrecio(formatCLP(plan.precio));
    setDuracion(plan.duracion_meses);
    setTipoDuracion(plan.tipo_duracion || "meses");
    setDescripcion(plan.descripcion || "");
  };

  const handleCancel = () => {
    setEditingPlan(null);
    setNombre("");
    setPrecio("");
    setDuracion(1);
    setTipoDuracion("meses");
    setDescripcion("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { 
        nombre, 
        precio: cleanCLP(precio), 
        duracion_meses: duracion, 
        tipo_duracion: tipoDuracion, 
        descripcion 
    };

    try {
      const url = editingPlan ? `${API_URL}/planes/${editingPlan.id}/` : `${API_URL}/planes/`;
      const method = editingPlan ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        fetchPlanes();
        handleCancel();
      } else { console.error("Error al guardar plan:", res.status); }
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (planId) => {
    if (!window.confirm("¿Seguro quieres eliminar este plan?")) return;
    try {
      const res = await fetch(`${API_URL}/planes/${planId}/`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) fetchPlanes();
      else console.error("Error al eliminar plan:", res.status);
    } catch (err) { console.error(err); }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6">
      <h1 className="text-3xl font-bold mb-8 text-center">Gestión de Planes</h1>
      <div className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800 mb-8 max-w-3xl mx-auto">
        <h2 className="text-xl font-semibold mb-4">{editingPlan ? `Editar Plan: ${editingPlan.nombre}` : "Crear Plan"}</h2>
        <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSubmit}>
          
          <input 
            placeholder="Nombre del Plan" 
            value={nombre} 
            onChange={(e) => setNombre(e.target.value)} 
            className="p-2 rounded bg-neutral-800 border border-neutral-700 focus:border-blue-500 outline-none transition" 
            required 
          />
          
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">$</span>
            <input 
                type="text" 
                inputMode="numeric" 
                placeholder="Precio" 
                value={precio} 
                onChange={(e) => setPrecio(formatCLP(e.target.value))} 
                className="w-full p-2 pl-6 rounded bg-neutral-800 border border-neutral-700 focus:border-blue-500 outline-none transition" 
                required 
            />
          </div>
          
          <div className="flex gap-2">
            <input 
                type="number" 
                placeholder="Cantidad" 
                value={duracion} 
                onChange={(e) => setDuracion(e.target.value)} 
                className="w-2/3 p-2 rounded bg-neutral-800 border border-neutral-700 focus:border-blue-500 outline-none transition" 
                min="1" 
                required 
            />
            <select 
                value={tipoDuracion} 
                onChange={(e) => setTipoDuracion(e.target.value)}
                className="w-1/3 p-2 rounded bg-neutral-800 border border-neutral-700 text-white focus:border-blue-500 outline-none transition cursor-pointer"
            >
                <option value="meses">Meses</option>
                <option value="minutos">Minutos</option>
            </select>
          </div>

          <textarea 
            placeholder="Descripción del plan..." 
            value={descripcion} 
            onChange={(e) => setDescripcion(e.target.value)} 
            className="p-2 rounded bg-neutral-800 border border-neutral-700 focus:border-blue-500 outline-none transition md:col-span-1 h-full resize-none" 
          />
          
          <div className="md:col-span-2 flex gap-2 mt-2">
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-white font-medium transition w-full md:w-auto">
                {editingPlan ? "Guardar Cambios" : "Crear Plan"}
            </button>
            <button type="button" onClick={handleCancel} className="bg-neutral-700 hover:bg-neutral-600 px-4 py-2 rounded text-white font-medium transition w-full md:w-auto">
                Cancelar
            </button>
          </div>
        </form>
      </div>

      <div className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800 max-w-5xl mx-auto overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="text-neutral-400 text-sm uppercase tracking-wider border-b border-neutral-800">
              <th className="p-4 font-medium">Nombre</th>
              <th className="p-4 font-medium">Precio</th>
              <th className="p-4 font-medium">Duración</th>
              <th className="p-4 font-medium">Descripción</th>
              <th className="p-4 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {planes.map((plan) => (
              <tr key={plan.id} className="border-b border-neutral-800 hover:bg-neutral-800/30 transition">
                <td className="p-4 font-semibold text-white">{plan.nombre}</td>
                <td className="p-4 text-green-400 font-mono">${formatCLP(plan.precio)}</td>
                
                <td className="p-4 text-blue-300">
                    {plan.duracion_meses} {plan.tipo_duracion === 'minutos' ? 'minuto(s)' : 'mes(es)'}
                </td>
                
                <td className="p-4 text-neutral-400 text-sm max-w-xs truncate" title={plan.descripcion}>
                    {plan.descripcion}
                </td>
                <td className="p-4 text-right flex gap-2 justify-end">
                  <button onClick={() => handleEdit(plan)} className="p-2 text-blue-400 hover:bg-blue-900/20 rounded transition">Editar</button>
                  <button onClick={() => handleDelete(plan.id)} className="p-2 text-red-400 hover:bg-red-900/20 rounded transition">Eliminar</button>
                </td>
              </tr>
            ))}
            {planes.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center text-neutral-500 py-8 italic">No hay planes registrados</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default GestionPlanes;
import React, { useState } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import toast from 'react-hot-toast';

function ControlAcceso() {
  const [rut, setRut] = useState("");
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const { authToken } = useAuth();

  const formatearRut = (input) => {
    let valor = input.replace(/[^0-9kK]/g, '');
    if (valor.length > 9) valor = valor.slice(0, 9);
    if (valor.length <= 1) return valor;
    const cuerpo = valor.slice(0, -1);
    const dv = valor.slice(-1).toUpperCase();
    return `${cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
  };

  const handleChange = (e) => setRut(formatearRut(e.target.value));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResultado(null);
    try {
      const res = await fetch(`${API_URL}/control-acceso/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ rut })
      });
      const data = await res.json();
      if (res.ok) {
        setResultado({ ...data, status: 'ok' });
        if (data.activo && data.tiene_plan) {
            toast.success(`¡Bienvenido ${data.nombre}!`);
        } else {
            toast.error("Acceso Denegado: Ver detalles");
        }
      } else {
        setResultado({ error: data.error || "Error desconocido", status: 'error' });
        toast.error("Usuario no encontrado");
      }
    } catch (err) {
      toast.error("Error de conexión");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 flex flex-col items-center">
        <div className="w-full max-w-md">
            <h1 className="text-3xl font-bold mb-8 text-center text-blue-500">Control de Acceso</h1>
            <div className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 shadow-lg mb-8">
                <form onSubmit={handleSubmit} className="flex gap-2">
                    <input type="text" className="flex-1 bg-neutral-800 border border-neutral-700 p-3 rounded-lg text-white focus:border-blue-500 outline-none font-mono" placeholder="RUT (ej: 12345678)" value={rut} onChange={handleChange} maxLength={12} autoFocus />
                    <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-lg font-bold transition disabled:opacity-50">
                        {loading ? "..." : "Verificar"}
                    </button>
                </form>
            </div>
            {resultado && (
                <div className={`p-6 rounded-xl border-2 shadow-2xl text-center animate-fade-in ${resultado.status === 'error' ? 'border-red-500 bg-red-900/20' : (resultado.activo && resultado.tiene_plan ? 'border-green-500 bg-green-900/20' : 'border-yellow-500 bg-yellow-900/20')}`}>
                    {resultado.status === 'error' ? (
                        <div>
                            <div className="text-6xl mb-4">❌</div>
                            <h2 className="text-2xl font-bold text-red-500">NO REGISTRADO</h2>
                            <p className="text-neutral-400 mt-2">El RUT ingresado no existe en el sistema.</p>
                        </div>
                    ) : (
                        <div>
                            <div className="text-6xl mb-4">{resultado.activo && resultado.tiene_plan ? '✅' : '⚠️'}</div>
                            <h2 className="text-2xl font-bold text-white mb-1">{resultado.nombre}</h2>
                            <div className="mt-4 space-y-2">
                                <p>
                                    Estado Cuenta: 
                                    <span className={resultado.activo ? "text-green-400 font-bold ml-2" : "text-red-400 font-bold ml-2"}>
                                        {resultado.activo ? "ACTIVA" : "BLOQUEADA"}
                                    </span>
                                </p>
                                <p>
                                    Membresía: 
                                    <span className={resultado.tiene_plan ? "text-green-400 font-bold ml-2" : "text-red-400 font-bold ml-2"}>
                                        {resultado.tiene_plan ? resultado.plan_nombre : "SIN PLAN VIGENTE"}
                                    </span>
                                </p>
                                {resultado.vencimiento && (
                                    <p className="text-sm text-neutral-500">Vence el: {new Date(resultado.vencimiento).toLocaleDateString()}</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    </div>
  );
}

export default ControlAcceso;
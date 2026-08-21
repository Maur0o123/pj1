import React, { useState, useEffect, useCallback, useMemo } from "react";
import API_URL from "../api";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";

const formatName = (name) => {
  if (!name) return "";
  let value = name.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, "");
  return value.replace(/\b\w/g, (l) => l.toUpperCase());
};

const formatRut = (rut) => {
  if (!rut) return "";
  let value = rut.replace(/[^0-9kK]/g, "").toUpperCase();
  const endsWithK = value.endsWith("K");
  let cleanValue = value.replace(/K/g, "");
  if (endsWithK) cleanValue += "K";
  value = cleanValue;
  if (value.length > 9) value = value.slice(0, 9);
  if (value.length < 2) return value;
  const body = value.slice(0, -1);
  const dv = value.slice(-1);
  return `${body.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
};

const validateRut = (rut) => {
  if (!rut) return false;
  const cleanRut = rut.replace(/[^0-9kK]/g, "").toUpperCase();
  if (cleanRut.length < 7) return false;
  const body = cleanRut.slice(0, -1);
  const dv = cleanRut.slice(-1);
  if (/(.)\1{6,}/.test(body)) return false;
  let sum = 0, multiplier = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += parseInt(body.charAt(i)) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }
  const res = 11 - (sum % 11);
  return dv === (res === 11 ? "0" : res === 10 ? "K" : res.toString());
};

const formatPhoneNumber = (phone) => {
  if (!phone) return "";
  let value = phone.replace(/\D/g, "");
  if (value.length > 9) value = value.slice(0, 9);
  if (value.length > 5) {
    return `${value.slice(0, 1)} ${value.slice(1, 5)} ${value.slice(5)}`;
  } else if (value.length > 1) {
    return `${value.slice(0, 1)} ${value.slice(1)}`;
  }
  return value;
};

function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [currentProfileId, setCurrentProfileId] = useState(null);
  const [nombre, setNombre] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [email, setEmail] = useState("");
  const [rut, setRut] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [numeroPersonal, setNumeroPersonal] = useState("");
  const [numeroEmergencia, setNumeroEmergencia] = useState("");
  const [activo, setActivo] = useState(true);
  const [role, setRole] = useState("cliente");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });

  const token = localStorage.getItem("token");

  const handleNameChange = (e) => setNombre(formatName(e.target.value));
  const handleLastNameChange = (e) => setApellidos(formatName(e.target.value));
  const handleRutChange = (e) => setRut(formatRut(e.target.value));
  const handlePersonalPhoneChange = (e) => setNumeroPersonal(formatPhoneNumber(e.target.value));
  const handleEmergencyPhoneChange = (e) => setNumeroEmergencia(formatPhoneNumber(e.target.value));

  useEffect(() => {
      const fetchProfile = async () => {
          try {
              const res = await fetch(`${API_URL}/profile/`, { headers: { Authorization: `Bearer ${token}` } });
              if (res.ok) {
                  const data = await res.json();
                  setCurrentProfileId(data.id); 
                  console.log("Mi ID de Perfil es:", data.id);
              }
          } catch (err) { console.error(err); }
      };
      if (token) fetchProfile();
  }, [token]);

  const fetchUsuarios = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/usuarios/`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) setUsuarios(await response.json());
    } catch (error) { console.error("Error de red:", error); }
  }, [token]);

  useEffect(() => { fetchUsuarios(); }, [fetchUsuarios]);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'asc') direction = 'desc';
      else if (sortConfig.direction === 'desc') direction = null;
    }
    setSortConfig({ key, direction });
  };

  const usuariosProcesados = useMemo(() => {
    let processed = [...usuarios];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      processed = processed.filter(u => 
        u.nombre?.toLowerCase().includes(term) ||
        u.apellidos?.toLowerCase().includes(term) ||
        u.rut?.toLowerCase().includes(term) ||
        u.email?.toLowerCase().includes(term) ||
        (u.plan_nombre || "").toLowerCase().includes(term)
      );
    }

    if (sortConfig.key && sortConfig.direction) {
      processed.sort((a, b) => {
        let valA = a[sortConfig.key] || "";
        let valB = b[sortConfig.key] || "";
        valA = valA.toString().toLowerCase();
        valB = valB.toString().toLowerCase();

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return processed;
  }, [usuarios, searchTerm, sortConfig]);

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

  const copyToClipboard = (text, id) => {
    const textField = document.createElement('textarea');
    textField.innerText = text;
    document.body.appendChild(textField);
    textField.select();
    document.execCommand('copy');
    textField.remove();
    setCopiedId(id);
    toast.success("RUT copiado", { icon: '📋', style: { borderRadius: '10px', background: '#1e293b', color: '#fff' } });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setShowCreateForm(true);
    setNombre(user.nombre || "");
    setApellidos(user.apellidos || "");
    setEmail(user.email || "");
    setRut(user.rut || "");
    setUsername(user.username || "");
    const cleanPhone = (ph) => ph ? formatPhoneNumber(ph.replace("+56", "")) : "";
    setNumeroPersonal(cleanPhone(user.numero_personal));
    setNumeroEmergencia(cleanPhone(user.numero_emergencia));
    setActivo(user.activo);
    setRole(user.role || "cliente");
    setPassword("");
    setPassword2("");
    window.scrollTo(0, 0);
  };

  const resetForm = () => {
    setEditingUser(null);
    setShowCreateForm(false);
    setNombre("");
    setApellidos("");
    setEmail("");
    setRut("");
    setUsername("");
    setPassword("");
    setPassword2("");
    setNumeroPersonal("");
    setNumeroEmergencia("");
    setActivo(true);
    setRole("cliente");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) {
      if (password !== password2) { toast.error("Las contraseñas no coinciden"); return; }
      if (password.length < 1) { toast.error("La contraseña es requerida"); return; }
    }
    if (!validateRut(rut)) { toast.error("RUT inválido (Verifique dígito verificador)."); return; }
    if (numeroPersonal.replace(/\D/g, "").length !== 9) { toast.error("El número personal debe tener 9 dígitos."); return; }
    if (numeroEmergencia && numeroEmergencia.replace(/\D/g, "").length !== 9) { toast.error("El número de emergencia debe tener 9 dígitos."); return; }

    const url = editingUser ? `${API_URL}/usuarios/${editingUser.id}/` : `${API_URL}/register/`;
    const method = editingUser ? "PATCH" : "POST";
    const payload = {
      nombre, apellidos, email, rut,
      numero_personal: "+56" + numeroPersonal.replace(/\s/g, ""),
      numero_emergencia: "+56" + numeroEmergencia.replace(/\s/g, ""),
    };

    if (editingUser) {
      if (editingUser.id === currentProfileId) {
          payload.is_active = true;
      } else {
          payload.is_active = activo;
      }
      payload.role = role;
    } else {
      payload.username = username;
      payload.password = password;
      payload.password2 = password2;
    }

    const loadingToast = toast.loading("Procesando...");
    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      toast.dismiss(loadingToast);
      if (response.ok) {
        toast.success(editingUser ? "Usuario actualizado" : "Usuario registrado exitosamente");
        fetchUsuarios();
        resetForm();
      } else {
        const data = await response.json();
        const getErrorText = (err) => (Array.isArray(err) ? err[0] : err);
        if (data.rut) toast.error("Ya existe una cuenta asociada a este RUT.");
        else if (data.username) toast.error("El nombre de usuario ya está en uso.");
        else if (data.email) toast.error("Este correo ya está registrado.");
        else if (data.password) toast.error("Contraseña: " + getErrorText(data.password));
        else if (data.detail) toast.error(data.detail);
        else {
          toast.error("Error al guardar. Verifique los datos.");
          console.error("Error Backend:", data);
        }
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Error de conexión");
    }
  };

  const isEditingMyself = editingUser && currentProfileId && editingUser.id === currentProfileId;

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
             <h1 className="text-3xl font-bold">Gestión de Usuarios</h1>
             <p className="text-neutral-400">Administración de clientes y personal.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/control-acceso" className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold shadow-md flex items-center gap-2 transition">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Control de Acceso
            </Link>
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl mb-6 flex flex-col md:flex-row justify-between items-center gap-4 shadow-lg">
            <div className="relative w-full md:w-96">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
                <input 
                    type="text" 
                    className="bg-neutral-950 text-white w-full pl-10 pr-4 py-2 rounded-lg border border-neutral-700 focus:border-blue-500 focus:outline-none placeholder-neutral-600 transition" 
                    placeholder="Buscar por nombre, RUT, plan..." 
                    value={searchTerm} 
                    onChange={(e) => setSearchTerm(e.target.value)} 
                />
            </div>
            
            {!showCreateForm && (
                <button onClick={() => setShowCreateForm(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold transition flex items-center gap-2 shadow-lg shadow-blue-900/20">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    Nuevo Usuario
                </button>
            )}
        </div>

        {showCreateForm && (
            <div className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800 mb-8 animate-fade-in">
            <form onSubmit={handleSubmit}>
              <div className="flex justify-between items-center border-b border-neutral-800 pb-4 mb-6">
                <h2 className="text-xl font-bold text-white">{editingUser ? `Editando a ${editingUser.username}` : "Registro Manual de Cliente"}</h2>
                <button type="button" onClick={resetForm} className="text-neutral-400 hover:text-white transition">✕ Cerrar</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm text-neutral-400 mb-1">Nombre</label>
                  <input className="w-full bg-neutral-800 p-3 rounded border border-neutral-700 text-white focus:border-blue-500 outline-none" value={nombre} onChange={handleNameChange} required />
                </div>
                <div>
                  <label className="block text-sm text-neutral-400 mb-1">Apellidos</label>
                  <input className="w-full bg-neutral-800 p-3 rounded border border-neutral-700 text-white focus:border-blue-500 outline-none" value={apellidos} onChange={handleLastNameChange} required />
                </div>
                <div>
                  <label className="block text-sm text-neutral-400 mb-1">RUT</label>
                  <input className="w-full bg-neutral-800 p-3 rounded border border-neutral-700 text-white focus:border-blue-500 outline-none font-mono" value={rut} onChange={handleRutChange} required placeholder="12.345.678-K" />
                </div>
                <div>
                  <label className="block text-sm text-neutral-400 mb-1">Email</label>
                  <input type="email" className="w-full bg-neutral-800 p-3 rounded border border-neutral-700 text-white focus:border-blue-500 outline-none" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="cliente@correo.com" />
                </div>
                {!editingUser && (
                  <>
                    <div>
                      <label className="block text-sm text-neutral-400 mb-1">Usuario (Login)</label>
                      <input className="w-full bg-neutral-800 p-3 rounded border border-neutral-700 text-white focus:border-blue-500 outline-none" value={username} onChange={(e) => setUsername(e.target.value)} required />
                    </div>
                    <div>
                      <label className="block text-sm text-neutral-400 mb-1">Contraseña</label>
                      <input type="password" className="w-full bg-neutral-800 p-3 rounded border border-neutral-700 text-white focus:border-blue-500 outline-none" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>
                    <div>
                      <label className="block text-sm text-neutral-400 mb-1">Confirmar Contraseña</label>
                      <input type="password" className="w-full bg-neutral-800 p-3 rounded border border-neutral-700 text-white focus:border-blue-500 outline-none" value={password2} onChange={(e) => setPassword2(e.target.value)} required />
                    </div>
                    <div className="hidden md:block"></div>
                  </>
                )}
                <div>
                  <label className="block text-sm text-neutral-400 mb-1">Teléfono Personal</label>
                  <div className="flex items-center bg-neutral-800 border border-neutral-700 rounded text-white focus-within:border-blue-500 overflow-hidden">
                    <span className="pl-3 pr-1 text-neutral-500 select-none bg-neutral-800 h-full flex items-center">+56</span>
                    <input className="w-full bg-neutral-800 p-3 focus:outline-none font-mono" value={numeroPersonal} onChange={handlePersonalPhoneChange} placeholder="9 1234 5678" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-neutral-400 mb-1">Teléfono Emergencia</label>
                  <div className="flex items-center bg-neutral-800 border border-neutral-700 rounded text-white focus-within:border-blue-500 overflow-hidden">
                    <span className="pl-3 pr-1 text-neutral-500 select-none bg-neutral-800 h-full flex items-center">+56</span>
                    <input className="w-full bg-neutral-800 p-3 focus:outline-none font-mono" value={numeroEmergencia} onChange={handleEmergencyPhoneChange} placeholder="9 1234 5678" />
                  </div>
                </div>
              </div>
              {editingUser && (
                <div className="flex flex-col md:flex-row gap-6 mb-8 bg-neutral-800 p-4 rounded border border-neutral-700">
                  <div className="flex flex-col">
                      <label className={`flex items-center gap-3 ${isEditingMyself ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                        <input 
                            type="checkbox" 
                            checked={activo} 
                            onChange={(e) => !isEditingMyself && setActivo(e.target.checked)} 
                            disabled={isEditingMyself} 
                            className="w-5 h-5 rounded bg-neutral-700 border-neutral-500 text-blue-600 disabled:bg-neutral-800" 
                        />
                        <span className="text-white font-medium">Usuario Activo</span>
                      </label>
                      {isEditingMyself && (
                          <span className="text-xs text-yellow-500 mt-1">⚠️ No puedes desactivar tu propia cuenta.</span>
                      )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-neutral-400">Rol:</span>
                    <select value={role} onChange={(e) => setRole(e.target.value)} className="bg-neutral-900 border border-neutral-600 rounded p-2 text-white outline-none focus:border-blue-500">
                      <option value="cliente">Cliente</option>
                      <option value="admin">Administrador</option>
                      <option value="contadora">Contadora</option>
                    </select>
                  </div>
                </div>
              )}
              <div className="flex gap-4">
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition shadow-lg shadow-blue-900/20">{editingUser ? "Guardar Cambios" : "Registrar Usuario"}</button>
                <button type="button" onClick={resetForm} className="px-8 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white rounded-lg font-medium transition">Cancelar</button>
              </div>
            </form>
            </div>
        )}

        <div className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-800 mb-8 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-neutral-400 text-sm uppercase tracking-wider border-b border-neutral-800">
                <Th label="RUT" sortKey="rut" />
                <Th label="Nombre" sortKey="nombre" />
                <Th label="Email" sortKey="email" />
                <Th label="Plan Activo" sortKey="plan_nombre" className="text-center" align="center" />
                <Th label="Rol" sortKey="role" align="center" />
                <Th label="Estado" sortKey="activo" align="center" />
                <th className="p-4 font-medium text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {usuariosProcesados.length === 0 ? (
                  <tr><td colSpan="7" className="p-8 text-center text-neutral-500">No se encontraron usuarios.</td></tr>
              ) : (
                  usuariosProcesados.map((user) => (
                    <tr key={user.id} className="border-b border-neutral-800 hover:bg-neutral-800/30 transition group">
                      <td className="p-4 font-mono text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-neutral-300">{user.rut}</span>
                          <button onClick={() => copyToClipboard(user.rut, user.id)} className={`p-1.5 rounded-lg border transition-all duration-300 flex items-center justify-center ${copiedId === user.id ? 'bg-green-500/20 border-green-500/50 text-green-400 scale-110' : 'bg-neutral-800/50 border-neutral-700 text-neutral-500 hover:border-blue-500/50 hover:text-blue-400 opacity-0 group-hover:opacity-100'}`} title="Copiar RUT">
                            {copiedId === user.id ? <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>}
                          </button>
                        </div>
                      </td>
                      <td className="p-4 font-bold">{user.nombre} {user.apellidos}</td>
                      <td className="p-4 text-neutral-400">{user.email}</td>
                      
                      <td className="p-4 text-center">
                         {user.plan_nombre ? (
                            <span className="inline-block px-3 py-1 bg-green-900/20 border border-green-800 text-green-400 rounded-full text-xs font-bold uppercase tracking-wider">
                                {user.plan_nombre}
                            </span>
                         ) : (
                            <span className="text-neutral-600 text-xs italic">Sin Plan</span>
                         )}
                      </td>

                      <td className="p-4 text-center">
                        <span className={`text-xs px-2 py-1 rounded font-semibold ${user.role === "admin" ? "bg-purple-900 text-purple-200" : user.role === "contadora" ? "bg-yellow-900 text-yellow-200" : "bg-blue-900 text-blue-200"}`}>
                          {user.role ? user.role.toUpperCase() : "CLIENTE"}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        {user.activo ? <span className="text-green-500 text-xs font-bold">● Activo</span> : <span className="text-red-500 text-xs font-bold">● Inactivo</span>}
                      </td>
                      <td className="p-4 text-right">
                        <button onClick={() => handleEdit(user)} className="text-blue-400 hover:text-blue-300 hover:underline transition">Editar</button>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default GestionUsuarios;
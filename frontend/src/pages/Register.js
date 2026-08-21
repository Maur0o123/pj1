import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API_URL from "../api";
import toast from 'react-hot-toast';

const DumbbellIcon = () => (
  <svg className="h-8 w-8 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v12a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v12a2.25 2.25 0 01-2.25 2.25h-2.25a2.25 2.25 0 01-2.25-2.25V6zM10.5 9h3v6h-3V9z" />
  </svg>
);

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

const validatePasswordSecurity = (password) => {
  const minLength = 7;
  const maxLength = 20;
  const hasSpecialChar = /[^a-zA-Z0-9]/.test(password);

  if (password.length < minLength) {
    return `La contraseña debe tener al menos ${minLength} caracteres.`;
  }
  if (password.length > maxLength) {
    return `La contraseña no puede tener más de ${maxLength} caracteres.`;
  }
  if (!hasSpecialChar) {
    return "La contraseña debe tener al menos un signo (ej: @, #, -, !).";
  }
  return null;
};

const formatPhoneNumber = (phone) => {
  if (!phone) return "";
  let value = phone.replace(/\D/g, "");
  if (value.length > 9) value = value.slice(0, 9);
  if (value.length > 5) return `${value.slice(0, 1)} ${value.slice(1, 5)} ${value.slice(5)}`;
  else if (value.length > 1) return `${value.slice(0, 1)} ${value.slice(1)}`;
  return value;
};

const PhoneInput = ({ value, onChange, placeholder, id, label }) => (
  <div>
    <label htmlFor={id} className="block mb-2 text-sm font-medium text-white">{label}</label>
    <div className="flex items-center bg-neutral-800 border border-neutral-700 rounded-lg overflow-hidden focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500">
      <span className="pl-3 pr-2 text-neutral-400 select-none bg-neutral-800 h-full flex items-center">+56</span>
      <input id={id} className="w-full bg-neutral-800 text-white px-2 py-2.5 focus:outline-none font-mono" placeholder={placeholder} value={value} onChange={onChange} maxLength={11} required />
    </div>
  </div>
);

function Register() {
  const [nombre, setNombre] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [rut, setRut] = useState("");
  const [numeroPersonal, setNumeroPersonal] = useState("");
  const [numeroEmergencia, setNumeroEmergencia] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const navigate = useNavigate();

  const handleNameChange = (e) => setNombre(formatName(e.target.value));
  const handleLastNameChange = (e) => setApellidos(formatName(e.target.value));
  const handleRutChange = (e) => setRut(formatRut(e.target.value));
  const handlePersonalPhoneChange = (e) => setNumeroPersonal(formatPhoneNumber(e.target.value));
  const handleEmergencyPhoneChange = (e) => setNumeroEmergencia(formatPhoneNumber(e.target.value));

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const passwordError = validatePasswordSecurity(password);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    if (password !== password2) { toast.error("Las contraseñas no coinciden"); return; }
    if (!validateRut(rut)) { toast.error("RUT inválido."); return; }
    if (numeroPersonal.replace(/\D/g, "").length !== 9) { toast.error("El número personal debe tener 9 dígitos."); return; }
    if (numeroEmergencia.replace(/\D/g, "").length !== 9) { toast.error("El número de emergencia debe tener 9 dígitos."); return; }
    if (!termsAccepted) { toast.error("Debes aceptar los Términos y Condiciones"); return; }

    setLoading(true);
    const loadingToast = toast.loading("Creando cuenta...");
    try {
      const response = await fetch(`${API_URL}/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre, apellidos, username, email, rut,
          numero_personal: "+56" + numeroPersonal.replace(/\s/g, ""),
          numero_emergencia: "+56" + numeroEmergencia.replace(/\s/g, ""),
          password, password2,
        }),
      });
      toast.dismiss(loadingToast);
      if (response.ok) {
        toast.success("Usuario registrado correctamente");
        navigate("/login");
      } else {
        const data = await response.json();
        const getErrorText = (err) => Array.isArray(err) ? err[0] : err;
        if (data.rut) toast.error("Ya existe una cuenta asociada a este RUT.");
        else if (data.username) toast.error("El nombre de usuario ya está en uso.");
        else if (data.email) toast.error("Este correo ya está registrado.");
        else if (data.password) toast.error("Contraseña: " + getErrorText(data.password));
        else if (data.detail) toast.error(data.detail);
        else toast.error("Error al registrar. Verifique los datos.");
      }
    } catch (err) {
      toast.dismiss(loadingToast);
      console.error(err);
      toast.error("Error de conexión.");
    }
    setLoading(false);
  };

  return (
    <section className="bg-neutral-950 min-h-screen">
      <div className="flex flex-col items-center justify-center px-6 py-8 mx-auto md:h-screen lg:py-0">
        <Link to="/" className="flex items-center mb-6 text-2xl font-semibold text-white">
          <DumbbellIcon />
          CoupFitness
        </Link>
        <div className="w-full bg-neutral-900 rounded-lg shadow border border-neutral-800 md:mt-0 sm:max-w-lg xl:p-0">
          <div className="p-6 space-y-4 md:space-y-6 sm:p-8">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white md:text-2xl">Crear una cuenta</h1>
            <form className="space-y-4 md:space-y-6" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="nombre" className="block mb-2 text-sm font-medium text-white">Nombre</label>
                  <input type="text" id="nombre" className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="Juan" required value={nombre} onChange={handleNameChange} />
                </div>
                <div>
                  <label htmlFor="apellidos" className="block mb-2 text-sm font-medium text-white">Apellidos</label>
                  <input type="text" id="apellidos" className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="Pérez" required value={apellidos} onChange={handleLastNameChange} />
                </div>
                <div>
                  <label htmlFor="username" className="block mb-2 text-sm font-medium text-white">Usuario</label>
                  <input type="text" id="username" className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="juanperez" required value={username} onChange={(e) => setUsername(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="email" className="block mb-2 text-sm font-medium text-white">Correo</label>
                  <input type="email" id="email" className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="juan@correo.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="rut" className="block mb-2 text-sm font-medium text-white">RUT</label>
                  <input type="text" id="rut" className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="12.345.678-K" required value={rut} onChange={handleRutChange} maxLength={12} />
                </div>
                <PhoneInput id="numeroPersonal" label="Teléfono Personal" value={numeroPersonal} onChange={handlePersonalPhoneChange} placeholder="9 1234 5678" />
                <PhoneInput id="numeroEmergencia" label="Teléfono de Emergencia" value={numeroEmergencia} onChange={handleEmergencyPhoneChange} placeholder="9 8765 4321" />
              </div>
              <div>
                <label htmlFor="password" className="block mb-2 text-sm font-medium text-white">Contraseña</label>
                <input 
                  type="password" 
                  id="password" 
                  placeholder="••••••••" 
                  className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" 
                  required 
                  maxLength={20}
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                />
              </div>
              <div>
                <label htmlFor="password2" className="block mb-2 text-sm font-medium text-white">Confirmar Contraseña</label>
                <input 
                  type="password" 
                  id="password2" 
                  placeholder="••••••••" 
                  className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" 
                  required 
                  maxLength={20}
                  value={password2} 
                  onChange={(e) => setPassword2(e.target.value)} 
                />
              </div>
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input id="terms" aria-describedby="terms" type="checkbox" className="w-4 h-4 border border-neutral-600 rounded bg-neutral-700 focus:ring-3 focus:ring-blue-600 ring-offset-neutral-800" required checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="terms" className="font-light text-neutral-300">
                    Acepto los <button type="button" onClick={() => setShowTerms(true)} className="font-medium text-blue-500 hover:underline cursor-pointer bg-transparent border-none p-0">Términos y Condiciones</button>
                  </label>
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full text-white bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2.5 text-center disabled:opacity-50">
                {loading ? "Creando cuenta..." : "Crear una cuenta"}
              </button>
              <p className="text-sm font-light text-neutral-400">
                ¿Ya tienes una cuenta? <Link to="/login" className="font-medium text-blue-500 hover:underline">Inicia sesión aquí</Link>
              </p>
            </form>
          </div>
        </div>
      </div>
      
      {showTerms && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-70">
          <div className="bg-neutral-900 border border-neutral-700 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-neutral-700">
              <h3 className="text-xl font-semibold text-white">Términos y Condiciones</h3>
              <button onClick={() => setShowTerms(false)} className="text-gray-400 hover:text-white">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-neutral-300 space-y-4">
              <p>1. El usuario se compromete a hacer un uso adecuado de la aplicación.</p>
              <p>2. Los datos personales serán tratados con confidencialidad.</p>
              <p>3. El gimnasio se reserva el derecho de admisión.</p>
              <p>4. El usuario es responsable de la veracidad de los datos proporcionados.</p>
              <p>5. El uso de las instalaciones está sujeto a las normas internas del gimnasio.</p>
            </div>
            <div className="p-4 border-t border-neutral-700 flex justify-end">
              <button
                onClick={() => {
                  setShowTerms(false);
                  setTermsAccepted(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Register;
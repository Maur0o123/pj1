import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import API_URL from "../api";
import toast from 'react-hot-toast';

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/token/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        login(data.access, { username });
        const pendingPlanId = localStorage.getItem('pendingPlanId');
        if (pendingPlanId) {
          localStorage.removeItem('pendingPlanId');
          navigate(`/comprar-plan/${pendingPlanId}`);
        } else {
          navigate("/profile");
        }
      } else {
        if (data.detail === "CUENTA_DESACTIVADA") {
            toast.error("Tu cuenta está bloqueada/desactivada. Contacta al administrador.", {
                duration: 5000,
                icon: '🚫'
            });
        } 
        else {
            toast.error("Credenciales incorrectas");
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Error de conexión al intentar iniciar sesión");
    }
    setLoading(false);
  };

  return (
    <section className="bg-neutral-950">
      <div className="flex flex-col items-center justify-center px-6 py-8 mx-auto md:h-screen lg:py-0">
        <Link to="/" className="flex items-center mb-6 text-2xl font-semibold text-white">CoupFitness</Link>
        <div className="w-full bg-neutral-900 rounded-lg shadow border border-neutral-800 md:mt-0 sm:max-w-md xl:p-0">
          <div className="p-6 space-y-4 md:space-y-6 sm:p-8">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white md:text-2xl">Iniciar Sesión</h1>
            <form className="space-y-4 md:space-y-6" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="username" className="block mb-2 text-sm font-medium text-white">Usuario</label>
                <input 
                  type="text" 
                  name="username" 
                  id="username" 
                  className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" 
                  placeholder="tu_usuario" 
                  required 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)} 
                />
              </div>
              <div>
                <label htmlFor="password" className="block mb-2 text-sm font-medium text-white">Contraseña</label>
                <input 
                  type="password" 
                  name="password" 
                  id="password" 
                  placeholder="••••••••" 
                  className="bg-neutral-800 border border-neutral-700 text-white sm:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" 
                  required 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                />
              </div>
              <button 
                type="submit" 
                disabled={loading} 
                className="w-full text-white bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2.5 text-center disabled:opacity-50"
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Login;
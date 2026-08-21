import React, { useState, useEffect, useRef } from "react";
import API_URL from "../api";
import { Link } from "react-router-dom";

const getImageUrl = (path) => {
  if (!path) return null;
  const BACKEND_BASE_URL = "http://localhost:8000";
  return path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path.startsWith("/") ? path : "/" + path}`;
};

const formatFecha = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("es-CL", { year: 'numeric', month: 'long', day: 'numeric' });
};

const NewsBadge = ({ tipo }) => {
    const styles = {
        'Aviso': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
        'Evento': 'bg-purple-500/20 text-purple-400 border-purple-500/50',
        'Promo': 'bg-green-500/20 text-green-400 border-green-500/50',
        'Fitness': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
    };
    return (
        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${styles[tipo] || styles['Aviso']} uppercase tracking-wide`}>
            {tipo}
        </span>
    );
};

const NoticiaModal = ({ noticia, onClose }) => {
    if (!noticia) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md animate-fade-in" onClick={onClose}>
            <div 
                className="bg-neutral-900 border border-neutral-700 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto relative shadow-2xl shadow-neutral-900/50 custom-scrollbar flex flex-col" 
                onClick={e => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-4 right-4 z-20 bg-black/50 hover:bg-black/80 text-white p-2 rounded-full transition-all duration-300 transform hover:scale-110 focus:outline-none backdrop-blur-sm border border-white/10">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                
                <div className="h-64 sm:h-80 w-full relative flex-shrink-0">
                    <img src={getImageUrl(noticia.imagen)} alt={noticia.titulo} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-transparent"></div>
                    <div className="absolute bottom-4 left-6 md:left-8">
                        {noticia.etiqueta && <NewsBadge tipo={noticia.etiqueta} />}
                    </div>
                </div>
                
                <div className="p-6 md:p-10 bg-neutral-900">
                    <p className="text-neutral-500 text-sm mb-2 font-mono">{formatFecha(noticia.creado_en)}</p>
                    
                    {/* --- AQUÍ ESTÁ EL CAMBIO: break-words en el título --- */}
                    <h2 className="text-3xl md:text-4xl font-black text-white mb-8 leading-tight break-words hyphens-auto">
                        {noticia.titulo}
                    </h2>
                    
                    <div className="prose prose-invert prose-lg text-neutral-300 whitespace-pre-line max-w-none break-words">
                        {noticia.contenido}
                    </div>
                </div>
            </div>
        </div>
    );
};

function Blog() {
  const [noticias, setNoticias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNoticia, setSelectedNoticia] = useState(null);
  
  const carouselRef = useRef(null);

  useEffect(() => {
    if (selectedNoticia) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [selectedNoticia]);

  useEffect(() => {
    const fetchNoticias = async () => {
      try {
        const res = await fetch(`${API_URL}/noticias/`);
        if (res.ok) {
          const data = await res.json();
          const sortedData = data.sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en));
          setNoticias(sortedData);
        }
      } catch (error) { console.error(error); }
      setLoading(false);
    };
    fetchNoticias();
  }, []);

  const scrollLeft = () => {
    if (carouselRef.current) carouselRef.current.scrollBy({ left: -320, behavior: 'smooth' });
  };
  const scrollRight = () => {
    if (carouselRef.current) carouselRef.current.scrollBy({ left: 320, behavior: 'smooth' });
  };

  const latestNews = noticias.length > 0 ? noticias[0] : null;
  const olderNews = noticias.length > 1 ? noticias.slice(1) : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-950 to-black text-white font-sans">
      
      {selectedNoticia && <NoticiaModal noticia={selectedNoticia} onClose={() => setSelectedNoticia(null)} />}

      <section className="bg-gradient-to-b from-neutral-950 to-neutral-900 py-16 md:py-24 relative overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-10" style={{ backgroundImage: 'radial-gradient(ellipse at top center, rgba(37, 99, 235, 0.1), transparent 70%)' }}></div>
        <div className="absolute inset-0 z-0 opacity-10" style={{ backgroundImage: 'radial-gradient(ellipse at bottom right, rgba(168, 85, 247, 0.1), transparent 70%)' }}></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center mb-16">
                <p className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-3 animate-fade-in-up">Mantente Actualizado</p>
                <h2 className="text-5xl md:text-6xl font-black text-white leading-tight mb-4 animate-fade-in-up delay-100">
                    Novedades <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">CoupFitness</span>
                </h2>
                <p className="text-lg text-neutral-400 max-w-2xl mx-auto animate-fade-in-up delay-200">
                    Entérate de nuestros últimos eventos, promociones y tips de entrenamiento.
                </p>
            </div>

            {loading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="loader ease-linear rounded-full border-4 border-t-4 border-neutral-700 h-12 w-12 mb-4"></div>
                    <p className="text-neutral-500 ml-3">Cargando noticias...</p>
                </div>
            ) : (
                <>
                    {latestNews && (
                        <div 
                            onClick={() => setSelectedNoticia(latestNews)}
                            className="group relative w-full h-[500px] md:h-[600px] rounded-3xl overflow-hidden cursor-pointer shadow-2xl shadow-blue-900/30 border border-blue-600/50 mb-16 transition-all duration-500 hover:scale-[1.01] hover:shadow-blue-900/50 animate-fade-in delay-300"
                        >
                            <img 
                                src={getImageUrl(latestNews.imagen)} 
                                alt={latestNews.titulo} 
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent opacity-95"></div>
                            
                            <div className="absolute top-6 right-6 flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full shadow-lg text-white font-bold text-sm uppercase tracking-widest transform -rotate-2 group-hover:rotate-0 transition-transform duration-300">
                                <span className="relative flex h-3 w-3">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                                </span>
                                Última Noticia
                            </div>

                            <div className="absolute bottom-0 left-0 p-8 md:p-12 w-full md:w-3/4">
                                <div className="flex items-center gap-3 mb-3">
                                    {latestNews.etiqueta && <NewsBadge tipo={latestNews.etiqueta} />}
                                    <span className="text-neutral-300 text-sm">{formatFecha(latestNews.creado_en)}</span>
                                </div>
                                <h3 className="text-4xl md:text-6xl font-black text-white mb-4 leading-tight group-hover:text-blue-300 transition-colors duration-300 line-clamp-3">
                                    {latestNews.titulo}
                                </h3>
                                <p className="text-neutral-300 text-lg line-clamp-3 mb-6 max-w-3xl">
                                    {latestNews.contenido}
                                </p>
                                <span className="inline-flex items-center gap-2 text-white font-bold border-b-2 border-blue-500 pb-1 group-hover:text-blue-300 group-hover:border-blue-300 transition duration-300">
                                    Leer noticia completa <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                                </span>
                            </div>
                        </div>
                    )}

                    {olderNews.length > 0 && (
                        <div className="relative mt-12 animate-fade-in delay-400">
                            <div className="flex justify-between items-center mb-6 px-2">
                                <h3 className="text-2xl font-bold text-neutral-200">
                                    Explorar <span className="text-blue-400">Archivos</span>
                                </h3>
                                <div className="flex gap-3">
                                    <button onClick={scrollLeft} className="p-3 rounded-full bg-neutral-800 hover:bg-neutral-700 text-white transition-all duration-300 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                                    <button onClick={scrollRight} className="p-3 rounded-full bg-neutral-800 hover:bg-neutral-700 text-white transition-all duration-300 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
                                </div>
                            </div>

                            <div 
                                ref={carouselRef}
                                className="flex gap-6 overflow-x-auto pb-8 pt-2 snap-x snap-mandatory scroll-smooth hide-scrollbar"
                            >
                                {olderNews.map((noticia) => (
                                    <div 
                                        key={noticia.id} 
                                        onClick={() => setSelectedNoticia(noticia)}
                                        className="snap-start min-w-[300px] w-[300px] md:min-w-[350px] md:w-[350px] bg-gradient-to-br from-neutral-800 to-neutral-900 rounded-2xl overflow-hidden border border-neutral-700 hover:border-blue-600/50 transition-all duration-300 cursor-pointer group flex flex-col shadow-lg hover:shadow-xl"
                                    >
                                        <div className="h-48 overflow-hidden relative">
                                            <img 
                                                src={getImageUrl(noticia.imagen)} 
                                                alt={noticia.titulo} 
                                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                                            />
                                            <div className="absolute top-3 left-3">
                                                <span className="bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded border border-white/10 uppercase">
                                                    {noticia.etiqueta}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="p-5 flex-1 flex flex-col">
                                            <span className="text-xs text-neutral-500 mb-2">{formatFecha(noticia.creado_en)}</span>
                                            <h4 className="text-lg font-bold text-white mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors duration-300 break-words">
                                                {noticia.titulo}
                                            </h4>
                                            <p className="text-sm text-neutral-400 line-clamp-2 mb-4 flex-1 break-words">
                                                {noticia.contenido}
                                            </p>
                                            <span className="text-xs font-bold text-blue-500 uppercase tracking-wider mt-auto group-hover:underline">Leer más →</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
      </section>

      <section className="bg-gradient-to-b from-neutral-900 to-neutral-950 py-20 md:py-28 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-12 items-center">
            <div className="relative z-10 animate-fade-in-up delay-500">
                <p className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-3">Nuestra Trayectoria</p>
                <h2 className="text-5xl font-black text-white mb-6 leading-tight">
                  Más de 10 años <br/>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Forjando Campeones</span>
                </h2>
                <p className="text-lg text-neutral-300 leading-relaxed mb-8">
                  Desde 2015, Mi Gym App se ha dedicado al acondicionamiento físico integral en Arica. 
                  Lo que comenzó en un pequeño garaje, hoy es el centro de referencia para el entrenamiento de fuerza, salud y comunidad.
                </p>
                <div className="flex gap-6">
                    <div className="text-center bg-neutral-800/50 p-4 rounded-xl border border-neutral-700 shadow-inner">
                        <p className="text-4xl font-black text-white">10+</p>
                        <p className="text-xs text-neutral-500 uppercase tracking-wide">Años Exp.</p>
                    </div>
                    <div className="text-center bg-neutral-800/50 p-4 rounded-xl border border-neutral-700 shadow-inner">
                        <p className="text-4xl font-black text-white">5k+</p>
                        <p className="text-xs text-neutral-500 uppercase tracking-wide">Miembros</p>
                    </div>
                    <div className="text-center bg-neutral-800/50 p-4 rounded-xl border border-neutral-700 shadow-inner">
                        <p className="text-4xl font-black text-white">24/7</p>
                        <p className="text-xs text-neutral-500 uppercase tracking-wide">Soporte</p>
                    </div>
                </div>
            </div>
            <div className="relative animate-fade-in delay-600">
                <div className="absolute inset-0 bg-blue-600/20 blur-3xl rounded-full opacity-20 transform scale-150"></div>
                <img 
                    className="relative rounded-3xl shadow-2xl shadow-neutral-900/50 border border-neutral-700 rotate-3 hover:rotate-0 transition-transform duration-700 w-full object-cover h-96 md:h-[500px]" 
                    src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?ixlib=rb-1.2.1&auto=format&fit=crop&w=1050&q=80" 
                    alt="Gimnasio interior" 
                />
            </div>
        </div>
      </section>

      <section className="bg-neutral-950 py-20 md:py-28 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-2 lg:gap-16 items-center">
            <div className="order-last lg:order-first animate-fade-in-up delay-700">
              <p className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-3">Nuestra Visión</p>
              <h2 className="text-4xl font-black text-white mb-6">Liderazgo con Propósito</h2>
              <p className="text-lg text-neutral-300 mb-6 leading-relaxed">
                "Mi filosofía es simple: la constancia supera al talento. Fundé este gimnasio no solo para crear cuerpos estéticos, sino para construir mentes fuertes."
              </p>

              {/* HORARIOS */}
              <div className="mt-8 bg-gradient-to-br from-neutral-900 to-neutral-800 p-6 rounded-2xl border border-neutral-700 shadow-xl shadow-neutral-900/30">
                  <div className="flex items-center gap-4 mb-4">
                      <div className="bg-blue-600/30 p-3 rounded-full flex-shrink-0">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      </div>
                      <div>
                          <h4 className="text-xl font-bold text-white">Horario de Atención</h4>
                          <p className="text-sm text-neutral-500">Planifica tu visita y maximiza tu entrenamiento.</p>
                      </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between text-base border-b border-neutral-700 pb-3">
                        <span className="text-neutral-300 font-semibold">Lunes a Sábado</span>
                        <span className="text-white font-mono font-bold text-lg">08:00 - 22:00</span>
                    </div>
                    <div className="flex justify-between text-base">
                        <span className="text-neutral-300 font-semibold">Domingos y Festivos</span>
                        <span className="text-red-400 font-bold font-mono text-lg">Cerrado</span>
                    </div>
                  </div>
              </div>
            </div>
            
            <div className="mb-10 lg:mb-0 relative animate-fade-in delay-800">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-neutral-900/50 border border-neutral-700 h-[500px]">
                    <img 
                        src="https://images.unsplash.com/photo-1567013127542-490d757e51fc?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                        alt="Juan Pérez, Fundador"
                        className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700 transform hover:scale-105"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-8">
                        <p className="text-white font-bold text-2xl">Juan Pérez</p>
                        <p className="text-blue-400 text-lg">Fundador & Head Coach</p>
                    </div>
                </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-neutral-900 py-16 md:py-24 relative overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
             <div className="relative rounded-3xl overflow-hidden p-12 flex flex-col md:flex-row items-center justify-between bg-gradient-to-br from-blue-700 to-purple-700 shadow-2xl shadow-blue-900/50 border border-blue-600 animate-fade-in delay-900">
                 
                 <div className="absolute top-0 left-0 w-full h-full opacity-30" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'20\' height=\'20\' viewBox=\'0 0 20 20\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.2\' fill-rule=\'evenodd\'%3E%3Ccircle cx=\'3\' cy=\'3\' r=\'3\'/%3E%3Ccircle cx=\'13\' cy=\'13\' r=\'3\'/%3E%3C/g%3E%3C/svg%3E")' }}></div>

                 <div className="relative z-10 text-center md:text-left mb-8 md:mb-0 md:pr-12">
                     <h2 className="text-4xl md:text-5xl font-black text-white mb-3">¿Listo para empezar?</h2>
                     <p className="text-blue-100 text-xl leading-relaxed">No dejes pasar otro día. Tu mejor versión te espera.</p>
                 </div>
                 <div className="relative z-10">
                    <Link 
                        to="/planes" 
                        className="inline-block bg-white text-blue-900 font-bold py-4 px-10 rounded-xl hover:bg-neutral-100 hover:scale-105 transition transform shadow-lg shadow-black/30 whitespace-nowrap"
                    >
                        Ver Planes
                    </Link>
                 </div>
             </div>
          </div>
      </section>

      <section className="bg-neutral-950 pb-20 pt-16 md:pt-24 relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center animate-fade-in-up delay-1000">
             <p className="text-blue-400 text-sm font-bold uppercase tracking-widest mb-3">Conoce Dónde Estamos</p>
             <h2 className="text-4xl font-black text-white mb-10">Nuestra Ubicación</h2>
             
             <div className="w-full h-96 rounded-3xl overflow-hidden shadow-2xl shadow-neutral-900/50 border border-neutral-700 relative group">
                <iframe 
                    src="https://maps.google.com/maps?q=Robinson%20Rojas%204452%2C%20Arica%2C%20Chile&t=&z=15&ie=UTF8&iwloc=&output=embed"
                    width="100%" 
                    height="100%" 
                    style={{ border: 0 }} 
                    allowFullScreen="" 
                    loading="lazy" 
                    title="Mapa Ubicación"
                    className="grayscale group-hover:grayscale-0 transition-all duration-700"
                ></iframe>
                
                <div className="absolute bottom-6 left-6 bg-gradient-to-br from-neutral-800/90 to-neutral-900/90 backdrop-blur-md p-5 rounded-2xl border border-neutral-700 text-left shadow-xl shadow-black/30">
                    <p className="text-white font-bold text-lg mb-1">Sede Principal Arica</p>
                    <p className="text-neutral-400 text-sm">Robinson Rojas 4452</p>
                </div>
             </div>
          </div>
      </section>

      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #171717; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #404040; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #525252; }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fadeIn 0.8s ease-out forwards; }
        
        @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fadeInUp 0.8s ease-out forwards; }
        .delay-100 { animation-delay: 0.1s; }
        .delay-200 { animation-delay: 0.2s; }
        .delay-300 { animation-delay: 0.3s; }
        .delay-400 { animation-delay: 0.4s; }
        .delay-500 { animation-delay: 0.5s; }
        .delay-600 { animation-delay: 0.6s; }
        .delay-700 { animation-delay: 0.7s; }
        .delay-800 { animation-delay: 0.8s; }
        .delay-900 { animation-delay: 0.9s; }
        .delay-1000 { animation-delay: 1s; }

        .loader {
            border-top-color: #3B82F6;
            -webkit-animation: spinner 1.5s linear infinite;
            animation: spinner 1.5s linear infinite;
        }
        @-webkit-keyframes spinner {
            0% { -webkit-transform: rotate(0deg); }
            100% { -webkit-transform: rotate(360deg); }
        }
        @keyframes spinner {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default Blog;
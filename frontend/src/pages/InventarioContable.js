import React, { useState, useEffect, useCallback, useMemo } from "react";
import API_URL from "../api";
import { useAuth } from "../AuthContext";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const formatCLP = (value) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(value);

function InventarioContable() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { authToken } = useAuth();

  const [filterText, setFilterText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("TODAS");
  const [sortBy, setSortBy] = useState("valor_desc");

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/inventario-valorado/`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) setData(await res.json());
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [authToken]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredProducts = useMemo(() => {
      if (!data) return [];
      
      let items = [...data.detalle_top]; 

      if (selectedCategory !== "TODAS") {
          items = items.filter(p => p.categoria === selectedCategory);
      }
      if (filterText) {
          items = items.filter(p => p.nombre.toLowerCase().includes(filterText.toLowerCase()));
      }

      items.sort((a, b) => {
          if (sortBy === "valor_desc") return b.valor_total - a.valor_total;
          if (sortBy === "stock_desc") return b.stock - a.stock;
          if (sortBy === "precio_desc") return b.precio - a.precio;
          return 0;
      });

      return items;
  }, [data, filterText, selectedCategory, sortBy]);

  const categories = useMemo(() => {
      if (!data) return [];
      const cats = new Set(data.detalle_top.map(p => p.categoria));
      return ["TODAS", ...Array.from(cats)];
  }, [data]);

  if (loading) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Calculando activos...</div>;
  if (!data) return <div className="min-h-screen bg-neutral-950 text-white p-8">Sin datos.</div>;

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex flex-col md:flex-row justify-between items-end gap-4">
            <div>
                <h1 className="text-3xl font-black text-white mb-2">Inventario Valorado</h1>
                <p className="text-neutral-400">Análisis del valor monetario de los productos en bodega (Activos).</p>
            </div>
            
            <div className="flex flex-wrap gap-3 bg-neutral-900 p-2 rounded-xl border border-neutral-800">
                <input 
                    type="text" 
                    placeholder="Buscar producto..." 
                    className="bg-neutral-950 border border-neutral-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-blue-500 w-48"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                />
                <select 
                    className="bg-neutral-950 border border-neutral-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-blue-500"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                >
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
                <select 
                    className="bg-neutral-950 border border-neutral-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-blue-500"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                >
                    <option value="valor_desc">Mayor Valor Total</option>
                    <option value="stock_desc">Mayor Stock</option>
                    <option value="precio_desc">Mayor Precio Unit.</option>
                </select>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-neutral-900 border border-blue-500/30 p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 rounded-full blur-xl"></div>
            <p className="text-blue-400 text-xs font-bold uppercase tracking-wider">Valor Total Activos</p>
            <p className="text-4xl font-black text-white mt-2">{formatCLP(data.kpi.valor_total_inventario)}</p>
            <p className="text-xs text-neutral-500 mt-2">Dinero inmovilizado en stock</p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl">
            <p className="text-neutral-400 text-xs font-bold uppercase tracking-wider">Total Unidades</p>
            <p className="text-4xl font-black text-white mt-2">{data.kpi.unidades_totales}</p>
            <p className="text-xs text-neutral-500 mt-2">Productos físicos</p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl">
            <p className="text-neutral-400 text-xs font-bold uppercase tracking-wider">Categorías</p>
            <p className="text-4xl font-black text-white mt-2">{data.kpi.categorias_count}</p>
            <p className="text-xs text-neutral-500 mt-2">Líneas de negocio</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 bg-neutral-900 border border-neutral-800 p-6 rounded-2xl h-96 flex flex-col">
            <h3 className="font-bold text-white mb-4">Valor por Categoría</h3>
            <div className="flex-1 w-full h-full" style={{ minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categorias} layout="vertical" margin={{ left: 40 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="categoria" type="category" width={100} tick={{fontSize: 10, fill:'#aaa'}} />
                  <Tooltip 
                    cursor={{fill: 'transparent'}} 
                    contentStyle={{ backgroundColor: '#171717', border: '1px solid #333', borderRadius: '8px' }} 
                    itemStyle={{ color: '#fff' }}
                    labelStyle={{ color: '#fff' }}
                    formatter={(val) => formatCLP(val)} 
                  />

                  <Bar dataKey="valor" radius={[0, 4, 4, 0]}>
                    {data.categorias.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#3B82F6' : '#6366F1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2 bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-lg flex flex-col">
            <div className="p-5 border-b border-neutral-800 bg-neutral-900 flex justify-between items-center">
              <div>
                  <h3 className="font-bold text-white">Detalle de Productos</h3>
                  <p className="text-xs text-neutral-500">Mostrando {filteredProducts.length} productos</p>
              </div>
            </div>
            <div className="overflow-x-auto custom-scrollbar flex-1">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-950 text-neutral-400 uppercase text-xs sticky top-0 z-10">
                  <tr>
                    <th className="p-4">Producto</th>
                    <th className="p-4 text-center">Stock</th>
                    <th className="p-4 text-right">Costo Unit.</th>
                    <th className="p-4 text-right">Valor Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800">
                  {filteredProducts.length === 0 ? (
                      <tr><td colSpan="4" className="p-8 text-center text-neutral-500">No hay productos que coincidan.</td></tr>
                  ) : (
                      filteredProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-neutral-800/50 transition">
                          <td className="p-4">
                            <p className="font-bold text-white">{p.nombre}</p>
                            <p className="text-xs text-neutral-500">{p.categoria}</p>
                          </td>
                          <td className="p-4 text-center">
                              <span className={`px-2 py-1 rounded text-xs font-mono font-bold ${p.stock <= 5 ? 'bg-red-900/30 text-red-400' : 'bg-neutral-800 text-white'}`}>
                                  {p.stock}
                              </span>
                          </td>
                          <td className="p-4 text-right text-neutral-400">{formatCLP(p.precio)}</td>
                          <td className="p-4 text-right font-bold text-blue-400">{formatCLP(p.valor_total)}</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #171717; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #333; border-radius: 4px; }
      `}</style>
    </div>
  );
}

export default InventarioContable;
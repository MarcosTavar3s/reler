import React, { useId } from 'react';
import { Search, X } from 'lucide-react';

export default function CategorySearch({ value, onChange }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-600 mb-1.5">Buscar categorias</label>
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
          placeholder="Ex.: romance, história, poesia"
          className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden"
        />
        {value && <button type="button" aria-label="Limpar busca de categorias" onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"><X aria-hidden="true" className="w-4 h-4" /></button>}
      </div>
    </div>
  );
}

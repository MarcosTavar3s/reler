import React from 'react';
import { BookOpen, MapPin } from 'lucide-react';
import { CATEGORIES, LOCATIONS_DATA, MEETING_POINTS } from '../data/constants';
import SearchableSelect from './SearchableSelect';

const categoryOptions = CATEGORIES.filter((category) => category !== 'Todos')
  .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  .map((category) => ({ value: category, label: category }));
const locationOptions = MEETING_POINTS.map((name) => {
  const location = LOCATIONS_DATA.find((item) => item.name === name);
  return { value: name, label: location?.shortName || name, description: name };
});

export default function BookCategoryAndLocationFields({ category, location, onCategoryChange, onLocationChange }) {
  return (
    <div className="grid grid-cols-1 gap-5 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 sm:grid-cols-2 sm:p-5">
      <SearchableSelect
        label="Gênero / categoria"
        required
        icon={BookOpen}
        value={category}
        onChange={onCategoryChange}
        options={categoryOptions}
        placeholder="Selecione uma categoria"
        searchPlaceholder="Buscar gênero ou categoria…"
        helper="Escolha o gênero que melhor descreve o livro."
      />
      <SearchableSelect
        label="Ponto de encontro"
        required
        icon={MapPin}
        value={location}
        onChange={onLocationChange}
        options={locationOptions}
        placeholder="Escolha um local"
        searchPlaceholder="Buscar ponto de encontro…"
        helper={location || 'Sugira um local para a troca ou doação.'}
      />
    </div>
  );
}

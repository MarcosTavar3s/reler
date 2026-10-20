const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');

export function filterCategories(categories, query) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return categories.filter((category) => words.every((word) => normalize(category).includes(word)));
}

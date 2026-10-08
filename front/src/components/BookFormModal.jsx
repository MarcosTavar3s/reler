import React, { useState, useEffect } from 'react';
import { 
  X, 
  Search, 
  Sparkles, 
  Upload, 
  BookOpen, 
  Loader2, 
  Check, 
  AlertCircle, 
  HelpCircle,
  Zap,
  ExternalLink
} from 'lucide-react';
import { CATEGORIES, CONDITIONS, MEETING_POINTS } from '../data/constants';
import { searchBookByQuery, getPopularPresets } from '../services/bookApiService';
import { useApp } from '../context/AppContext';

export default function BookFormModal() {
  const { 
    isBookFormOpen, 
    setIsBookFormOpen, 
    bookToEdit, 
    setBookToEdit, 
    addBook, 
    updateBook, 
    user 
  } = useApp();

  const isEditMode = Boolean(bookToEdit);

  // Estados do Formulário
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    category: 'Computação & TI',
    exchangePreference: 'ambos',
    condition: 'seminovo',
    conditionNotes: '',
    isbn: '',
    publisher: '',
    year: new Date().getFullYear(),
    pages: '',
    coverUrl: '',
    description: '',
    location: user.preferredLocation,
  });

  // Estados da Busca na Google Books API
  const [apiSearchQuery, setApiSearchQuery] = useState('');
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  const [apiResults, setApiResults] = useState([]);
  const [apiMessage, setApiMessage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Inicializa dados quando abre em modo de edição
  useEffect(() => {
    if (bookToEdit) {
      setFormData({
        title: bookToEdit.title || '',
        author: bookToEdit.author || '',
        category: bookToEdit.category || 'Computação & TI',
        exchangePreference: bookToEdit.exchangePreference || 'ambos',
        condition: bookToEdit.condition || 'seminovo',
        conditionNotes: bookToEdit.conditionNotes || '',
        isbn: bookToEdit.isbn || '',
        publisher: bookToEdit.publisher || '',
        year: bookToEdit.year || new Date().getFullYear(),
        pages: bookToEdit.pages || '',
        coverUrl: bookToEdit.coverUrl || '',
        description: bookToEdit.description || '',
        location: bookToEdit.location || user.preferredLocation,
      });
      setApiResults([]);
      setApiMessage(null);
    } else {
      // Reset para novo cadastro
      setFormData({
        title: '',
        author: '',
        category: 'Computação & TI',
        condition: 'seminovo',
        conditionNotes: '',
        isbn: '',
        publisher: '',
        year: new Date().getFullYear(),
        pages: '',
        coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&auto=format&fit=crop&q=80',
        description: '',
        location: user.preferredLocation,
      });
      setApiSearchQuery('');
      setApiResults([]);
      setApiMessage(null);
    }
  }, [bookToEdit, isBookFormOpen, user.preferredLocation]);

  if (!isBookFormOpen) return null;

  // Busca na Google Books / Open Library API
  const handleApiSearch = async (queryToSearch) => {
    const q = queryToSearch || apiSearchQuery;
    if (!q || !q.trim()) return;

    setIsSearchingApi(true);
    setApiMessage(null);
    try {
      const results = await searchBookByQuery(q);
      setApiResults(results);
      if (results.length === 0) {
        setApiMessage({
          type: 'warning',
          text: 'Nenhum resultado retornado pelas APIs. Você pode preencher os dados manualmente abaixo.',
        });
      } else {
        setApiMessage({
          type: 'success',
          text: `Encontramos ${results.length} resultado(s) via ${results[0].source}! Clique em um para preencher automaticamente.`,
        });
      }
    } catch (err) {
      setApiMessage({
        type: 'error',
        text: 'Erro ao consultar a API. Preencha manualmente ou selecione um preset.',
      });
    } finally {
      setIsSearchingApi(false);
    }
  };

  // Aplica o livro retornado da API aos campos do formulário
  const applyApiBook = (book) => {
    setFormData((prev) => ({
      ...prev,
      title: book.title || prev.title,
      author: book.author || prev.author,
      category: book.category || prev.category,
      isbn: book.isbn || prev.isbn,
      publisher: book.publisher || prev.publisher,
      year: book.year || prev.year,
      pages: book.pages || prev.pages,
      coverUrl: book.coverUrl || prev.coverUrl,
      description: book.description || prev.description,
    }));
    setApiResults([]);
    setApiMessage({
      type: 'success',
      text: `Dados do livro "${book.title}" preenchidos automaticamente! Agora informe o estado de conservação.`,
    });
  };

  // Upload de Foto Local: a imagem é reduzida (máx. 480px, JPEG) antes de ser salva com o livro,
  // para respeitar o limite de tamanho de um documento do Firestore.
  const handleFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 480 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        setFormData((prev) => ({ ...prev, coverUrl: canvas.toDataURL('image/jpeg', 0.7) }));
      };
      image.onerror = () => alert('Não foi possível ler esta imagem. Tente outro arquivo.');
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.author.trim()) {
      alert('Por favor, informe ao menos o título e o autor do livro.');
      return;
    }

    setIsSaving(true);
    const saved = isEditMode
      ? await updateBook(bookToEdit.id, formData)
      : await addBook(formData);
    setIsSaving(false);

    // Em caso de erro o backend já exibiu o aviso; mantém o formulário aberto para correção.
    if (!saved) return;

    setIsBookFormOpen(false);
    setBookToEdit(null);
  };


  const presets = getPopularPresets();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-3xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Cabeçalho da Modal */}
        <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
              {isEditMode ? 'Editar Livro no Acervo' : 'Cadastrar Novo Livro na Estante'}
            </h2>
          </div>

          <button
            onClick={() => {
              setIsBookFormOpen(false);
              setBookToEdit(null);
            }}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo do Formulário com Scroll */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-6">

          {/* Seção 1: Integração Google Books API (RF02 / Seção 7 do PDF) */}
          {!isEditMode && (
            <div className="bg-gradient-to-br from-brand-50/80 to-brand-50/50 p-4 sm:p-5 rounded-2xl border border-brand-100/80">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-600" />
                  <span className="text-xs sm:text-sm font-extrabold text-brand-950">
                    Preenchimento Automático via Google Books API
                  </span>
                </div>
                <span className="text-[10px] text-brand-600 font-semibold bg-white px-2 py-0.5 rounded-md border border-brand-100">
                  Google Books / OpenLibrary
                </span>
              </div>
              <p className="text-xs text-brand-900/80 mb-3 leading-relaxed">
                Digite o <strong>ISBN</strong> do livro ou busque pelo <strong>título</strong> para carregar capa, autor, sinopse e ano automaticamente:
              </p>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={apiSearchQuery}
                    onChange={(e) => setApiSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleApiSearch())}
                    placeholder="Ex: 9788575225639 ou Código Limpo ou Cálculo Stewart"
                    className="w-full pl-9 pr-3 py-2.5 bg-white text-slate-900 placeholder-slate-400 text-xs sm:text-sm rounded-xl border border-brand-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleApiSearch()}
                  disabled={isSearchingApi || !apiSearchQuery.trim()}
                  className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {isSearchingApi ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Consultando...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>Buscar na API</span>
                    </>
                  )}
                </button>
              </div>

              {/* Exemplos Rápidos para Demonstração */}
              <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto text-[11px] pb-1">
                <span className="text-brand-800/70 font-semibold shrink-0">Exemplos rápidos:</span>
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setApiSearchQuery(p.isbn || p.title);
                      applyApiBook(p);
                    }}
                    className="px-2 py-0.5 bg-white hover:bg-brand-100 text-brand-700 rounded-md border border-brand-200 shrink-0 font-medium cursor-pointer transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Feedback da API */}
              {apiMessage && (
                <div
                  className={`mt-3 p-3 rounded-xl text-xs font-medium flex items-start gap-2 ${
                    apiMessage.type === 'success'
                      ? 'bg-brand-50 text-brand-800 border border-brand-200'
                      : apiMessage.type === 'warning'
                      ? 'bg-accent-50 text-accent-800 border border-accent-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="flex-1">{apiMessage.text}</span>
                </div>
              )}

              {/* Lista de Resultados da API para Escolha */}
              {apiResults.length > 0 && (
                <div className="mt-3 space-y-2 max-h-48 overflow-y-auto pr-1">
                  <div className="text-[11px] font-bold text-brand-900 uppercase tracking-wider">
                    Selecione a edição correta:
                  </div>
                  {apiResults.map((res, index) => (
                    <div
                      key={index}
                      onClick={() => applyApiBook(res)}
                      className="p-2.5 bg-white hover:bg-brand-50/70 border border-brand-100 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors shadow-2xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={res.coverUrl}
                          alt={res.title}
                          className="w-8 h-11 object-cover rounded shadow-2xs shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 truncate">{res.title}</h4>
                          <p className="text-[11px] text-slate-500 truncate">{res.author}</p>
                          <div className="text-[10px] text-brand-600 font-semibold mt-0.5">
                            {res.publisher && `${res.publisher} • `}{res.year && `${res.year} • `}{res.isbn && `ISBN: ${res.isbn}`}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="px-2.5 py-1 bg-brand-600 text-white text-[11px] font-bold rounded-lg shrink-0"
                      >
                        Usar estes dados
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Formulário Principal */}
          <form id="book-form" onSubmit={handleSubmit} className="space-y-5">
            
            {/* Linha 1: Título e Autor */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Título do Livro *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Código Limpo"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Autor(es) *
                </label>
                <input
                  type="text"
                  required
                  value={formData.author}
                  onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                  placeholder="Ex: Robert C. Martin"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden"
                />
              </div>
            </div>

            <label className="block text-sm font-bold text-slate-700">Disponibilizar para
              <select value={formData.exchangePreference || "ambos"} onChange={e => setFormData({ ...formData, exchangePreference: e.target.value })} className="block w-full mt-2 border border-slate-200 rounded-xl p-3">
                <option value="ambos">Troca ou doação</option><option value="troca">Somente troca</option><option value="doacao">Somente doação</option>
              </select>
            </label>
            {/* Linha 2: Categoria & Ponto de Encontro */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Gênero / Categoria *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden cursor-pointer"
                >
                  {CATEGORIES.filter((c) => c !== 'Todos').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Ponto de Encontro Preferencial *
                </label>
                <select
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden cursor-pointer"
                >
                  {MEETING_POINTS.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Linha 3: Estado de Conservação (RF02 - Cards Visuais) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Estado de Conservação do Livro Físico *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CONDITIONS.map((cond) => {
                  const isSelected = formData.condition === cond.id;
                  return (
                    <div
                      key={cond.id}
                      onClick={() => setFormData({ ...formData, condition: cond.id })}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                        isSelected
                          ? 'bg-brand-50/70 border-brand-400 ring-2 ring-brand-200'
                          : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/70'
                      }`}
                    >
                      <input
                        type="radio"
                        name="condition"
                        checked={isSelected}
                        onChange={() => setFormData({ ...formData, condition: cond.id })}
                        className="mt-1 text-brand-600 focus:ring-brand-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{cond.label}</div>
                        <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
                          {cond.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Observações sobre o Estado */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Notas sobre o Estado Físico (Opcional)
              </label>
              <input
                type="text"
                value={formData.conditionNotes}
                onChange={(e) => setFormData({ ...formData, conditionNotes: e.target.value })}
                placeholder="Ex: Capítulo 2 tem pequenos grifos a lápis, restante sem marcas."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden"
              />
            </div>

            {/* Linha 4: Capa do Livro (URL ou Upload) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Foto / Capa do Livro
              </label>
              <div className="flex items-center gap-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                {/* Visualizador da Capa */}
                <div className="w-16 h-22 rounded-lg bg-slate-200 overflow-hidden shrink-0 shadow-2xs border border-slate-300">
                  <img
                    src={formData.coverUrl || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&auto=format&fit=crop&q=80'}
                    alt="Pré-visualização"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 space-y-2">
                  <input
                    type="url"
                    value={formData.coverUrl}
                    onChange={(e) => setFormData({ ...formData, coverUrl: e.target.value })}
                    placeholder="URL da imagem da capa (ex: https://...)"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:border-brand-500 outline-hidden"
                  />

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer shadow-2xs transition-colors">
                      <Upload className="w-3.5 h-3.5 text-brand-600" />
                      <span>Fazer upload de foto do livro</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <span className="text-[11px] text-slate-400">Tire uma foto do exemplar real</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Linha 5: Metadados (ISBN, Editora, Ano, Páginas) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">ISBN</label>
                <input
                  type="text"
                  value={formData.isbn}
                  onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                  placeholder="97885..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Editora</label>
                <input
                  type="text"
                  value={formData.publisher}
                  onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                  placeholder="Ex: Aleph"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Ano</label>
                <input
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value, 10) || '' })}
                  placeholder="2020"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Páginas</label>
                <input
                  type="number"
                  value={formData.pages}
                  onChange={(e) => setFormData({ ...formData, pages: parseInt(e.target.value, 10) || '' })}
                  placeholder="350"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white outline-hidden"
                />
              </div>
            </div>

            {/* Sinopse */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Sinopse / Resumo do Livro
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Breve descrição do enredo ou conteúdo acadêmico para ajudar os leitores na busca..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-hidden"
              />
            </div>

          </form>

        </div>

        {/* Rodapé com Botões de Ação */}
        <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 font-medium text-center sm:text-left">
            {!isEditMode ? (
              <span className="flex items-center gap-1.5 text-brand-700 font-bold">
                <Sparkles className="w-4 h-4 text-accent-500" />
                Seu exemplar ficará disponível para propostas de troca.
              </span>
            ) : (
              <span>As alterações ficarão visíveis imediatamente para a comunidade.</span>
            )}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setIsBookFormOpen(false);
                setBookToEdit(null);
              }}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-700 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="book-form"
              disabled={isSaving}
              className="flex-1 sm:flex-initial px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 disabled:cursor-wait text-white rounded-xl text-xs sm:text-sm font-extrabold shadow-md shadow-brand-200 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>
                {isSaving ? 'Salvando...' : isEditMode ? 'Salvar Alterações' : 'Cadastrar no Meu Acervo'}
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

import React from 'react';
import { 
  X, 
  BookOpen, 
  CheckCircle2, 
  Zap, 
  Search, 
  Library, 
  MessageSquare, 
  QrCode, 
  Leaf, 
  HeartHandshake, 
  ShieldCheck,
  Code
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function HowItWorksModal() {
  const { isHowItWorksOpen, setIsHowItWorksOpen } = useApp();

  if (!isHowItWorksOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-3xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Cabeçalho */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                Livro Livre • Guia do Protótipo Tecnológico
              </h2>
              <p className="text-xs text-slate-400">
                Mapeamento dos requisitos do documento da solução (CTA3 - UFRN)
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsHowItWorksOpen(false)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo com Scroll */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-sm text-slate-600 leading-relaxed">
          
          {/* Seção 1: Gestão de Acervo e Busca & Filtros (Foco Principal Solicitado) */}
          <div className="bg-indigo-50/70 border border-indigo-200/80 p-5 rounded-2xl">
            <h3 className="text-base font-extrabold text-indigo-950 flex items-center gap-2 mb-2">
              <Library className="w-5 h-5 text-indigo-600" />
              <span>Funcionalidades em Destaque no Protótipo</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <div className="bg-white p-3.5 rounded-xl border border-indigo-100 shadow-2xs">
                <strong className="text-indigo-900 text-xs uppercase tracking-wider block mb-1">
                  1. Gestão de Acervo (RF02)
                </strong>
                <p className="text-xs text-slate-600">
                  Estante virtual pessoal com métricas de impacto, suporte a cadastro via <strong>Google Books API</strong> (preenchimento por ISBN ou título), edição de dados, fotos reais, notas de conservação física e remoção segura.
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-indigo-100 shadow-2xs">
                <strong className="text-indigo-900 text-xs uppercase tracking-wider block mb-1">
                  2. Buscas e Filtros Avançados (RF03)
                </strong>
                <p className="text-xs text-slate-600">
                  Busca em tempo real por título, autor ou ISBN; filtros combináveis por categoria/gênero, estado de conservação, localização aproximada (pontos da UFRN e polos de Natal), raio em km e ordenação dinâmica.
                </p>
              </div>
            </div>
          </div>

          {/* Seção 2: Requisitos Funcionais do Projeto */}
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-3">
              Mapeamento Completo dos Requisitos
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">RF01 - Autenticação & Perfil:</strong> Usuário ativo identificado (ex: estudante UFRN), indicador de reputação (estrelas), histórico de trocas e local usual.
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">RF02 - Gestão de Acervo:</strong> Cadastro de livros com foto/capa, gênero, título, autor, conservação física, edição completa e exclusão na estante virtual.
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">RF03 - Busca e Filtros:</strong> Motor de pesquisa facetado por título, autor, categoria, estado físico, proximidade e locais conhecidos do campus.
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">RF04 - Sistema de Créditos e Troca 1:1:</strong> Proposta direta de permuta (um livro por outro livro) consumindo 1 crédito renovável (mecânica estilo Duolingo streaks/energia).
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">RF05 - Chat e Agendamento em Ponto de Encontro:</strong> Chat integrado para alinhar o encontro em locais oficiais e seguros (BCZM, Centro de Convivência, ECT, etc.).
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">RF06 - Avaliação e Confirmação Bilateral:</strong> Conclusão presencial via QR Code, avaliação de 1 a 5 estrelas do leitor e renovação do crédito de troca!
                </div>
              </div>
            </div>
          </div>

          {/* Seção 3: Impacto Social e Ambiental (Economia Circular) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs mb-1">
                <Leaf className="w-4 h-4 text-emerald-600" />
                <span>Aspectos Ambientais (Seção 9)</span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                Economia circular que estende o ciclo de vida dos livros físicos impressos, evitando descarte e eliminando plástico bolha, papelão e fretes rodoviários/aéreos poluentes.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-xs mb-1">
                <HeartHandshake className="w-4 h-4 text-blue-600" />
                <span>Aspectos Sociais & Acessibilidade (Seção 10)</span>
              </div>
              <p className="text-xs text-blue-800 leading-relaxed">
                Democratização do acesso a livros didáticos caros e literatura geral, fortalecendo a segurança e o convívio presencial na comunidade universitária.
              </p>
            </div>
          </div>

        </div>

        {/* Rodapé */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={() => setIsHowItWorksOpen(false)}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Fechar e Explorar o Protótipo
          </button>
        </div>

      </div>
    </div>
  );
}

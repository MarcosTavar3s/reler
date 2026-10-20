import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, FileText, ShieldCheck, X } from 'lucide-react';

const UPDATED_AT = '20 de outubro de 2026';

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h3 className="text-base font-extrabold text-[#304751]">{title}</h3>
      {children}
    </section>
  );
}

function TermsOfUse() {
  return (
    <div className="space-y-6">
      <Section title="1. Sobre o REler e estes termos">
        <p>
          O REler é um projeto de alunos da Escola de Ciências e Tecnologia da UFRN,
          voltado à circulação de livros físicos entre leitores em Natal/RN e na
          comunidade universitária. A plataforma aproxima pessoas para trocas e doações
          e oferece catálogo, propostas, chat e registro das entregas.
        </p>
        <p>
          Estes termos definem as regras de participação. A referência à UFRN e aos
          pontos do campus não significa que a Universidade organize, supervisione
          ou garanta cada negociação ou encontro.
        </p>
      </Section>

      <Section title="2. Sua conta e seus compromissos">
        <p>
          Informe dados verdadeiros, mantenha seu perfil atualizado e proteja sua
          senha e seus códigos de acesso. Não utilize a conta de outra pessoa nem
          se passe por outro leitor. O acesso às funcionalidades da comunidade
          depende da verificação do e-mail.
        </p>
        <p>
          Você deve ter capacidade legal para assumir os compromissos de uma troca.
          Quando a lei exigir, a participação de menores de idade deve contar com
          a assistência ou representação de seu responsável legal, inclusive nos
          encontros presenciais.
        </p>
      </Section>

      <Section title="3. Anúncios, trocas e créditos">
        <ul className="list-disc pl-5 space-y-2">
          <li>Cadastre apenas exemplares que você tenha o direito de disponibilizar. Descreva corretamente edição, estado de conservação, anotações, avarias e itens faltantes.</li>
          <li>As negociações podem envolver troca direta de um livro por outro ou doação com créditos de leitura, conforme as opções exibidas na plataforma.</li>
          <li>Os créditos são unidades internas de participação: não são moeda, investimento ou promessa de ganho e não podem ser comprados, vendidos ou resgatados em dinheiro.</li>
          <li>Uma solicitação com créditos pode reservar parte do seu saldo até a conclusão ou o encerramento da negociação. Confira os valores e as condições antes de confirmar.</li>
          <li>É proibido vender livros, cobrar valores financeiros, anunciar exemplares ilícitos ou usar o serviço para fraude, spam, assédio, discriminação ou violação de direitos de terceiros.</li>
        </ul>
      </Section>

      <Section title="4. Combine e confirme a entrega com cuidado">
        <p>
          Combine local, data e horário pelo chat. Avise a outra pessoa se precisar
          cancelar ou reagendar. Prefira locais públicos, iluminados e movimentados,
          durante o horário de funcionamento, como a BCZM e o Centro de Convivência
          da UFRN. A indicação de um local não garante a segurança do encontro.
        </p>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
          <p className="font-bold">Confira o livro antes de confirmar a entrega.</p>
          <p className="mt-1">
            Compartilhe ou valide o código de entrega ou QR Code somente no encontro,
            depois de conferir o exemplar e concordar com a troca. A conclusão depende
            da confirmação dos dois participantes. Não envie dinheiro, documentos,
            senhas ou códigos de acesso pelo chat.
          </p>
        </div>
        <p>
          Em caso de divergência ou comportamento inadequado, use a opção de denúncia
          na negociação. O registro pode suspender o andamento para análise da moderação.
          Se houver risco à sua segurança, interrompa o encontro e procure as autoridades
          competentes; o chat não é um serviço de emergência.
        </p>
      </Section>

      <Section title="5. Responsabilidades e limites do serviço">
        <p>
          Os participantes são responsáveis pelas informações dos anúncios, pela
          disponibilidade e procedência dos livros e pelos compromissos que assumem.
          O REler não mantém a posse dos exemplares, não realiza transporte ou
          pagamentos e não inspeciona previamente os livros nem acompanha os encontros.
        </p>
        <p>
          A plataforma não pode garantir o comportamento de outros usuários, o estado
          de cada exemplar ou a realização de uma troca. Esses limites não afastam
          responsabilidades atribuídas por lei ao REler nem implicam renúncia a
          direitos dos participantes.
        </p>
      </Section>

      <Section title="6. Conteúdo e moderação">
        <p>
          Publique somente textos e imagens que você possa utilizar. Você mantém os
          direitos sobre seu conteúdo e autoriza sua exibição na medida necessária
          ao catálogo, ao perfil e às negociações. Não exponha dados pessoais de
          terceiros em anúncios, fotos, avaliações ou mensagens.
        </p>
        <p>
          A moderação pode analisar denúncias, suspender negociações e restringir
          contas que violem estas regras, considerando a gravidade do caso e a
          proteção da comunidade. Avaliações devem relatar a experiência de forma
          respeitosa, sem ameaças ou exposição de informações privadas.
        </p>
      </Section>

      <Section title="7. Encerramento, alterações e legislação">
        <p>
          Você pode solicitar a exclusão da conta em “Conta & Segurança”, nas
          configurações do perfil. Trocas aceitas ou encontros agendados precisam
          ser concluídos ou cancelados antes da exclusão pelo aplicativo. O destino
          dos registros é explicado na Política de Privacidade.
        </p>
        <p>
          O serviço pode passar por manutenção, correções e mudanças de funcionalidades.
          Consulte a data desta versão para identificar atualizações dos documentos.
          Mudanças não autorizam tratamentos incompatíveis com a legislação, e um novo
          consentimento deve ser solicitado quando legalmente necessário. Aplicam-se
          as leis brasileiras, preservados os direitos e as regras de competência
          previstos em lei.
        </p>
      </Section>
    </div>
  );
}

function PrivacyPolicy() {
  return (
    <div className="space-y-6">
      <Section title="1. Sobre esta política">
        <p>
          Esta política explica como os dados pessoais são utilizados no REler,
          projeto de alunos da Escola de Ciências e Tecnologia da UFRN. O tratamento
          deve observar a Lei Geral de Proteção de Dados Pessoais (LGPD) e as demais
          normas aplicáveis.
        </p>
      </Section>

      <Section title="2. Quais dados são utilizados e para quê">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Cadastro e autenticação:</strong> identificador da conta, nome, e-mail, situação de verificação e, no acesso pelo Google, dados de perfil disponibilizados por esse provedor. Servem para identificar você, autenticar o acesso e recuperar a conta. A senha é gerenciada pelo Firebase Authentication.</li>
          <li><strong>Perfil:</strong> foto, apresentação, vínculo informado com a comunidade, gêneros favoritos, ponto de encontro preferido e telefone, quando preenchidos. Servem para apresentar seu perfil e facilitar o contato nas negociações.</li>
          <li><strong>Atividade na comunidade:</strong> anúncios, fotos dos exemplares, propostas, mensagens, agendamentos, confirmações de entrega, saldo de créditos, avaliações e denúncias. Servem para realizar e registrar trocas, calcular reputação e analisar irregularidades.</li>
          <li><strong>Dados técnicos:</strong> endereço IP, informações das requisições e registros de erro e acesso podem ser tratados pela aplicação e pelos provedores de infraestrutura para operar o serviço, diagnosticar falhas e prevenir abuso.</li>
        </ul>
        <p>
          Os mapas e os cálculos de distância usam os pontos de encontro cadastrados
          e o local preferido informado no perfil. A versão atual não solicita a
          localização GPS do dispositivo nem realiza rastreamento contínuo.
        </p>
        <p>
          Evite incluir endereço residencial, documentos, dados de saúde ou outras
          informações sensíveis em campos livres, fotos e conversas. Dados de perfil
          opcionais podem ser alterados nas configurações; os dados indispensáveis
          de conta e negociação são necessários para oferecer essas funcionalidades.
        </p>
      </Section>

      <Section title="3. Bases legais do tratamento">
        <p>
          O tratamento necessário à criação da conta e à realização das negociações
          se fundamenta na execução do serviço solicitado. Obrigações legais e o
          exercício regular de direitos podem justificar a conservação de registros.
          A prevenção de fraudes e a segurança podem se apoiar no legítimo interesse,
          mediante avaliação de necessidade, proporcionalidade e dos seus direitos.
        </p>
        <p>
          Quando um tratamento depender de consentimento, ele deve ser solicitado
          de forma específica e poderá ser revogado. A ciência desta política não
          representa autorização genérica para qualquer uso dos seus dados.
        </p>
      </Section>

      <Section title="4. Quem pode visualizar os dados">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Outros leitores:</strong> o perfil público pode mostrar nome, foto, apresentação, vínculo informado, preferências, ponto de encontro preferido, reputação, contadores de atividade e avaliações recebidas. Anúncios também exibem informações do exemplar e do anunciante. Não trate esses campos como informações privadas.</li>
          <li><strong>Participantes de uma negociação:</strong> têm acesso à conversa e aos dados da troca. O telefone, se informado, fica disponível à contraparte após o aceite, inclusive em negociações concluídas ou em disputa; ele não integra o perfil público. O e-mail não é exibido no perfil público.</li>
          <li><strong>Administração e moderação:</strong> podem acessar os registros necessários à operação, à análise de denúncias e à proteção da comunidade, dentro das permissões administrativas.</li>
          <li><strong>Provedores e autoridades:</strong> dados são processados pelos serviços de infraestrutura necessários à plataforma e podem ser fornecidos para cumprir obrigação legal ou ordem válida de autoridade competente.</li>
        </ul>
      </Section>

      <Section title="5. Serviços externos e armazenamento no navegador">
        <p>
          O REler utiliza Google Firebase para autenticação, banco de dados e
          armazenamento de arquivos. A busca bibliográfica consulta Google Books e
          Open Library; os mapas carregam imagens do OpenStreetMap. Capas, fotos e
          outras imagens externas podem ser carregadas dos endereços associados aos
          anúncios. Essas conexões podem transmitir IP e dados técnicos da requisição;
          pesquisas bibliográficas também enviam os termos consultados ao respectivo
          serviço.
        </p>
        <p>
          A autenticação e os recursos locais do navegador mantêm a sessão e dados
          técnicos necessários ao funcionamento. A versão atual não integra ferramentas
          de publicidade comportamental ou de análise de audiência. Restringir o
          armazenamento do navegador pode afetar o acesso e a persistência da sessão.
        </p>
        <p>
          Provedores podem processar dados fora do Brasil. Quando houver transferência
          internacional, devem ser observados os mecanismos e as garantias exigidos
          pela LGPD. O acesso pelo Google e o uso de serviços externos também estão
          sujeitos às respectivas políticas de privacidade.
        </p>
      </Section>

      <Section title="6. Conservação e exclusão de dados">
        <p>
          Os dados de conta e os registros das atividades são mantidos para o
          funcionamento do serviço. Ao excluir sua conta pelo aplicativo, são
          removidos o cadastro de autenticação, o perfil e os anúncios elegíveis
          para remoção, e propostas pendentes são canceladas.
        </p>
        <p>
          A exclusão da conta não apaga automaticamente todos os históricos de trocas,
          mensagens, avaliações, denúncias ou arquivos enviados. Também não elimina
          cópias que outros participantes tenham feito. A permanência de registros
          deve se limitar ao necessário para obrigações legais, solução de disputas
          e exercício de direitos, com acesso restrito quando cabível; não é uma
          autorização para conservação ilimitada.
        </p>
      </Section>

      <Section title="7. Seus direitos e os recursos disponíveis">
        <p>
          Nos termos da LGPD, você pode solicitar confirmação e acesso ao tratamento,
          correção, informação sobre compartilhamento, anonimização, bloqueio ou
          eliminação de dados desnecessários ou irregulares, portabilidade nos termos
          da regulamentação, revogação de consentimento e revisão de decisões tomadas
          unicamente por tratamento automatizado que afetem seus interesses. O
          exercício desses direitos é gratuito, observadas as hipóteses legais.
        </p>
        <p>
          Nas configurações do perfil, você pode editar seus dados e acessar
          “Conta & Segurança” para baixar um JSON com o perfil e um resumo da conta,
          ou excluir a conta. Esse arquivo é um resumo: não inclui o conteúdo integral
          das conversas e do histórico e não substitui um pedido completo de acesso
          ou de portabilidade. As limitações desses recursos não restringem os seus
          direitos previstos em lei.
        </p>
        <p>
          Você também pode consultar as orientações da{' '}
          <a href="https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#007c78] underline underline-offset-2">
            Autoridade Nacional de Proteção de Dados (ANPD)
          </a>{' '}
          sobre o exercício de direitos e a apresentação de reclamações.
        </p>
      </Section>

      <Section title="8. Segurança e atualizações">
        <p>
          O serviço utiliza autenticação, verificação de e-mail e controles de acesso
          aos registros. Nenhum sistema elimina todos os riscos: proteja suas
          credenciais e evite compartilhar informações pessoais além do necessário.
          Incidentes que possam gerar risco ou dano relevante devem ser avaliados
          e comunicados aos titulares e à ANPD quando exigido pela legislação.
        </p>
        <p>
          Esta política pode ser atualizada para refletir mudanças do serviço ou
          exigências legais. A data desta versão aparece no início do documento.
          Novas finalidades que dependam de consentimento exigem uma manifestação
          específica, sem serem autorizadas apenas pela atualização do texto.
        </p>
      </Section>
    </div>
  );
}

export default function LegalDocumentsModal({ onClose, onAccept, initialDocument = 'terms' }) {
  const dialogRef = useRef(null);
  const contentRef = useRef(null);
  const [documentType, setDocumentType] = useState(initialDocument);
  const isPrivacy = documentType === 'privacy';

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  const selectDocument = (nextDocument) => {
    setDocumentType(nextDocument);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="legal-modal-title"
      aria-describedby="legal-modal-description"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-3xl max-h-[90dvh] overflow-hidden p-0 rounded-3xl border border-slate-200 bg-white text-slate-700 shadow-2xl backdrop:bg-[#071317]/80 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[calc(90dvh-2px)] flex-col overflow-hidden">
        <header className="shrink-0 bg-[#12323a] px-5 py-5 text-white sm:px-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wide text-teal-200">
                <BookOpen className="h-4 w-4" aria-hidden="true" /> REler · Nossa comunidade
              </div>
              <h2 id="legal-modal-title" className="text-xl font-extrabold sm:text-2xl">Termos e privacidade</h2>
              <p id="legal-modal-description" className="mt-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
                Conheça as regras de participação e como seus dados são utilizados.
              </p>
            </div>
            <button type="button" autoFocus onClick={onClose} aria-label="Fechar termos e privacidade" className="shrink-0 rounded-xl p-2 text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200 cursor-pointer">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <nav aria-label="Documentos da comunidade" className="grid shrink-0 grid-cols-2 gap-2 border-b border-slate-200 bg-slate-50 p-3 sm:px-7">
          {[
            { id: 'terms', label: 'Termos de Uso', Icon: FileText },
            { id: 'privacy', label: 'Política de Privacidade', Icon: ShieldCheck },
          ].map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-pressed={documentType === id} aria-controls="legal-document-content" onClick={() => selectDocument(id)} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#078d87] sm:text-sm cursor-pointer ${documentType === id ? 'bg-[#078d87] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{label}
            </button>
          ))}
        </nav>

        <div ref={contentRef} id="legal-document-content" role="region" aria-labelledby="legal-document-title" tabIndex={0} className="min-h-0 overflow-y-auto overscroll-contain px-5 py-6 text-sm leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#078d87] sm:px-7">
          <div className="mb-6 border-b border-slate-200 pb-5">
            <p className="text-xs font-semibold text-slate-500">Versão de {UPDATED_AT}</p>
            <h2 id="legal-document-title" className="mt-1 text-xl font-extrabold text-[#304751]">{isPrivacy ? 'Política de Privacidade' : 'Termos de Uso'}</h2>
            <p className="mt-2 text-slate-600">{isPrivacy ? 'Transparência sobre seus dados, suas escolhas e seus direitos.' : 'Regras para compartilhar livros com respeito, clareza e cuidado.'}</p>
          </div>
          {isPrivacy ? <PrivacyPolicy /> : <TermsOfUse />}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-7">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-[#078d87] cursor-pointer">Fechar</button>
          {onAccept && (
            <button type="button" onClick={onAccept} className="rounded-xl bg-[#078d87] px-5 py-3 text-xs font-bold text-white hover:bg-[#007c78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#078d87] cursor-pointer">
              Aceitar termos e declarar ciência da política
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
}

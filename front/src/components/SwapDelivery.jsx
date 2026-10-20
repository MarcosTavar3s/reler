import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Camera, ImageUp, CheckCircle2, X, ClipboardPaste } from 'lucide-react';
import { useApp } from '../context/AppContext';
import SwapReportButton from './SwapReportButton';

export const MEETING_LOCATIONS = [
  'UFRN - Biblioteca Central Zila Mamede (BCZM)',
  'UFRN - Centro de Convivência',
  'UFRN - Setor de Aulas III',
  'UFRN - Instituto Metrópole Digital (IMD)',
  'Shopping Midway Mall (Praça de Alimentação)',
  'Natal Shopping (Praça de Alimentação)',
];

/**
 * Extrai o código de confirmação de 10 caracteres alfanuméricos tanto de uma URI
 * `reler://swap/{id}/confirm?code=ABCDEF1234` quanto do código puro.
 */
export function extractConfirmationCodeFromPayload(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  const trimmed = rawText.trim();
  if (!trimmed) return '';

  try {
    const parsedUrl = new URL(trimmed);
    const codeParam = parsedUrl.searchParams.get('code');
    if (codeParam) {
      const cleanParam = codeParam.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (cleanParam.length === 10) return cleanParam;
    }
  } catch {
    // Não é uma URI completa; segue para correspondência por regex.
  }

  const queryMatch = trimmed.match(/[?&]code=([A-Za-z0-9]{10})\b/i);
  if (queryMatch) {
    return queryMatch[1].toUpperCase();
  }

  const compact = trimmed.replace(/[\s-]+/g, '');
  if (/^[A-Za-z0-9]{10}$/.test(compact)) {
    return compact.toUpperCase();
  }

  const tokenMatch = trimmed.match(/\b([A-Za-z0-9]{10})\b/);
  if (tokenMatch) {
    return tokenMatch[1].toUpperCase();
  }

  return '';
}

export default function SwapDelivery({ swap, busy, run }) {
  const { user, api, confirmReceipt } = useApp();
  const [token, setToken] = useState(null);
  const [qr, setQr] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [received, setReceived] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const [error, setError] = useState('');

  // Estados e referências do leitor de QR Code
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const [scanSuccess, setScanSuccess] = useState('');
  const [nativePasteInput, setNativePasteInput] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);
  const imageInputRef = useRef(null);

  const supportsBarcodeDetector =
    typeof window !== 'undefined' && 'BarcodeDetector' in window;

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignora falha ao encerrar track já finalizada
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    let alive = true;
    setQr('');
    if (token) {
      const payload = `reler://swap/${swap.id}/confirm?code=${token.code}`;
      QRCode.toDataURL(payload, { width: 220, margin: 2 })
        .then((url) => {
          if (alive) setQr(url);
        })
        .catch(() => {
          if (alive) setError('QR indisponível. Use o código manual.');
        });
    }
    return () => {
      alive = false;
    };
  }, [token, swap.id]);

  // Garante que o stream seja associado ao elemento <video> assim que montado
  useEffect(() => {
    if (scannerOpen && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play?.().catch(() => {});
    }
  }, [scannerOpen, cameraActive]);

  const applyDetectedCode = useCallback(
    (parsedCode, message = 'QR Code lido com sucesso!') => {
      stopCamera();
      setScannerOpen(false);
      setCodeInput(parsedCode);
      setScanSuccess(`${message} Código ${parsedCode} preenchido.`);
      setScannerError('');
      setNativePasteInput('');
    },
    [stopCamera]
  );

  const openCameraScanner = async () => {
    setError('');
    setScannerError('');
    setScanSuccess('');
    setScannerOpen(true);

    if (!navigator?.mediaDevices?.getUserMedia) {
      setScannerError(
        'Seu navegador não disponibiliza acesso direto à câmera. Envie uma imagem/captura do QR Code ou cole o link/código lido pela câmera nativa do celular.'
      );
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play?.().catch(() => {});
      }

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        scanTimerRef.current = setInterval(async () => {
          const videoEl = videoRef.current;
          if (!videoEl || videoEl.readyState < 2) return;
          try {
            const barcodes = await detector.detect(videoEl);
            for (const barcode of barcodes) {
              const parsed = extractConfirmationCodeFromPayload(barcode.rawValue || '');
              if (parsed) {
                applyDetectedCode(parsed, 'QR Code lido pela câmera!');
                return;
              }
            }
          } catch {
            // Ignora erros transitórios durante a leitura de quadros de vídeo
          }
        }, 300);
      } else {
        setScannerError(
          'Este navegador não suporta leitura automática de QR Code (BarcodeDetector). Você pode apontar a câmera nativa do celular e colar o link/código abaixo.'
        );
      }
    } catch {
      stopCamera();
      setScannerError(
        'Permissão da câmera negada ou câmera indisponível. Você pode ler o QR Code de uma imagem/captura ou colar o código abaixo.'
      );
    }
  };

  const closeScanner = () => {
    stopCamera();
    setScannerOpen(false);
    setScannerError('');
  };

  const handleImageQrRead = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setScannerError('');
    setScanSuccess('');

    if (!('BarcodeDetector' in window) || typeof createImageBitmap !== 'function') {
      setScannerError(
        'Seu navegador não suporta leitura de QR Code em imagens (BarcodeDetector). Cole o link ou digite os 10 caracteres abaixo.'
      );
      return;
    }

    try {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const bitmap = await createImageBitmap(file);
      const barcodes = await detector.detect(bitmap);
      bitmap.close?.();

      const parsed = barcodes
        .map((b) => extractConfirmationCodeFromPayload(b.rawValue || ''))
        .find(Boolean);

      if (parsed) {
        applyDetectedCode(parsed, 'QR Code lido da imagem!');
      } else {
        setScannerError('Nenhum QR Code válido do REler foi encontrado na imagem selecionada.');
      }
    } catch {
      setScannerError('Não foi possível processar a imagem selecionada. Tente outra captura ou cole o código.');
    }
  };

  const handleNativePasteApply = (rawVal) => {
    setNativePasteInput(rawVal);
    const parsed = extractConfirmationCodeFromPayload(rawVal);
    if (parsed) {
      applyDetectedCode(parsed, 'Código extraído com sucesso!');
    }
  };

  const handleCodeInputChange = (e) => {
    const raw = e.target.value;
    setScanSuccess('');
    if (raw.includes('://') || raw.includes('code=') || raw.trim().length > 10) {
      const extracted = extractConfirmationCodeFromPayload(raw);
      if (extracted) {
        setCodeInput(extracted);
        setScanSuccess(`Código ${extracted} identificado automaticamente.`);
        return;
      }
    }
    setCodeInput(raw.replace(/\s/g, '').toUpperCase().slice(0, 10));
  };

  const donor = swap.kind === 'doacao' && swap.type === 'recebida';
  const myConfirmed = swap.confirmedBy.includes(user.id);
  const theirs = swap.confirmedBy.includes(swap.otherUser.id);
  const remaining = token ? Math.max(0, Math.ceil((Date.parse(token.expiresAt) - clock) / 1000)) : 0;

  const generate = () =>
    run(async () => {
      try {
        setToken(await api.createDeliveryToken(swap.id));
        setError('');
        return true;
      } catch (e) {
        setError(e.message);
        return false;
      }
    });

  return (
    <section className="rounded-2xl bg-brand-50 border border-brand-200 p-4 space-y-4">
      <h3 className="font-bold text-brand-950">Confirmar a entrega no encontro</h3>
      <p className="text-sm text-brand-900">
        Confirme somente depois da entrega presencial. Cada pessoa usa o código da outra; a operação termina após as duas confirmações.
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl bg-white p-4 border border-brand-100">
          <p className="text-sm font-bold mb-3">1. Mostre seu código para {swap.otherUser.name}</p>
          {theirs ? (
            <p className="text-sm text-brand-700">O outro leitor já confirmou sua parte.</p>
          ) : (
            <>
              {token && remaining > 0 && (
                <>
                  {qr && (
                    <img
                      src={qr}
                      alt="QR com seu código de entrega"
                      width="220"
                      height="220"
                      className="mx-auto"
                    />
                  )}
                  <p className="font-mono text-xl font-bold text-center tracking-widest select-all">
                    {token.code}
                  </p>
                  <p className="text-xs text-slate-500 text-center mt-1">
                    Válido por {Math.floor(remaining / 60)}:
                    {String(remaining % 60).padStart(2, '0')}
                  </p>
                </>
              )}
              {token && !remaining && (
                <p className="text-sm text-rose-700">Código expirado. Gere outro.</p>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={generate}
                className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
              >
                {token ? 'Gerar novo código' : 'Gerar QR / código'}
              </button>
            </>
          )}
        </div>
        <div className="rounded-xl bg-white p-4 border border-brand-100">
          {myConfirmed ? (
            <p className="text-sm text-brand-800 font-semibold">
              Você confirmou a entrega. Aguardando {swap.otherUser.name}.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanCode =
                  extractConfirmationCodeFromPayload(codeInput) ||
                  codeInput.trim().toUpperCase();
                run(() => confirmReceipt(swap.id, cleanCode));
              }}
              className="space-y-3"
            >
              <p className="text-sm font-bold text-slate-900">2. Use o código do outro leitor</p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={scannerOpen ? closeScanner : openCameraScanner}
                  className="inline-flex items-center gap-2 rounded-xl border border-brand-300 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-800 hover:bg-brand-100 disabled:opacity-40"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  {scannerOpen ? 'Fechar leitor de QR Code' : 'Ler QR Code com a câmera'}
                </button>
              </div>

              {scannerOpen && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Leitor de QR Code do encontro
                    </span>
                    <button
                      type="button"
                      onClick={closeScanner}
                      aria-label="Fechar leitor"
                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="overflow-hidden rounded-xl bg-slate-900 aspect-video flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {scannerError && (
                    <p role="alert" className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                      {scannerError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageQrRead}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <ImageUp className="w-3.5 h-3.5 shrink-0" />
                      Ler QR Code de uma imagem/captura
                    </button>
                  </div>

                  <div className="space-y-1.5 border-t border-slate-200 pt-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      {supportsBarcodeDetector
                        ? 'Ou cole o link/código lido pela câmera nativa do celular:'
                        : 'Cole aqui o link ou código lido pela câmera nativa do celular:'}
                      <div className="mt-1 flex gap-1.5">
                        <input
                          type="text"
                          value={nativePasteInput}
                          onChange={(e) => handleNativePasteApply(e.target.value)}
                          placeholder="reler://swap/.../confirm?code=ABCDEF1234"
                          className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                        {navigator?.clipboard?.readText && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const clip = await navigator.clipboard.readText();
                                if (clip) handleNativePasteApply(clip);
                              } catch {
                                // Permissão da área de transferência pode não estar disponível
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <ClipboardPaste className="w-3.5 h-3.5" />
                            Colar
                          </button>
                        )}
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {scanSuccess && (
                <p
                  role="status"
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  {scanSuccess}
                </p>
              )}

              <label className="block text-sm font-semibold">
                Código do outro leitor
                <input
                  value={codeInput}
                  onChange={handleCodeInputChange}
                  required
                  maxLength={10}
                  pattern="[A-Za-z0-9]{10}"
                  autoComplete="off"
                  className="block w-full mt-2 border border-slate-200 rounded-xl p-3 font-mono tracking-widest focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  placeholder="10 caracteres"
                />
              </label>
              <p className="text-xs text-slate-500">
                Você pode ler o QR com a câmera do celular ou inserir o código de 10 caracteres aqui.
              </p>
              <label className="flex items-start gap-3 text-sm leading-6 text-slate-700 rounded-xl bg-slate-50 border border-slate-200 p-3">
                <input
                  className="mt-1 h-4 w-4 accent-brand-600 shrink-0"
                  type="checkbox"
                  checked={received}
                  onChange={(e) => setReceived(e.target.checked)}
                  required
                />
                {donor
                  ? 'Entreguei o livro combinado à outra pessoa.'
                  : 'Recebi e conferi o livro combinado.'}
              </label>
              <button
                disabled={busy || !received || codeInput.length !== 10}
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
              >
                {donor ? 'Confirmar que entreguei' : 'Confirmar meu recebimento'}
              </button>
            </form>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      <div className="border-t border-brand-200 pt-4">
        <p className="mb-3 text-sm text-brand-900">
          Algo deu errado? Envie uma denúncia para análise do administrador antes de finalizar.
        </p>
        <SwapReportButton swap={swap} source="finalizacao" disabled={busy} run={run} />
      </div>
    </section>
  );
}



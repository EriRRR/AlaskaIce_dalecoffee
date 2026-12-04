import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, RotateCcw, X } from 'lucide-react';

interface MenuQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandTitle: string;
}

export function getDefaultPermanentMenuUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://alaskaice-dalecoffee.pages.dev/?menu=1';
  }
  try {
    const url = new URL(window.location.href);
    url.search = 'menu=1';
    url.hash = '';
    return url.toString();
  } catch {
    return `${window.location.origin}/?menu=1`;
  }
}

export function MenuQrModal({ isOpen, onClose, brandTitle }: MenuQrModalProps) {
  const [menuUrl, setMenuUrl] = useState<string>(() => getDefaultPermanentMenuUrl());
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [qrSvgDataUrl, setQrSvgDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const trimmed = menuUrl.trim();
    if (!/^https?:\/\/[^\s]+$/i.test(trimmed)) {
      setQrError('Ingresa una URL válida que empiece con https:// o http://');
      setQrPngUrl('');
      setQrSvgDataUrl('');
      return;
    }
    setQrError('');

    Promise.all([
      QRCode.toDataURL(trimmed, {
        width: 1024,
        margin: 3,
        errorCorrectionLevel: 'H',
        color: { dark: '#08090B', light: '#FFFFFF' },
      }),
      QRCode.toString(trimmed, {
        type: 'svg',
        width: 320,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark: '#08090B', light: '#FFFFFF' },
      }),
    ])
      .then(([pngData, svgMarkup]) => {
        if (!active) return;
        setQrPngUrl(pngData);
        setQrSvgDataUrl(
          `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`
        );
      })
      .catch(() => {
        if (!active) return;
        setQrError('No se pudo generar el código QR para este enlace.');
      });

    return () => {
      active = false;
    };
  }, [isOpen, menuUrl]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadFile = (href: string, filename: string) => {
    if (!href) return;
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Código QR permanente del menú"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md bg-[#101216] text-[#F5F5F7] border border-white/12 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <QrCode className="w-5 h-5 text-blue-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-white truncate">
              QR del menú
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de QR"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 bg-[#161920] border border-white/10 rounded-2xl flex flex-col items-center text-center">
            {qrError ? (
              <p className="text-xs font-medium text-rose-300 py-12">{qrError}</p>
            ) : qrPngUrl ? (
              <div className="p-3 bg-white rounded-xl shadow-xs">
                <img
                  src={qrPngUrl}
                  alt={`Código QR del menú de ${brandTitle}`}
                  className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                />
              </div>
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-xs text-zinc-400">
                Generando QR...
              </div>
            )}
            <p className="text-xs font-semibold text-white mt-3">
              {brandTitle || 'Alaska Ice'}
            </p>
            <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed max-w-xs">
              Enlace permanente al menú en vivo. No caduca aunque cambien precios o bebidas.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-zinc-200">
                Enlace del menú
              </label>
              <button
                type="button"
                onClick={() => setMenuUrl(getDefaultPermanentMenuUrl())}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Usar URL actual</span>
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="url"
                value={menuUrl}
                onChange={(e) => setMenuUrl(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#1A1E26] border border-white/12 rounded-lg font-mono text-white"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-2 text-xs font-semibold bg-white/10 hover:bg-white/15 text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={!qrPngUrl}
              onClick={() => handleDownloadFile(qrPngUrl, 'menu-alaska-ice-qr.png')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-zinc-200 text-[#08090B] text-xs font-bold rounded-lg cursor-pointer disabled:opacity-40"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Descargar PNG</span>
            </button>
            <button
              type="button"
              disabled={!qrSvgDataUrl}
              onClick={() => handleDownloadFile(qrSvgDataUrl, 'menu-alaska-ice-qr.svg')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-40"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Descargar SVG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

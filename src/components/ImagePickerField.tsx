import { ChangeEvent, useRef, useState } from 'react';
import { Sparkles, Upload } from 'lucide-react';
import { MediaAsset, PRESET_GALLERY } from '../data/menu';
import {
  ImageOptimizationProfile,
  compressImageFileDetailed,
  formatBytes,
  optimizeImageFromUrl,
} from '../lib/imageCompressor';
import { uploadMediaAsset } from '../services/cmsService';
import { ResilientImage } from './ResilientImage';

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  mediaAssets: MediaAsset[];
  uid: string;
  allowEmpty?: boolean;
  profile?: ImageOptimizationProfile;
}

export function ImagePickerField({
  label,
  value,
  onChange,
  mediaAssets,
  uid,
  allowEmpty = true,
  profile = 'gallery',
}: ImagePickerFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastProcessedUrlRef = useRef<string>('');
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [optimizationNote, setOptimizationNote] = useState('');

  const allChoices = [
    ...PRESET_GALLERY.map((item) => ({ id: item.id, title: item.title, src: item.src })),
    ...mediaAssets.map((item) => ({ id: item.id, title: item.title, src: item.src })),
  ];

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setOptimizationNote('');
    setProcessing(true);
    try {
      const result = await compressImageFileDetailed(file, profile);
      const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 50) || 'Foto subida';
      await uploadMediaAsset(cleanName, result.dataUrl, uid);
      onChange(result.dataUrl);
      setOptimizationNote(
        `Optimizada automáticamente a ${result.format.toUpperCase()} (${result.width}×${result.height}): ${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)}`
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleOptimizeExternalUrl = async (candidateUrl: string) => {
    const trimmed = candidateUrl.trim();
    if (!trimmed.startsWith('https://') || lastProcessedUrlRef.current === trimmed) return;
    lastProcessedUrlRef.current = trimmed;
    setUploadError('');
    setOptimizationNote('');
    setProcessing(true);
    try {
      const outcome = await optimizeImageFromUrl(trimmed, profile);
      onChange(outcome.src);
      if (outcome.optimized && outcome.summary) {
        setOptimizationNote(outcome.summary);
      } else {
        setOptimizationNote(
          'URL externa aplicada (el servidor externo no permite re-compresión directa; usa "Subir y optimizar" para convertirla a WebP).'
        );
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'URL de imagen inválida.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
          {label}
        </span>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={processing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[var(--accent-cobalt)] hover:bg-[var(--surface-subtle)] rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{processing ? 'Optimizando...' : 'Subir y optimizar'}</span>
          </button>
        </div>
      </div>

      {/* Thumbnail strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {allowEmpty && (
          <button
            type="button"
            onClick={() => {
              setOptimizationNote('');
              lastProcessedUrlRef.current = '';
              onChange('');
            }}
            className={`shrink-0 px-3 h-14 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              value === ''
                ? 'border-[var(--accent-cobalt)] bg-[var(--surface-card)] text-[var(--accent-cobalt)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)]'
            }`}
          >
            Sin foto
          </button>
        )}

        {allChoices.map((choice) => {
          const isSelected = value === choice.src;
          return (
            <button
              key={choice.id}
              type="button"
              onClick={() => {
                setOptimizationNote('');
                lastProcessedUrlRef.current = '';
                onChange(choice.src);
              }}
              title={choice.title}
              className={`shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                isSelected
                  ? 'border-[var(--accent-cobalt)] ring-2 ring-[var(--accent-cobalt)]/20'
                  : 'border-[var(--border-hairline)] opacity-80 hover:opacity-100'
              }`}
            >
              <ResilientImage
                src={choice.src}
                alt={choice.title}
                className="w-full h-full object-cover"
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value.startsWith('data:image/') ? '' : value}
          onChange={(e) => {
            setOptimizationNote('');
            onChange(e.target.value);
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text').trim();
            if (pasted.startsWith('https://')) {
              window.setTimeout(() => void handleOptimizeExternalUrl(pasted), 0);
            }
          }}
          onBlur={(e) => {
            const val = e.target.value.trim();
            if (val.startsWith('https://')) {
              void handleOptimizeExternalUrl(val);
            }
          }}
          placeholder={
            value.startsWith('data:image/')
              ? 'Foto optimizada en WebP lista (o pega otra URL https://)'
              : 'O pega una URL https:// de imagen (se optimizará automáticamente)...'
          }
          className="flex-1 px-3 py-2 text-xs bg-white border border-[var(--border-hairline)] rounded-lg text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-cobalt)]"
        />
      </div>

      {optimizationNote && (
        <p className="flex items-center gap-1.5 text-xs text-emerald-800 font-medium">
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{optimizationNote}</span>
        </p>
      )}

      {uploadError && (
        <p className="text-xs text-rose-700 font-medium">{uploadError}</p>
      )}
    </div>
  );
}

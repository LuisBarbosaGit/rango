import React, { useRef, useState } from 'react';
import { supabase } from '../services/client';

export interface MediaUploaderProps {
  bucket: 'establishments' | 'banners' | 'categories' | 'ads';
  label: string;
  value: string;
  onChange: (publicUrl: string) => void;
}

async function compressToWebp(file: File, maxWidth = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.82),
  );
  if (!blob) throw new Error('Falha ao comprimir imagem para WebP.');
  return blob;
}

export const MediaUploader: React.FC<MediaUploaderProps> = ({
  bucket,
  label,
  value,
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const processFile = async (file: File) => {
    setErrorMsg('');
    setUploading(true);
    try {
      const webpBlob = await compressToWebp(file);
      const filePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
      const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, webpBlob, { contentType: 'image/webp', upsert: false });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
      if (data?.publicUrl) onChange(data.publicUrl);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#57534E' }}>{label}</span>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) processFile(file);
        }}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? '#FF5A1F' : '#E7D7CB'}`,
          background: dragging ? '#FFF0E8' : '#FFFBF7',
          borderRadius: 14,
          padding: 12,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
          }}
        />
        {value ? (
          <img
            src={value}
            alt="Preview"
            style={{ width: 54, height: 54, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
          />
        ) : (
          <span style={{ fontSize: '1.5rem' }}>🖼️</span>
        )}
        <div style={{ fontSize: '0.78rem', color: '#57534E' }}>
          <strong>{uploading ? 'Comprimindo WebP e enviando...' : 'Arraste ou clique para enviar imagem'}</strong>
          <div>Converte automaticamente para WebP (máx 1200px) no bucket <code>{bucket}</code></div>
        </div>
      </div>

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ou cole a URL da imagem (https://...)"
        style={{ minHeight: 38, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA', fontSize: '0.8rem' }}
      />
      {errorMsg ? <span style={{ fontSize: '0.74rem', color: '#E11D48', fontWeight: 700 }}>{errorMsg}</span> : null}
    </div>
  );
};

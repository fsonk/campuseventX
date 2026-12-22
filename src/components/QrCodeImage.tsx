import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeImageProps {
  value: string;
  size?: number;
  alt: string;
  className?: string;
  onDataUrl?: (url: string) => void;
}

export default function QrCodeImage({
  value,
  size = 180,
  alt,
  className = '',
  onDataUrl,
}: QrCodeImageProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#0f294a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!active) return;
        setDataUrl(url);
        onDataUrl?.(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [value, size, onDataUrl]);

  if (!dataUrl) {
    return (
      <div
        className={`bg-canvas border border-line flex items-center justify-center text-xs text-ink-subtle ${className}`}
        style={{ width: size, height: size }}
      >
        Generating QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      className={`block bg-white ${className}`}
    />
  );
}

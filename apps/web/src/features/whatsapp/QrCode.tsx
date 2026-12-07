import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** Renders a WhatsApp linking QR string as a scannable image (dark modules on white for any theme). */
export function QrCode({ value, size = 240 }: { value: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(value, { width: size * 2, margin: 2, errorCorrectionLevel: 'L', color: { dark: '#10231F', light: '#FFFFFF' } })
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
    };
  }, [value, size]);
  if (!src) return <div className="animate-pulse rounded-md bg-subtle" style={{ width: size, height: size }} aria-hidden />;
  return <img src={src} width={size} height={size} alt="QR code to link WhatsApp" className="rounded-md" />;
}

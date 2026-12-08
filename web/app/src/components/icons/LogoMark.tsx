import markSvg from '@/assets/logo-mark.svg?raw';

const markup = markSvg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"');

/** PulseWave's geometric soundwave emblem, recoloured via currentColor. */
export function LogoMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{ display: 'inline-flex', width: size, height: (size * 28) / 36 }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

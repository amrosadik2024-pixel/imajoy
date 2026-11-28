interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span
      dir="ltr"
      className={`inline-flex items-baseline font-display font-extrabold tracking-tight whitespace-nowrap ${className}`}
    >
      <span className="text-emerald-600">IM</span>
      <span className="text-pink-500">A</span>
      <span className="text-sky-500">JO</span>
      <span className="text-pink-500">Y</span>
    </span>
  );
}

import { ImageOff } from "lucide-react";
import Image from "next/image";

type Props = { src: string | null; alt: string; sizes: string; priority?: boolean; className?: string };

/**
 * A catalogue image from `/api/images/*`, filling its (relative, sized) parent. These are served
 * with immutable caching by the API, so they skip the Next optimizer (plan update on #4).
 */
export function ProductImage({ src, alt, sizes, priority = false, className = "" }: Props) {
  if (!src) {
    return (
      <div role="img" aria-label={alt} className="flex h-full w-full items-center justify-center bg-gray-100 text-muted">
        <ImageOff aria-hidden="true" size={32} />
      </div>
    );
  }
  return <Image src={src} alt={alt} fill unoptimized sizes={sizes} priority={priority} className={`object-contain ${className}`} />;
}

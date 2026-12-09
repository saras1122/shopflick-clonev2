import Image, { type StaticImageData } from "next/image";
import { Reveal } from "./Reveal";

type Promo = { title: string; text: readonly string[]; imageAlt: string; heading?: boolean };

/** v1's two "DINOS" promo blocks (F3-AC10), image and text side by side, text from content/marketing.ts. */
export function PromoBlock({ promo, image, reverse = false }: { promo: Promo; image: StaticImageData; reverse?: boolean }) {
  return (
    <Reveal className="mx-auto max-w-7xl px-3 py-6 md:px-6">
      <div className={`flex flex-col items-center gap-6 md:flex-row ${reverse ? "md:flex-row-reverse" : ""}`}>
        <div className="relative w-full md:flex-[2]">
          <Image src={image} alt={promo.imageAlt} sizes="(min-width: 768px) 66vw, 100vw" className="h-auto w-full object-cover" />
          <p aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-display text-5xl font-bold text-white drop-shadow">
            {promo.title}
          </p>
        </div>
        <div className="p-6 text-center md:flex-1">
          {promo.heading && <h2 className="mb-4 font-display text-3xl font-semibold">{promo.title}</h2>}
          <p>
            {promo.text[0]}
            <br />
            {promo.text[1]}
          </p>
        </div>
      </div>
    </Reveal>
  );
}

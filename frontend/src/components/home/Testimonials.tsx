import Image from "next/image";
import background from "@/assets/home/customers-background.jpg";
import people from "@/assets/home/customers.png";
import { testimonials } from "@/content/marketing";
import { Reveal } from "./Reveal";

/** "Happy Customers" (F3-AC10), v1's copy from content/marketing.ts (Q8). */
export function Testimonials() {
  return (
    <section aria-labelledby="happy-customers" className="relative mt-8 overflow-hidden">
      <Image src={background} alt="" fill sizes="100vw" className="object-cover" />
      <div className="relative bg-black/60 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:px-6">
          <Reveal>
            <Image src={people} alt="Happy ShopFlick customers" sizes="(min-width: 768px) 40vw, 90vw" className="mx-auto h-auto w-full max-w-md" />
          </Reveal>
          <Reveal className="space-y-4">
            <h2 id="happy-customers" className="font-display text-3xl font-bold md:text-4xl">
              {testimonials.heading}
            </h2>
            <p className="font-semibold">{testimonials.lead}</p>
            {testimonials.paragraphs.map((text, index) => (
              // Static copy that never reorders, so the position is a stable key; texts may share an opening.
              <p key={index}>{text}</p>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

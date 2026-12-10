/**
 * v1's booking-page heading (#39): 2.5 rem serif in slate-teal, written "Order INFO", "CONTACT INFO".
 * The capitals are CSS, so the heading, and the region it names, keep a plain accessible name.
 */
export function BookingHeading({ id, lead, tail, allCaps = false }: { id: string; lead: string; tail: string; allCaps?: boolean }) {
  return (
    <h2 id={id} className={`mb-4 font-v1 text-[2.5rem] leading-tight text-heading ${allCaps ? "uppercase" : ""}`}>
      {lead} <span className="uppercase">{tail}</span>
    </h2>
  );
}

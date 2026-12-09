import type { StoreContactDto } from "@/lib/types";

/** Contact info (F5-AC3), from the server's configuration. */
export function StoreContact({ contact }: { contact: StoreContactDto }) {
  return (
    <section aria-labelledby="contact-info" className="rounded-[var(--radius-card)] bg-header p-4 text-white">
      <h2 id="contact-info" className="mb-3 font-display text-xl font-bold">
        Contact info
      </h2>
      <h3 className="text-sm font-semibold uppercase tracking-wider text-brand">Address</h3>
      <address className="mb-3 not-italic">
        {contact.address.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
        <a href={`mailto:${contact.email}`} className="text-white underline">
          {contact.email}
        </a>
      </address>
      <h3 className="text-sm font-semibold uppercase tracking-wider text-brand">Phone</h3>
      <ul>
        {contact.phones.map((phone) => (
          <li key={phone}>
            <a href={`tel:${phone.replace(/\s+/g, "")}`} className="text-white underline">
              {phone}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

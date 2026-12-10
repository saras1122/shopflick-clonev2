import type { StoreContactDto } from "@/lib/types";
import { BookingHeading } from "./BookingHeading";

/** Contact info (F5-AC3), from the server's configuration. */
export function StoreContact({ contact }: { contact: StoreContactDto }) {
  return (
    // v1's plain contact text with teal sub-headings (#39); teal-700 because v1's #1cbbb4 fails contrast.
    <section aria-labelledby="contact-info">
      <BookingHeading id="contact-info" lead="Contact" tail="info" allCaps />
      <h3 className="pb-2.5 pt-4 text-lg font-bold uppercase leading-tight text-teal-700">Address</h3>
      <address className="mb-2.5 not-italic">
        {contact.address.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
        <a href={`mailto:${contact.email}`} className="text-ink hover:text-teal-700">
          {contact.email}
        </a>
      </address>
      <h3 className="pb-2.5 pt-4 text-lg font-bold uppercase leading-tight text-teal-700">Phone</h3>
      <ul>
        {contact.phones.map((phone) => (
          <li key={phone}>
            <a href={`tel:${phone.replace(/\s+/g, "")}`} className="text-ink hover:text-teal-700">
              {phone}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

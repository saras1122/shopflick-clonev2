import { Headphones } from "lucide-react";
import type { StoreContactDto } from "@/lib/types";
import { BOOKING_CARD, BookingHeading } from "./BookingHeading";

/** Contact info (F5-AC3), from the server's configuration: a small "need help" card (#39). */
export function StoreContact({ contact }: { contact: StoreContactDto }) {
  return (
    <section aria-labelledby="contact-info" className={BOOKING_CARD}>
      <BookingHeading id="contact-info" icon={Headphones}>
        Contact info
      </BookingHeading>
      <p className="-mt-3 mb-4 text-sm text-slate-600">Questions about your order? Reach the store.</p>
      <div className="grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-teal-700">Address</h3>
          <address className="not-italic text-ink">
            {contact.address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
            <a href={`mailto:${contact.email}`} className="text-ink hover:text-teal-700">
              {contact.email}
            </a>
          </address>
        </div>
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-teal-700">Phone</h3>
          <ul className="text-ink">
            {contact.phones.map((phone) => (
              <li key={phone}>
                <a href={`tel:${phone.replace(/\s+/g, "")}`} className="hover:text-teal-700">
                  {phone}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

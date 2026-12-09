# ShopFlick v2: Open Questions and Decisions Needing Approval

The source code could not settle these questions, or they change how v2 behaves compared with v1. Each one has a **default**: the plan and the docs assume it until you answer. Each says which phase it **blocks**, meaning the latest point an answer is needed before building that part.

**All 17 defaults were accepted by the owner on 2026-12-09 when approving the plan.** To change one later, comment on issue #1 (or on the phase issue it blocks) with, for example, "Q1: default" or "Q5: label it 'Handling fee'". The answer is then recorded in the **Decision** column, and any ADR or PRD text is updated in the same PR.

## Summary

| # | Question | Default | Blocks | Decision |
|---|---|---|---|---|
| Q1 | Checkout: all-or-nothing, or order what is in stock (v1)? | All-or-nothing | Phase 5 | Default accepted (2026-12-09) |
| Q2 | Order status per order or per line? Which transitions? Can shoppers cancel? | Per order; forward-only; shopper cancels while Pending | Phase 5 | Default accepted (2026-12-09) |
| Q3 | Real email, or logged "email"? | Logged (`LoggingMailGateway`) | Phase 5, 8 | Default accepted (2026-12-09) |
| Q4 | Password policy | 8–72 characters, no other rules | Phase 2 | Default accepted (2026-12-09) |
| Q5 | The flat ₹100 "Tax": keep, and what label? | Keep ₹100, label "Tax", configurable | Phase 5 | Default accepted (2026-12-09) |
| Q6 | Product images: local storage or Cloudinary? | Local storage on a Docker volume | Phase 6 | Default accepted (2026-12-09) |
| Q7 | Seed a demo catalogue from v1's bundled product images? | Yes, a curated subset, `dev` only | Phase 3 | Default accepted (2026-12-09) |
| Q8 | Marketing copy: promo blocks ("DINOS"), lorem-ipsum testimonials, fake contact address | Keep v1 copy as-is | Phase 3, 5 | Default accepted (2026-12-09) |
| Q9 | Brand font "Hansen" (never loaded in v1) | Josefin Sans for everything | Phase 3 | Default accepted (2026-12-09) |
| Q10 | Static 4.5-star rating | Drop | Phase 3 | Default accepted (2026-12-09) |
| Q11 | "Free delivery / 15 days return" text on product page | Keep as static text | Phase 3 | Default accepted (2026-12-09) |
| Q12 | Product delete (not in v1) | Archive/unarchive, no hard delete | Phase 6 | Default accepted (2026-12-09) |
| Q13 | Migrate v1 production data from MongoDB? | No (fresh start) | Phase 9 | Default accepted (2026-12-09) |
| Q14 | GitHub repository visibility | Public (same as `ShopFlick` and `shopflick-v2`) | — (already applied) | Default accepted (2026-12-09) |
| Q15 | H2 for production use? | Yes for this project (single instance). SQL kept portable for PostgreSQL | Phase 1 | Default accepted (2026-12-09) |
| Q16 | Where does v2 run? | Docker Compose on one host. No cloud deployment in scope | Phase 9 | Default accepted (2026-12-09) |
| Q17 | Does anything other than the v1 frontend call the v1 API? | No. v2 does not keep v1 endpoint paths | Phase 1 | Default accepted (2026-12-09) |

---

## Details

### Q1. Checkout when some lines are short of stock

- **v1:** the browser checks each line in turn, orders those with stock, skips the rest, and shows "Some products could not be ordered" ([SYSTEM_DESIGN §6.4](existing-system/SYSTEM_DESIGN.md#64-checkout-flow)). Because the first successful line wiped every cart, the skipped lines are also lost.
- **Options:** (a) **all-or-nothing**: nothing is ordered, and the shopper sees which lines are short and fixes the cart; (b) partial: order the lines in stock and leave the others in the cart.
- **Default (a).** One order for one checkout is easier to understand, cancel and report on. With (b), one click can produce an order the shopper did not expect.
- **Affects:** F5-AC5, P-72, [ADR-0006](adr/0006-transactional-checkout.md).

### Q2. Order status model, transitions and cancellation

- **v1:** every cart line is a separate order record with its own status. The admin can set any status in any direction. There is no cancel, although a `/history/cancelled` route exists.
- **Default:** status belongs to the **order**, because one checkout is one shipment. The admin moves it forward only (steps may be skipped), and can cancel from PENDING or SHIPPED. The shopper can cancel while PENDING. Cancelling restores stock.
- **Alternative:** keep status per line (closer to v1, more complex screens, and partial shipments become possible).
- **Affects:** F6-AC6, F9-AC5/6, P-86, P-94, [ADR-0004](adr/0004-orders-with-price-snapshot.md).

### Q3. Email

- **v1:** order email code is commented out, and the "forgot password" page is empty.
- **Default:** no real email (Principles 1.4). A `MailGateway` interface with a `LoggingMailGateway` that writes the message to the `MAIL` log. In Docker, `docker compose logs backend | grep MAIL` shows the reset link. Real SMTP would be a later adapter behind the same interface.
- **Affects:** F5-AC13, F11, Principles 3.6.

### Q4. Password policy

- **v1:** none.
- **Default:** 8–72 characters. 72 is BCrypt's limit; longer passwords are rejected with a clear message instead of being silently truncated. No composition rules (NIST SP 800-63B advises against them).
- **Also accepted:** sign-up must say "email already registered", so the email enumeration fixed on login (P-20) is still possible through sign-up. The default accepts this.

### Q5. The flat ₹100 "Tax"

- **v1:** `OrderPage.js` adds a constant 100 labelled "Tax" to every order.
- **Default:** keep it as a flat fee from configuration (`SHOPFLICK_ORDER_FLAT_FEE=100`), labelled "Tax", stored on each order. Set it to 0 to remove it.
- **Question:** should the label become something more accurate, such as "Handling fee"? A flat amount is not a real tax.

### Q6. Image storage

- **v1:** the browser uploads straight to Cloudinary with an unsigned preset (`mern_product`), so anyone with the preset name can upload to that account.
- **Default:** the backend receives the upload, checks it, and stores it on the `shopflick-data` volume behind an `ImageStorage` interface. No external account is needed, and it works offline and in CI.
- **Alternative:** a Cloudinary adapter behind the same interface (signed uploads from the server). Needs an account and secrets.
- **Affects:** F8-AC4/5, [ADR-0005](adr/0005-local-image-storage.md).

### Q7. Demo catalogue seed

- **Facts:** v1 bundles 655 product photos (28 MB) in 13 folders that it never uses ([existing-system README](existing-system/README.md#additions-found-during-the-review)). Without products the shop is empty.
- **Default:** copy a curated subset (about 5 products per category, at most 4 images each, roughly 8 MB) into `backend/src/main/resources/seed/`. Load it in `dev` and when `SHOPFLICK_SEED_DEMO=true`. Prices and stock are made up and marked as demo data.
- **Question:** are you comfortable committing these branded product photos (boAt, Canon, realme and others) to the new public repository, as v1 already did? If not, the seed uses generated placeholder images.

### Q8. Placeholder marketing copy

- **v1:** the promo blocks (`HomePage1/2`) use "DINOS" copy, "Happy Customers" is lorem ipsum, and the checkout "Contact info" shows a fake address.
- **Default:** carry the v1 text over unchanged, so behaviour stays the same. The text lives in one content file (`frontend/src/content/marketing.ts`), so replacing it later touches only that file.
- **Question:** do you want to supply real copy instead?

### Q9. Fonts

- **v1:** references "Hansen" (headings) and "Josefin Sans" but loads neither, so browsers fall back to defaults.
- **Default:** Josefin Sans for headings and the wordmark through `next/font/google`, and the system UI font stack for body text. "Hansen" is a commercial font with no licence in the repo.

### Q10. Star rating

- **v1:** every product shows the same static 4.5 stars.
- **Default:** drop it. It is fake data (Principles 1.4), and reviews are a non-goal.

### Q11. Delivery options text

- **v1:** the product page states free delivery and a 15-day free return, with no behaviour behind either.
- **Default:** keep the text as static information. These are store policies, not features. Remove it if the policies are not real.

### Q12. Product delete

- **v1:** cannot delete a product.
- **Default:** add archive/unarchive. Past orders keep pointing at the product, so a hard delete would break order history.

### Q13. Migrating v1 data

- **Unknown:** what the production MongoDB holds, and whether it is still in use ([TECHNICAL_DETAILS §9](existing-system/TECHNICAL_DETAILS.md#9-areas-needing-further-investigation) items 1–3). Its credentials are in the public v1 repo and should be considered compromised.
- **Default:** no migration. v2 starts with an empty database, plus the demo seed in dev. F12 describes an importer if you want one (about 3 days of work in Phase 9).

### Q14. Repository visibility

- `shopflick-clonev2` was created **public**, matching `ShopFlick` and `shopflick-v2`. It contains no secrets. Say if it should be private.

### Q15. H2 in production

- H2 in file mode is fine for one instance with modest traffic, which is what this project runs. It is not a good fit for several instances or heavy concurrent writes.
- **Default:** H2 everywhere. Migrations use portable SQL, and an `it-postgres` Maven profile is not planned unless you ask for PostgreSQL.

### Q16. Hosting

- **v1:** backend on Vercel; the frontend probably on Netlify (unverified).
- **Default:** v2 ships Docker images and a Compose file. Choosing and configuring a host is out of scope until you name one.

### Q17. Other consumers of the v1 API

- **Default:** none. The v1 API was used only by the v1 frontend, so v2 uses clean REST paths ([API_SPEC.md §9](API_SPEC.md#9-v1--v2-endpoint-map) maps every old endpoint). If something else calls the v1 API, a compatibility layer would be needed.

---

## Uncertainties that no longer matter for v2

These were open in [TECHNICAL_DETAILS §9](existing-system/TECHNICAL_DETAILS.md#9-areas-needing-further-investigation). The rebuild does not depend on them:

| v1 uncertainty | Why v2 does not need it |
|---|---|
| Vercel serving `app.listen` without an export | v2 ships its own Docker images |
| `/history` descendant routes; relative product links | v2 defines its own routes ([UI_DESIGN.md §2](UI_DESIGN.md#2-route-map)) and tests them |
| `find({userId: undefined})` behaviour | v2 never runs a query without an authenticated user |
| `Secure` cookie on `http://localhost` | v2 sets `Secure` from configuration (off in `dev`) |
| Node.js version used by v1 | Not reused. The v2 frontend pins Node 26 LTS, the version on the development machine |

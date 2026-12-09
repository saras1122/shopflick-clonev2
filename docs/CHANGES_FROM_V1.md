# What changed from ShopFlick v1

A summary for shoppers and shop owners. The full row-by-row list, with the test that proves each one, is the [parity matrix](FEATURE_PARITY_MATRIX.md).

## The same as before

- The black header with the orange ShopFlick logo, and the HOME, ORDERS and CART links.
- The home page sections, the rotating banner and the category tiles.
- The shop page with category filters and price sorting, search, and product pages with a gallery and zoom.
- Cart, checkout with a flat fee, order history (On Shipping, Delivered, Cancelled) and cancelling an order.
- The admin panel: users, products, order status and the four analytics pages.
- Every v1 address still opens the same page.

## Fixed

- The SHOES link opens the shoes category instead of the admin panel.
- Add to Cart on category and search pages no longer crashes.
- Prices, totals and stock are worked out by the server, so the price you see is the price you pay, and two people can't buy the last item.
- Order history shows each order once, with its real status and the prices you paid.
- Admins can open any admin page directly; v1 always sent them back to the first page.
- The order status list refreshes after a change, and an order can only move forward (or be cancelled while it has not shipped).

## Now working

- **Forgot password:** v1's link opened an empty page. You now get a reset link (written to the server log; v2 sends no real email).
- **Order confirmation:** sent through the same log instead of the commented-out mail code.
- **Revenue Analysis:** the old "Profit" page now shows real revenue per period.

## New

- Signing in keeps you signed in safely (HttpOnly cookie) and signs you out everywhere after a password change.
- Too many wrong passwords pause sign-in for a while.
- Works on phones from 360 px wide, by keyboard, and with screen readers.
- Admins can archive products instead of deleting them, upload up to 8 images per product, and search users and orders.

## Behind the scenes

- Java 21 and Spring Boot replace Node and Express; Next.js 16 replaces Create React App; an H2 database with versioned migrations replaces MongoDB.
- No secrets in the repository; configuration comes from environment variables.
- One `docker compose up` starts the whole shop. Tagged releases publish Docker images.
- Automated tests at every level, with coverage gates and security scanning on every change.

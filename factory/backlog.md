# Factory backlog

`/factory next` runs the first unchecked item and ticks it with its job id. Add one line per feature: the title, a colon, and the user-facing outcome. The spec-writer turns it into a spec.

- [x] (059-wishlist) Wishlist: a signed-in shopper saves products with a heart on product cards and the product page, sees them at `/wishlist` (paginated), removes them, and moves one to the cart.
- [x] (063-price-stock-filters) Price and stock filters: on `/product-category` and `/search`, filter by a min/max price range and "In stock only", applied on the server and kept in the URL with the existing category and sort filters.
- [x] (066-buy-again) Buy again: on an order in order history (`/history/orders/<id>` and the order card), "Buy again" adds every still-available item of that order to the cart and reports what could not be added.
- [ ] Recently viewed: the product page and home page show the last 10 products the visitor viewed (stored in the browser, active products only, current product excluded).

VERDICT: PASS

Reviewed the spec, the frontend diff (BuyAgainButton, OrderCard, OrderDetailView, queries, labels, types) and the global focus styles. I did not run the app.

1. [advisory] `frontend/src/components/order/BuyAgainButton.tsx:81` The button is `disabled` while the request runs, so a keyboard user loses focus on it, and focus can drop to `body`. Prefer `aria-disabled` plus ignoring clicks while pending, so focus stays on the button. The spec asks for "disabled (aria-busy)", so this is not blocking.
2. [advisory] `frontend/src/components/order/BuyAgainButton.tsx:44` The success toast carries the **View cart** link, but sonner's default duration (about 4 s) is short for a keyboard user who has to reach the link. Consider a longer `duration` (for example 8000) when the toast has the link or a problem list.
3. [advisory] `frontend/src/components/order/BuyAgainButton.tsx:41` When every line is `ALREADY_IN_CART`, the error toast "None of these items could be added" has no View cart link. A link in that case would help, since the items are in the cart. This matches AC8 as written.
4. [advisory] `frontend/src/components/order/BuyAgainButton.tsx:46` `Added N items` counts total quantity, not lines. That is consistent with the cart badge, but it can read oddly for "3 lines, 6 items". Make sure the wording matches what the tests assert.
5. [advisory] `frontend/src/components/order/BuyAgainButton.tsx:19` Reduced-quantity lines read "Only 2 added" without saying how many were ordered. "Only 2 of 5 added" would be clearer, but AC8 gives the shorter wording, so this is optional.

Checked and fine:
- Every OrderCard and the detail page show the button, and the sr-only order number gives each button a distinct name.
- The button is a real `<button>`. It is at least 44 px tall (`min-h-11`), and a global `:focus-visible` ring exists.
- At 360 px the button goes full width (`w-full sm:w-auto`) in a wrapping footer, and the detail action row wraps.
- The pending label is "Adding…".
- A 401 shows the "Please log in" toast with a `?next=` link, reusing `toastPleaseLogIn`. Other errors show the server's `detail`, with a fallback message.
- The cart cache is replaced from the response, so the header badge updates.
- No new routes were added, so v1 URLs are untouched.
- The UI sends no price, quantity or stock.

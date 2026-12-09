/**
 * Static marketing copy (UI_DESIGN §8). OPEN_QUESTIONS Q8 and Q11 chose v1's text, carried over
 * unchanged, so replacing it later touches only this file.
 */
export const brand = {
  name: "ShopFlick",
  tagline: "Choose your favourite Item",
};

export const promos = [
  {
    id: "dinos-denim",
    title: "DINOS",
    heading: true,
    text: ["Experience the perfect blend of denim style", "and chino comfort"],
    imageAlt: "Dinos denim collection",
  },
  {
    id: "dinos-offer",
    title: "DINOS",
    heading: false,
    text: ["Buy 1, Get 1 Free! The best value offers of", "this season!"],
    imageAlt: "Dinos seasonal offer",
  },
] as const;

export const testimonials = {
  heading: "HAPPY CUSTOMERS",
  lead: "Lorem ipsum dolor sit amet, consectetuer adipiscing elit, set amet.",
  paragraphs: [
    "Lorem ipsum dolor sit amet, consectetuer adipiscing elit, sed diam nonummy nibh oui- sod tincidunt ut laoreet dolore magna aliquam erat volutpat. Ut wisi enim ad minim veniam, quis nostrud exerci tation ullamcorper suscipit dolore magna aliquam erat voutpat. Ut wisi enim ad minim veniam, quis nostrud exerci tation ullamcorper suscipit..",
    "Lorem ipsum dolor sit amet, consectetuer adipiscing elit, sed diam nonummy nibh euisod tincidunt ut laoreet dolore magna aliquam erat volutpat. Ut wisi enim ad minim veniam, quis nostrud exerci tation ullamcorper suscipit.",
  ],
};

export const headings = {
  categories: "SHOP BY CATEGORY",
  topShoes: "Top Shoes",
  trending: "What's Trending",
  recommended: "Recommended Products",
};

/** Product page "Delivery options" (Q11: static store policy text, as in v1). */
export const delivery = {
  heading: "Delivery options",
  express: "Express Delivery available",
  perks: ["FREE DELIVERY", "15 DAYS FREE RETURN & EXCHANGE*"],
};

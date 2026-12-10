import { BannerCarousel } from "@/components/home/BannerCarousel";
import { CategoryStrip } from "@/components/home/CategoryStrip";
import { PromoBlock } from "@/components/home/PromoBlock";
import { TopShoes, TrendingShoes } from "@/components/home/ShoeSections";
import { Testimonials } from "@/components/home/Testimonials";
import promo1 from "@/assets/home/promo-1.jpg";
import promo2 from "@/assets/home/promo-2.jpg";
import { promos } from "@/content/marketing";

/** Home (F3-AC8…13), sections in v1's order. */
export default function HomePage() {
  return (
    <div className="bg-page-home">
      <h1 className="sr-only">ShopFlick: shop electronics, shoes and more</h1>
      <BannerCarousel />
      <CategoryStrip />
      <PromoBlock promo={promos[0]} image={promo1} />
      <PromoBlock promo={promos[1]} image={promo2} reverse />
      <TopShoes />
      <TrendingShoes />
      <Testimonials />
    </div>
  );
}

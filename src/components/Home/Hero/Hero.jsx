import MainSlider from "../MainSlider/MainSlider";

// Top of the home page: the featured-books carousel. The category sidebar
// that used to sit beside it is now the "Shop by category" section further
// down, and the promo banners are slides in the carousel.
const Hero = () => (
    <section className="pt-header pb-5 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 2xl:px-0">
            <MainSlider />
        </div>
    </section>
);

export default Hero;

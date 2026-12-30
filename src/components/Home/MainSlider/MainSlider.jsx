import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { Autoplay } from 'swiper/modules';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiPause, FiPlay } from 'react-icons/fi';
import { useReducedMotion } from 'framer-motion';
import { useRef, useState } from 'react';

import useBanner from '../../../hooks/useBanner';
import { categoryPath } from '../../../utils/category';
import { optimizedImage } from '../../../utils/imageUrl';
import { formatTaka } from '../../../utils/price';
import { cleanField } from '../../../utils/bookFields';

// Home page hero. Hero banners first, then the promo banners (they used to
// sit in a side column) - all managed from Dashboard > Banners.
// - Fixed height at every width, so changing slides never moves the page.
// - Pause button, dots and previous/next; pausing on hover / keyboard focus;
//   no auto-advance or slide animation when the device asks for reduced
//   motion (WCAG 2.2.2).
// - Banners have no price today. If one ever has `price`, the sale price
//   (after its discount) and the old price are shown; otherwise neither is.
const ctrlBtn = 'w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

const MainSlider = () => {
    const [bannerData] = useBanner();
    const slides = [
        ...bannerData.filter((item) => item.promo === 'hero'),
        ...bannerData.filter((item) => item.promo === 'promo'),
    ];
    const reduceMotion = useReducedMotion();
    const swiperRef = useRef(null);
    const [paused, setPaused] = useState(false);
    const [active, setActive] = useState(0);
    const canAutoplay = !reduceMotion && slides.length > 1;

    const togglePause = () => {
        const autoplay = swiperRef.current?.autoplay;
        if (!autoplay) return;
        if (paused) autoplay.start(); else autoplay.stop();
        setPaused(!paused);
    };

    if (!slides.length) {
        // same fixed height while banners load, so nothing jumps
        return <div className="h-[440px] md:h-[380px] lg:h-[420px] rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 animate-pulse" aria-hidden="true" />;
    }

    return (
        <div
            className="relative h-[440px] md:h-[380px] lg:h-[420px] rounded-xl overflow-hidden [contain:paint] border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-blue-50 via-white to-white dark:from-gray-800 dark:via-gray-800 dark:to-gray-800"
            role="region"
            aria-roledescription="carousel"
            aria-label="Featured books"
        >
            <Swiper
                onSwiper={(swiper) => { swiperRef.current = swiper; }}
                onSlideChange={(swiper) => setActive(swiper.activeIndex)}
                modules={[Autoplay]}
                rewind
                speed={reduceMotion ? 0 : 500}
                autoplay={canAutoplay ? { delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
                onFocus={() => !paused && swiperRef.current?.autoplay?.pause?.()}
                onBlur={() => !paused && swiperRef.current?.autoplay?.resume?.()}
                className="h-full"
            >
                {slides.map((slide, i) => {
                    const isActive = i === active;
                    const author = cleanField(slide.author);
                    const discount = Number(slide.discount) || 0;
                    const price = Number(slide.price) || 0;
                    const salePrice = price ? parseInt(price - (price * discount) / 100) : 0;
                    return (
                        <SwiperSlide
                            key={slide._id || i}
                            aria-roledescription="slide"
                            aria-label={`${i + 1} of ${slides.length}`}
                            aria-hidden={!isActive}
                        >
                            <div className="h-full grid grid-rows-[auto_1fr] md:grid-rows-1 md:grid-cols-2 items-center gap-3 md:gap-8 px-5 pt-5 pb-[4.5rem] md:px-10 md:pt-8 lg:px-14">
                                {/* cover: on top on phones, right column from 768px */}
                                <div className="md:order-2 h-36 md:h-full md:max-h-[300px] lg:max-h-[330px] flex items-center justify-center">
                                    <img
                                        className="max-h-full max-w-full object-contain drop-shadow-xl"
                                        src={optimizedImage(slide.image, 900)}
                                        alt=""
                                        width="400"
                                        height="400"
                                        loading={i === 0 ? 'eager' : 'lazy'}
                                        // React 18 doesn't know fetchPriority yet - pass the plain HTML attribute
                                        {...(i === 0 ? { fetchpriority: 'high' } : {})}
                                        decoding={i === 0 ? 'sync' : 'async'}
                                    />
                                </div>

                                <div className="md:order-1 text-center md:text-left self-start md:self-center min-w-0">
                                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                                        <span className="inline-block text-xs font-bold tracking-wide text-blue-800 dark:text-blue-200 bg-blue-100 dark:bg-blue-900/50 px-2.5 py-1 rounded-full">
                                            Pre-order from Amazon
                                        </span>
                                        {discount > 0 && (
                                            <span className="inline-block text-xs font-bold text-white bg-red-700 px-2.5 py-1 rounded-full">
                                                {discount}% off
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-2 md:mt-3 text-lg md:text-2xl lg:text-4xl font-bold leading-tight capitalize text-gray-900 dark:text-white line-clamp-2 md:line-clamp-3">
                                        {slide.name}
                                    </p>
                                    {author && (
                                        <p className="mt-1 md:mt-2 text-sm md:text-base text-gray-700 dark:text-gray-300 truncate">
                                            by <span className="font-medium">{author}</span>
                                        </p>
                                    )}
                                    {salePrice > 0 && (
                                        <p className="mt-2 flex items-baseline justify-center md:justify-start gap-2">
                                            <span className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{formatTaka(salePrice)}</span>
                                            {discount > 0 && <span className="text-sm line-through text-gray-600 dark:text-gray-400 tabular-nums"><span className="sr-only">Regular price </span>{formatTaka(price)}</span>}
                                        </p>
                                    )}
                                    <Link
                                        to={categoryPath(slide.category)}
                                        tabIndex={isActive ? 0 : -1}
                                        className="mt-3 md:mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                    >
                                        Shop now<span className="sr-only">: {slide.name}</span> <FiArrowRight size={16} aria-hidden="true" />
                                    </Link>
                                </div>
                            </div>
                        </SwiperSlide>
                    );
                })}
            </Swiper>

            {/* controls: pause | dots | previous/next */}
            {slides.length > 1 && (
                <div className="absolute bottom-3 inset-x-3 md:inset-x-5 z-10 flex items-center justify-between gap-2">
                    <div className="w-11">
                        {canAutoplay && (
                            <button type="button" onClick={togglePause} className={ctrlBtn} aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}>
                                {paused ? <FiPlay size={16} aria-hidden="true" /> : <FiPause size={16} aria-hidden="true" />}
                            </button>
                        )}
                    </div>
                    <div className="flex items-center">
                        {slides.map((slide, i) => (
                            <button
                                key={slide._id || i}
                                type="button"
                                onClick={() => swiperRef.current?.slideTo(i)}
                                aria-label={`Show slide ${i + 1} of ${slides.length}`}
                                aria-current={i === active ? 'true' : undefined}
                                className="group w-6 md:w-7 h-11 inline-flex items-center justify-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                            >
                                <span className={`block rounded-full transition-all ${i === active ? 'w-4 h-2 bg-brand dark:bg-blue-400' : 'w-2 h-2 bg-gray-400 dark:bg-gray-500 group-hover:bg-gray-600'}`} />
                            </button>
                        ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => swiperRef.current?.slidePrev()} className={ctrlBtn} aria-label="Previous slide">
                            <FiChevronLeft size={20} aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => swiperRef.current?.slideNext()} className={ctrlBtn} aria-label="Next slide">
                            <FiChevronRight size={20} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MainSlider;

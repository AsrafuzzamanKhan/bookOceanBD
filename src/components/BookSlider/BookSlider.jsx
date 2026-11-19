import { Swiper, SwiperSlide } from 'swiper/react';
// import '../../../style/slider.css'
// Import Swiper styles
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
// import required modules
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import BookCard from '../BookCard/BookCard';
import { useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
const BookSlider = ({ data }) => {
    // pause while hovered or while a book in the row has keyboard focus, and
    // never auto-advance for visitors who ask for reduced motion (WCAG 2.2.2)
    const reduceMotion = useReducedMotion();
    const swiperRef = useRef(null);
    return (
        <Swiper
            onSwiper={(swiper) => { swiperRef.current = swiper; }}
            autoplay={reduceMotion ? false : {
                delay: 6000,
                pauseOnMouseEnter: true,
            }}
            onFocus={() => swiperRef.current?.autoplay?.pause?.()}
            onBlur={() => swiperRef.current?.autoplay?.resume?.()}
            // pagination={{
            //     clickable: true,
            // }}
            modules={[Autoplay, Pagination, Navigation]}

            loop={true}
            // navigation={true}
            breakpoints={{
                320: {
                    slidesPerView: 2,
                    spaceBetween: 10
                },
                768: {
                    slidesPerView: 3,
                    spaceBetween: 30
                },
                1024: {
                    slidesPerView: 4,
                    spaceBetween: 30
                },
                1440: {
                    slidesPerView: 5,
                    spaceBetween: 30
                },

            }}
            className='w-full mx-auto '
        // className='productSlider  w-full mx-auto max-w-[360px] md:max-w-lg xl:max-w-[1410px]'
        >
            <>
                {data?.map(book => {
                    return <SwiperSlide className='mb-6' key={book._id}>
                        <BookCard book={book}></BookCard>
                    </SwiperSlide>
                })}
            </>
        </Swiper >
    );
};

export default BookSlider;
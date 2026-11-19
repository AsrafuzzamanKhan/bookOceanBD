import React from 'react'
import { Helmet } from 'react-helmet-async';
import Counter from "../../../Counter/Counter";

import Hero from "../Hero/Hero";
import LatestBook from "../LatestBook/LatestBook";
import Services from "../Services/Services";
import Trending from "../Trending/Trending";
import IslamicBooks from '../IslamicBooks/IslamicBooks';
import AboutStore from '../AboutStore/AboutStore';

const Home = () => {
    return (
        <>
            {/* SEO only - nothing visible: the home page's canonical URL and
                its single main heading for search engines/screen readers */}
            <Helmet>
                <link rel="canonical" href="https://bookoceanbd.com/" />
            </Helmet>
            <h1 className="sr-only">Online Book Shop in Bangladesh – Buy Original Books</h1>
            <React.Suspense fallback={
                <span className="loading loading-bars loading-lg"></span>
            }><Hero />
            </React.Suspense>
            <Services></Services>
            <Counter />
            <Trending></Trending>
            <IslamicBooks />
            <LatestBook></LatestBook>
            <AboutStore />
        </>
    );
};

export default Home;
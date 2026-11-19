// Page title + description for each category page (search results and
// browser tab). Any category not listed gets a generic version built from
// its name - so a new category added in the admin never ends up with the
// home page's title.
const CATEGORY_META = {
    fantasy: {
        title: 'Buy Original Fantasy Books Online in Bangladesh | Book Ocean BD',
        description: 'Shop authentic fantasy books and box sets at Book Ocean BD - Harry Potter, Tolkien, Leigh Bardugo and more. Cash on delivery anywhere in Bangladesh.',
    },
    classics: {
        title: 'Buy Classic Books – Penguin Classics & More | Book Ocean BD',
        description: 'Shop classic literature including Penguin Classics - Tolstoy, Dostoevsky, Marcus Aurelius and more. Original print editions delivered across Bangladesh.',
    },
    comics: {
        title: 'Buy Comics Online in Bangladesh | Book Ocean BD',
        description: 'Original comics and graphic novels - Batman, The Dark Knight Returns and more. Order from Book Ocean BD with cash on delivery nationwide.',
    },
    manga: {
        title: 'Buy Manga Online in Bangladesh – Naruto, Junji Ito & More | Book Ocean BD',
        description: 'Original manga volumes and box sets - Naruto, Demon Slayer, Spy x Family, Junji Ito and more. Cash on delivery anywhere in Bangladesh.',
    },
    romance: {
        title: 'Buy Romance Novels Online in Bangladesh | Book Ocean BD',
        description: 'Romance novels from Colleen Hoover, Emily Henry and more - original print editions with cash on delivery across Bangladesh.',
    },
    fiction: {
        title: 'Buy Fiction Books Online in Bangladesh | Book Ocean BD',
        description: 'Literary and contemporary fiction from Kazuo Ishiguro, Paulo Coelho, Haruki Murakami and more. Original editions, delivered nationwide.',
    },
    'non-fiction': {
        title: 'Buy Non-Fiction Books – Harari, Robert Greene & More | Book Ocean BD',
        description: 'Bestselling non-fiction like Sapiens, Ikigai and Freakonomics. Original print editions with cash on delivery across Bangladesh.',
    },
    mythology: {
        title: 'Buy Mythology Books Online in Bangladesh | Book Ocean BD',
        description: 'Greek, Norse and world mythology - including illustrated editions. Original prints with nationwide delivery from Book Ocean BD.',
    },
    islamic: {
        title: 'Buy Islamic Books Online – Quran, Hadith & More | Book Ocean BD',
        description: 'Islamic literature including the Quran, Sahih Bukhari, seerah and works by Yasmin Mogahed. Original prints with cash on delivery nationwide.',
    },
    horror: {
        title: 'Buy Horror Books Online in Bangladesh | Book Ocean BD',
        description: 'Spine-chilling horror from classics like H. P. Lovecraft to new releases. Original print editions delivered across Bangladesh.',
    },
    crime: {
        title: 'Buy Crime Books Online – Agatha Christie & More | Book Ocean BD',
        description: 'Crime fiction from Agatha Christie to modern bestsellers. Original prints with cash on delivery anywhere in Bangladesh.',
    },
    thriller: {
        title: 'Buy Thriller Books Online in Bangladesh | Book Ocean BD',
        description: 'Page-turning thrillers from bestselling authors. Original print editions, pre-orders available, cash on delivery nationwide.',
    },
    'science fiction': {
        title: 'Buy Science Fiction Books Online in Bangladesh | Book Ocean BD',
        description: 'Science fiction classics and new releases - Dune, Asimov and more. Original print editions with nationwide cash on delivery.',
    },
    biography: {
        title: 'Buy Biographies & Memoirs Online | Book Ocean BD',
        description: 'Biographies and memoirs from Walter Isaacson to Sachin Tendulkar. Original prints delivered across Bangladesh.',
    },
    'barnes & noble': {
        title: 'Barnes & Noble Collectible Editions | Book Ocean BD',
        description: 'Collectible Barnes & Noble leather-bound and special editions. Pre-order new releases with delivery across Bangladesh.',
    },
    'deluxe edition': {
        title: 'Deluxe & Special Edition Books | Book Ocean BD',
        description: 'Deluxe, hardcover and special editions of timeless books - original prints, perfect for collectors and gifts.',
    },
    "children's": {
        title: "Buy Children's Books Online in Bangladesh | Book Ocean BD",
        description: "Picture books and stories for young readers. Original print children's books with cash on delivery across Bangladesh.",
    },
    history: {
        title: 'Buy History Books Online in Bangladesh | Book Ocean BD',
        description: 'History books from bestselling historians - world history, biographies of nations and untold stories. Delivered nationwide.',
    },
    poetry: {
        title: 'Buy Poetry Books – Rumi & More | Book Ocean BD',
        description: 'Poetry collections from Rumi to modern poets. Original print editions with cash on delivery anywhere in Bangladesh.',
    },
};

const titleCase = (s = '') => s.replace(/\b\w/g, (c) => c.toUpperCase());

export const getCategoryMeta = (category, count) => {
    const known = CATEGORY_META[category];
    if (known) return known;
    const label = titleCase(category);
    return {
        title: `Buy ${label} Books Online in Bangladesh | Book Ocean BD`,
        description: `Shop ${count ? `${count} ` : ''}original ${category} books at Book Ocean BD. Authentic print editions with cash on delivery anywhere in Bangladesh.`,
    };
};

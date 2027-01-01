/**
 * Holiday / Festival Login Theme Registry
 * Defines visual themes (colors, icons, wishes) that can be linked to
 * Holidays in Leaves & Permissions. Themes activate on LoginPage strictly
 * based on the holiday dates configured in Leaves & Permissions.
 */

export const FESTIVAL_THEMES = [
    {
        id: 'new-year',
        name: 'New Year',
        wish: 'Happy New Year!',
        subWish: 'Start your year with organized excellence and new heights of success.',
        colors: {
            bg: 'bg-indigo-900',
            accent: 'text-indigo-200',
            button: 'bg-indigo-600 hover:bg-indigo-700',
            glow: 'bg-indigo-400/20',
            swatch: '#312e81'
        },
        icons: ['Sparkles', 'PartyPopper']
    },
    {
        id: 'lohri',
        name: 'Lohri',
        wish: 'Happy Lohri!',
        subWish: 'May the fire of Lohri bring warmth, prosperity, and joy to your life.',
        colors: {
            bg: 'bg-orange-800',
            accent: 'text-orange-200',
            button: 'bg-orange-600 hover:bg-orange-700',
            glow: 'bg-yellow-400/20',
            swatch: '#9a3412'
        },
        icons: ['Flame', 'Sun']
    },
    {
        id: 'pongal',
        name: 'Pongal',
        wish: 'Happy Pongal!',
        subWish: 'May this harvest festival bring abundance and prosperity to your endeavors.',
        colors: {
            bg: 'bg-yellow-800',
            accent: 'text-green-200',
            button: 'bg-yellow-600 hover:bg-yellow-700',
            glow: 'bg-orange-400/20',
            swatch: '#854d0e'
        },
        icons: ['Sun', 'Wheat']
    },
    {
        id: 'republic-day',
        name: 'Republic Day',
        wish: 'Happy Republic Day!',
        subWish: 'Celebrating the spirit of India and the power of our organization.',
        colors: {
            bg: 'bg-orange-700',
            accent: 'text-green-200',
            button: 'bg-orange-500 hover:bg-orange-600',
            glow: 'bg-blue-400/20',
            swatch: '#c2410c'
        },
        icons: ['Flag', 'Shield']
    },
    {
        id: 'maha-shivaratri',
        name: 'Maha Shivaratri',
        wish: 'Happy Maha Shivaratri!',
        subWish: 'May Lord Shiva bless you with strength, wisdom, and success.',
        colors: {
            bg: 'bg-indigo-800',
            accent: 'text-blue-200',
            button: 'bg-indigo-600 hover:bg-indigo-700',
            glow: 'bg-purple-400/20',
            swatch: '#3730a3'
        },
        icons: ['Moon', 'Star']
    },
    {
        id: 'holi',
        name: 'Holi',
        wish: 'Happy Holi!',
        subWish: 'Adding vibrant colors of success and collaboration to your workflow.',
        colors: {
            bg: 'bg-purple-700',
            accent: 'text-yellow-200',
            button: 'bg-pink-500 hover:bg-pink-600',
            glow: 'bg-cyan-400/20',
            swatch: '#7e22ce'
        },
        icons: ['Palette', 'Droplets']
    },
    {
        id: 'ugadi',
        name: 'Ugadi',
        wish: 'Happy Ugadi!',
        subWish: 'Wishing you a prosperous Telugu New Year filled with new beginnings.',
        colors: {
            bg: 'bg-teal-800',
            accent: 'text-yellow-200',
            button: 'bg-teal-600 hover:bg-teal-700',
            glow: 'bg-green-400/20',
            swatch: '#115e59'
        },
        icons: ['Sunrise', 'Leaf']
    },
    {
        id: 'ram-navami',
        name: 'Ram Navami',
        wish: 'Happy Ram Navami!',
        subWish: 'May Lord Rama bless you with righteousness and prosperity.',
        colors: {
            bg: 'bg-orange-800',
            accent: 'text-yellow-200',
            button: 'bg-orange-600 hover:bg-orange-700',
            glow: 'bg-red-400/20',
            swatch: '#9a3412'
        },
        icons: ['Crown', 'Sparkles']
    },
    {
        id: 'good-friday',
        name: 'Good Friday',
        wish: 'Good Friday',
        subWish: 'Reflecting on sacrifice and renewal for a better tomorrow.',
        colors: {
            bg: 'bg-purple-900',
            accent: 'text-purple-200',
            button: 'bg-purple-700 hover:bg-purple-800',
            glow: 'bg-white/10',
            swatch: '#581c87'
        },
        icons: ['Cross', 'Heart']
    },
    {
        id: 'easter',
        name: 'Easter',
        wish: 'Happy Easter!',
        subWish: 'Celebrating hope, renewal, and new opportunities.',
        colors: {
            bg: 'bg-sky-700',
            accent: 'text-yellow-200',
            button: 'bg-sky-600 hover:bg-sky-700',
            glow: 'bg-pink-400/20',
            swatch: '#0369a1'
        },
        icons: ['Egg', 'Flower']
    },
    {
        id: 'eid-ul-fitr',
        name: 'Eid ul-Fitr',
        wish: 'Eid Mubarak!',
        subWish: 'May this blessed day bring peace, happiness, and prosperity.',
        colors: {
            bg: 'bg-emerald-800',
            accent: 'text-green-200',
            button: 'bg-emerald-600 hover:bg-emerald-700',
            glow: 'bg-yellow-400/20',
            swatch: '#065f46'
        },
        icons: ['Moon', 'Star']
    },
    {
        id: 'buddha-purnima',
        name: 'Buddha Purnima',
        wish: 'Happy Buddha Purnima!',
        subWish: 'May you find peace, wisdom, and enlightenment on this sacred day.',
        colors: {
            bg: 'bg-amber-800',
            accent: 'text-orange-200',
            button: 'bg-amber-600 hover:bg-amber-700',
            glow: 'bg-yellow-400/20',
            swatch: '#92400e'
        },
        icons: ['Lotus', 'Peace']
    },
    {
        id: 'eid-ul-adha',
        name: 'Eid ul-Adha',
        wish: 'Eid Mubarak!',
        subWish: 'Wishing you and your loved ones a blessed Eid filled with joy.',
        colors: {
            bg: 'bg-teal-800',
            accent: 'text-teal-200',
            button: 'bg-teal-600 hover:bg-teal-700',
            glow: 'bg-green-400/20',
            swatch: '#115e59'
        },
        icons: ['Moon', 'Star']
    },
    {
        id: 'independence-day',
        name: 'Independence Day',
        wish: 'Happy Independence Day!',
        subWish: 'Towards a free, efficient, and empowered future for your organization.',
        colors: {
            bg: 'bg-emerald-800',
            accent: 'text-orange-200',
            button: 'bg-orange-500 hover:bg-orange-600',
            glow: 'bg-white/10',
            swatch: '#065f46'
        },
        icons: ['Flag', 'Star']
    },
    {
        id: 'janmashtami',
        name: 'Janmashtami',
        wish: 'Happy Janmashtami!',
        subWish: 'May Lord Krishna bless you with love, joy, and divine guidance.',
        colors: {
            bg: 'bg-blue-900',
            accent: 'text-yellow-200',
            button: 'bg-blue-700 hover:bg-blue-800',
            glow: 'bg-cyan-400/20',
            swatch: '#1e3a8a'
        },
        icons: ['Feather', 'Music']
    },
    {
        id: 'onam',
        name: 'Onam',
        wish: 'Happy Onam!',
        subWish: 'May King Mahabali bless you with prosperity and happiness.',
        colors: {
            bg: 'bg-yellow-700',
            accent: 'text-green-200',
            button: 'bg-yellow-600 hover:bg-yellow-700',
            glow: 'bg-orange-400/20',
            swatch: '#a16207'
        },
        icons: ['Flower', 'Sun']
    },
    {
        id: 'ganesh-chaturthi',
        name: 'Ganesh Chaturthi',
        wish: 'Ganpati Bappa Morya!',
        subWish: 'Wishing you a path of wisdom, success, and hurdle-free management.',
        colors: {
            bg: 'bg-red-800',
            accent: 'text-yellow-200',
            button: 'bg-orange-600 hover:bg-orange-700',
            glow: 'bg-yellow-400/20',
            swatch: '#991b1b'
        },
        icons: ['Crown', 'Sparkles']
    },
    {
        id: 'gandhi-jayanti',
        name: 'Gandhi Jayanti',
        wish: 'Remembering the Mahatma',
        subWish: 'Simple values, powerful tools. Building a better future through service.',
        colors: {
            bg: 'bg-slate-700',
            accent: 'text-blue-100',
            button: 'bg-slate-600 hover:bg-slate-800',
            glow: 'bg-blue-400/10',
            swatch: '#334155'
        },
        icons: ['Glasses', 'Heart']
    },
    {
        id: 'navratri',
        name: 'Navratri',
        wish: 'Happy Navratri!',
        subWish: 'May Goddess Durga bless you with strength and victory.',
        colors: {
            bg: 'bg-pink-800',
            accent: 'text-yellow-200',
            button: 'bg-pink-600 hover:bg-pink-700',
            glow: 'bg-purple-400/20',
            swatch: '#9d174d'
        },
        icons: ['Sword', 'Flower']
    },
    {
        id: 'dussehra',
        name: 'Dussehra',
        wish: 'Happy Dussehra!',
        subWish: 'Celebrating the victory of good over evil and light over darkness.',
        colors: {
            bg: 'bg-red-800',
            accent: 'text-yellow-200',
            button: 'bg-red-600 hover:bg-red-700',
            glow: 'bg-orange-400/20',
            swatch: '#991b1b'
        },
        icons: ['Sword', 'Crown']
    },
    {
        id: 'diwali',
        name: 'Diwali',
        wish: 'Happy Diwali!',
        subWish: 'Illuminating your business pipeline with prosperity and growth.',
        colors: {
            bg: 'bg-amber-900',
            accent: 'text-yellow-400',
            button: 'bg-amber-600 hover:bg-amber-700',
            glow: 'bg-orange-400/30',
            swatch: '#78350f'
        },
        icons: ['Lamp', 'Sparkles']
    },
    {
        id: 'guru-nanak-jayanti',
        name: 'Guru Nanak Jayanti',
        wish: 'Happy Guru Nanak Jayanti!',
        subWish: "May Guru Nanak's teachings guide you towards truth and prosperity.",
        colors: {
            bg: 'bg-orange-800',
            accent: 'text-blue-200',
            button: 'bg-orange-600 hover:bg-orange-700',
            glow: 'bg-yellow-400/20',
            swatch: '#9a3412'
        },
        icons: ['Book', 'Star']
    },
    {
        id: 'christmas',
        name: 'Christmas (Winter Snowfall)',
        wish: 'Merry Christmas!',
        subWish: 'Wishing you joy, peace, and seamless organization this holiday season.',
        colors: {
            bg: 'bg-red-900',
            accent: 'text-green-300',
            button: 'bg-green-700 hover:bg-green-800',
            glow: 'bg-white/10',
            swatch: '#7f1d1d'
        },
        icons: ['Gift', 'TreePine']
    }
];

export const getAvailableThemes = () => FESTIVAL_THEMES;

export const getThemeByKey = (key) => {
    if (!key) return null;
    return FESTIVAL_THEMES.find((t) => t.id === key) || null;
};

/**
 * Formats a holiday date string (YYYY-MM-DD or ISO) for display on LoginPage.
 */
export const getFestivalDateString = (festival) => {
    if (!festival?.holidayDate) return '';
    const datePart = String(festival.holidayDate).split('T')[0];
    const parts = datePart.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const [year, month, day] = parts;
    return `${months[month - 1] || ''} ${day}, ${year}`;
};

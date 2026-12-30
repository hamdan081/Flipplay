/**
 * FlipPlay - The Vibe Grid
 * Modul 2 Praktikum Pemrograman Web
 * 
 * Implementasi Fitur Sesuai Rubrik Penilaian:
 * 1. Event Handling (addEventListener, event "input" + debounce 500ms, event "click", keydown, retry button, tab media, load more)
 * 2. Fetch API & Rendering Data (GET, async/await, response.json, response.ok, AbortController, DOM manipulation)
 *    → GLOBAL API SEARCH: Pencarian langsung ke database REST API asli (bukan hanya filter card lokal)
 *    → Mendukung 3 Jenis Media Berbeda: Anime, Manga, dan Drama Asia
 *    → Anime: Kitsu Anime REST API (Default) & Jikan Anime API v4 (Alternatif)
 *    → Manga: Kitsu Manga REST API (Default) & Jikan Manga API v4 (Alternatif)
 *    → Drama Asia: TVmaze REST API (Korea Selatan, Jepang, China) dengan Atribusi Lisensi Resmi
 * 3. Loading State & Error Message (Loading spinner dinamis, Load More spinner, Error banner informatif, Tombol Retry, Offline Fallback)
 * 4. Search Real-Time & Aura-Based Discovery (Debounce, AbortController, Unified Global Search, 4 Kategori Aura terintegrasi API)
 * 5. Template Literal & Array Method (Template literals ``, map(), filter(), join(), forEach(), find(), includes(), slice())
 * 6. Kesesuaian Studi Kasus The Vibe Grid (FlipPlay branding, UI dark theme biru-ungu, grid responsif, pagination API, sanitasi XSS)
 */

// ============================================================
// 1. KONFIGURASI ENDPOINT API & DATA FALLBACK
// ============================================================

// --- 1. Endpoint Anime ---
const KITSU_ANIME_BASE_URL = 'https://kitsu.io/api/edge/anime';
const JIKAN_ANIME_BASE_URL = 'https://api.jikan.moe/v4/anime';
const ANIME_FALLBACK_URL = './data/anime-fallback.json';

// --- 2. Endpoint Manga ---
const KITSU_MANGA_BASE_URL = 'https://kitsu.io/api/edge/manga';
const JIKAN_MANGA_BASE_URL = 'https://api.jikan.moe/v4/manga';
const MANGA_FALLBACK_URL = './data/manga-fallback.json';

// --- 3. Endpoint Drama Asia (TVmaze REST API) ---
const TVMAZE_SEARCH_URL = 'https://api.tvmaze.com/search/shows?q=';
const DRAMA_FALLBACK_URL = './data/drama-fallback.json';

// Ukuran data per halaman (Page Size)
const PAGE_SIZE_KITSU = 20;
const PAGE_SIZE_JIKAN = 24;

// Daftar judul drama Asia populer terverifikasi (Korea Selatan, Jepang, China) untuk discovery awal
const POPULAR_ASIAN_DRAMA_QUERIES = [
    'Squid Game',
    'Crash Landing on You',
    'The Glory',
    'Vincenzo',
    'All of Us Are Dead',
    'Descendants of the Sun',
    'Itaewon Class',
    'Sweet Home',
    'Extraordinary Attorney Woo',
    'Queen of Tears',
    'Business Proposal',
    'My Demon',
    'Alice in Borderland',
    'Midnight Diner: Tokyo Stories',
    'The Untamed',
    'Hidden Love',
    'Reset',
    'Love Between Fairy and Devil',
    'Moving'
];

// Placeholder gambar cadangan jika poster tidak tersedia dari API
const PLACEHOLDER_IMAGE = 'https://via.placeholder.com/300x450?text=No+Poster';


// ============================================================
// 2. STATE MANAGEMENT & DOM ELEMENTS (RUBRIK 1 & RUBRIK 2)
// ============================================================

// State terpusat untuk mengelola navigasi, pencarian global, pagination, dan discovery
const appState = {
    currentMedia: 'anime',       // 'anime' | 'manga' | 'drama'
    currentSearchQuery: '',      // Kata kunci pencarian aktif
    currentAura: 'all',          // Kategori Aura aktif
    currentPage: 1,              // Halaman aktif untuk Jikan API (1-indexed)
    currentOffset: 0,            // Offset aktif untuk Kitsu API (0, 20, 40, ...)
    hasNextPage: false,          // Apakah halaman berikutnya tersedia dari API
    isLoading: false,            // Status loading utama
    isLoadingMore: false,        // Status loading pagination "Load More"
    activeRequestId: 0,          // ID token untuk mencegah race condition request lama menimpa hasil baru
    activeAbortController: null, // AbortController untuk membatalkan request HTTP saat user mengetik/ganti tab
    searchDebounceTimer: null    // Timer debounce (500ms)
};

// Akses cepat kompatibilitas variabel legacy
let currentMedia = 'anime';
let currentSearchQuery = '';
let currentAura = 'all';

// Penyimpanan cache data masing-masing media agar tidak saling menimpa
const mediaStore = {
    anime: {
        list: [],                // Data yang saat ini aktif ditampilkan
        discoveryList: [],       // Cache discovery awal (agar saat clear search tidak perlu re-fetch berulang)
        sourceType: 'kitsu',     // 'kitsu' | 'jikan' | 'fallback'
        isLoaded: false
    },
    manga: {
        list: [],
        discoveryList: [],
        sourceType: 'kitsu',     // 'kitsu' | 'jikan' | 'fallback'
        isLoaded: false
    },
    drama: {
        list: [],
        discoveryList: [],
        sourceType: 'tvmaze',    // 'tvmaze' | 'fallback'
        isLoaded: false
    }
};

// Flag untuk pengujian simulasi error pada demo praktikum (Rubrik 3)
let isErrorSimulationActive = false;

// Konfigurasi Kategori Aura untuk masing-masing media
const AURA_CONFIG = {
    anime: [
        { id: 'all', label: 'All Anime', desc: '' },
        { id: 'high-energy', label: 'High Energy', desc: '(Action, Adventure, Sports)' },
        { id: 'melancholy', label: 'Melancholy', desc: '(Drama, Romance)' },
        { id: 'binge-mode', label: 'Binge Mode', desc: '(Tamat, ≤24 Ep)' }
    ],
    manga: [
        { id: 'all', label: 'All Manga', desc: '' },
        { id: 'action-adventure', label: 'Action / Adventure', desc: '(Action, Adventure, Fantasy)' },
        { id: 'romance-drama', label: 'Romance / Drama', desc: '(Romance, Comedy, Slice of Life)' },
        { id: 'completed', label: 'Completed', desc: '(Tamat Publikasi)' }
    ],
    drama: [
        { id: 'all', label: 'All Drama', desc: '' },
        { id: 'action', label: 'Action / Thriller', desc: '(Action, Thriller, Crime, Mystery)' },
        { id: 'romance', label: 'Romance', desc: '(Romance, Comedy)' },
        { id: 'finished', label: 'Finished', desc: '(Serial Tamat)' }
    ]
};

// Referensi DOM Element
const mediaTabButtons = document.querySelectorAll('.media-tab');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const auraFiltersContainer = document.getElementById('aura-filters');
const resultsCount = document.getElementById('results-count');
const animeGrid = document.getElementById('anime-grid');

// Loading, Error, Empty State Elements
const loadingState = document.getElementById('loading-state');
const loadingTitle = document.getElementById('loading-title');
const loadingDescription = document.getElementById('loading-description');

const errorState = document.getElementById('error-state');
const errorTitle = document.getElementById('error-title');
const errorMessageEl = document.getElementById('error-message');
const retryBtn = document.getElementById('retry-btn');
const fallbackBtn = document.getElementById('fallback-btn');
const fallbackBtnLabel = document.getElementById('fallback-btn-label');

const emptyState = document.getElementById('empty-state');
const emptyTitle = document.getElementById('empty-title');
const emptyDescription = document.getElementById('empty-description');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

// Toolbar Elements
const dataSourceBadge = document.getElementById('data-source-badge');
const switchApiBtn = document.getElementById('switch-api-btn');
const switchApiLabel = document.getElementById('switch-api-label');
const apiTitleBadge = document.getElementById('api-title-badge');
const simulateErrorBtn = document.getElementById('simulate-error-btn');
const refreshBtn = document.getElementById('refresh-btn');

// Pagination / Load More Elements
const paginationContainer = document.getElementById('pagination-container');
const loadMoreBtn = document.getElementById('load-more-btn');
const loadMoreLabel = document.getElementById('load-more-label');
const loadMoreSpinner = document.getElementById('load-more-spinner');
const loadMoreIcon = document.getElementById('load-more-icon');
const paginationInfo = document.getElementById('pagination-info');

// Modal Elements
const animeModal = document.getElementById('anime-modal');
const modalContainer = document.getElementById('modal-container');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalCloseFooterBtn = document.getElementById('modal-close-footer-btn');

// Mobile Navbar
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');


// ============================================================
// 3. SANITASI XSS & HELPER FUNCTIONS
// ============================================================

/**
 * Mencegah XSS (Cross-Site Scripting) dengan melakukan encoding karakter berbahaya
 * sebelum disisipkan ke dalam innerHTML.
 *
 * @param {string} str - String teks yang akan disanitasi
 * @returns {string} - String yang aman ditampilkan
 */
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Membersihkan tag HTML (seperti <p>, <b>) dari string sinopsis TVmaze.
 *
 * @param {string} html - Teks dengan format HTML dari API
 * @returns {string} - Teks bersih murni
 */
function stripHtmlTags(html) {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '').trim();
}


// ============================================================
// 4. DATA NORMALIZATION (RUBRIK 2 & RUBRIK 5)
// ============================================================

/**
 * Normalisasi data Anime dari Kitsu REST API ke format internal FlipPlay.
 */
function normalizeKitsuAnime(item, categoryMap = new Map()) {
    const attr = item.attributes || {};

    const statusMap = {
        'finished': 'Finished Airing',
        'current': 'Currently Airing',
        'upcoming': 'Not yet aired',
        'unreleased': 'Not yet aired',
        'tba': 'Not yet aired'
    };
    const status = statusMap[attr.status] || attr.status || 'Finished Airing';

    const rawRating = parseFloat(attr.averageRating);
    const score = isNaN(rawRating) ? null : parseFloat((rawRating / 10).toFixed(2));

    const title = attr.canonicalTitle || attr.titles?.en_jp || attr.titles?.ja_jp || 'Judul Anime';
    const titleEnglish = attr.titles?.en || attr.titles?.en_us || title;
    const titleJapanese = attr.titles?.ja_jp || '';

    const posterUrl = attr.posterImage?.large || attr.posterImage?.medium || attr.posterImage?.original || PLACEHOLDER_IMAGE;

    const catData = item.relationships?.categories?.data || [];
    const genres = catData
        .map(c => {
            const name = categoryMap.get(c.id);
            return name ? { name: name } : null;
        })
        .filter(Boolean);

    return {
        id: parseInt(item.id, 10),
        mal_id: parseInt(item.id, 10),
        mediaType: 'anime',
        title: title,
        title_english: titleEnglish,
        title_japanese: titleJapanese,
        type: attr.subtype ? attr.subtype.toUpperCase() : 'TV',
        status: status,
        episodes: attr.episodeCount || null,
        score: score,
        synopsis: attr.synopsis || 'Sinopsis belum tersedia untuk anime ini.',
        images: {
            webp: { large_image_url: posterUrl, image_url: posterUrl },
            jpg:  { large_image_url: posterUrl, image_url: posterUrl }
        },
        studios: [{ name: 'Anime Studio' }],
        genres: genres.length > 0 ? genres : [{ name: 'Animation' }]
    };
}

/**
 * Normalisasi data Anime dari Jikan API v4 ke format internal FlipPlay.
 */
function normalizeJikanAnime(item) {
    return {
        id: item.mal_id,
        mal_id: item.mal_id,
        mediaType: 'anime',
        title: item.title || 'Judul Anime',
        title_english: item.title_english || item.title || '',
        title_japanese: item.title_japanese || '',
        type: item.type || 'TV',
        status: item.status || 'Finished Airing',
        episodes: item.episodes || null,
        score: typeof item.score === 'number' ? item.score : null,
        synopsis: item.synopsis || 'Sinopsis belum tersedia.',
        images: item.images || {
            webp: { large_image_url: PLACEHOLDER_IMAGE, image_url: PLACEHOLDER_IMAGE },
            jpg:  { large_image_url: PLACEHOLDER_IMAGE, image_url: PLACEHOLDER_IMAGE }
        },
        studios: Array.isArray(item.studios) && item.studios.length > 0 ? item.studios : [{ name: 'Studio Animasi' }],
        genres: Array.isArray(item.genres) && item.genres.length > 0 ? item.genres : [{ name: 'Anime' }]
    };
}

/**
 * Normalisasi data Manga dari Kitsu REST API ke format internal FlipPlay.
 */
function normalizeKitsuManga(item, categoryMap = new Map()) {
    const attr = item.attributes || {};

    const statusMap = {
        'finished': 'Publishing Finished',
        'current': 'Publishing',
        'upcoming': 'Not yet published',
        'unreleased': 'Not yet published'
    };
    const status = statusMap[attr.status] || attr.status || 'Publishing';

    const rawRating = parseFloat(attr.averageRating);
    const score = isNaN(rawRating) ? null : parseFloat((rawRating / 10).toFixed(2));

    const title = attr.canonicalTitle || attr.titles?.en_jp || 'Judul Manga';
    const titleEnglish = attr.titles?.en || attr.titles?.en_us || title;
    const titleJapanese = attr.titles?.ja_jp || '';

    const posterUrl = attr.posterImage?.large || attr.posterImage?.medium || attr.posterImage?.original || PLACEHOLDER_IMAGE;

    const catData = item.relationships?.categories?.data || [];
    const genres = catData
        .map(c => {
            const name = categoryMap.get(c.id);
            return name ? { name: name } : null;
        })
        .filter(Boolean);

    return {
        id: parseInt(item.id, 10),
        mal_id: parseInt(item.id, 10),
        mediaType: 'manga',
        title: title,
        title_english: titleEnglish,
        title_japanese: titleJapanese,
        type: attr.subtype ? attr.subtype.charAt(0).toUpperCase() + attr.subtype.slice(1) : 'Manga',
        status: status,
        chapters: attr.chapterCount || null,
        volumes: attr.volumeCount || null,
        score: score,
        serialization: attr.serialization || 'Digital Publication',
        authors: [{ name: 'Berbagai Pengarang' }],
        synopsis: attr.synopsis || attr.description || 'Sinopsis manga belum tersedia.',
        images: {
            webp: { large_image_url: posterUrl, image_url: posterUrl },
            jpg:  { large_image_url: posterUrl, image_url: posterUrl }
        },
        genres: genres.length > 0 ? genres : [{ name: 'Manga' }]
    };
}

/**
 * Normalisasi data Manga dari Jikan API v4 ke format internal FlipPlay.
 */
function normalizeJikanManga(item) {
    return {
        id: item.mal_id,
        mal_id: item.mal_id,
        mediaType: 'manga',
        title: item.title || 'Judul Manga',
        title_english: item.title_english || item.title || '',
        title_japanese: item.title_japanese || '',
        type: item.type || 'Manga',
        status: item.status || 'Publishing',
        chapters: item.chapters || null,
        volumes: item.volumes || null,
        score: typeof item.score === 'number' ? item.score : null,
        serialization: Array.isArray(item.serializations) && item.serializations.length > 0 ? item.serializations[0].name : 'Penerbitan Manga',
        authors: Array.isArray(item.authors) && item.authors.length > 0 ? item.authors : [{ name: 'Pengarang Manga' }],
        synopsis: item.synopsis || 'Sinopsis manga belum tersedia.',
        images: item.images || {
            webp: { large_image_url: PLACEHOLDER_IMAGE, image_url: PLACEHOLDER_IMAGE },
            jpg:  { large_image_url: PLACEHOLDER_IMAGE, image_url: PLACEHOLDER_IMAGE }
        },
        genres: Array.isArray(item.genres) && item.genres.length > 0 ? item.genres : [{ name: 'Manga' }]
    };
}

/**
 * Normalisasi data Drama Asia dari TVmaze REST API ke format internal FlipPlay.
 * Fokus pada serial dari Korea Selatan, Jepang, dan China.
 */
function normalizeTvmazeDrama(show) {
    const rawCountry = show.network?.country?.name || show.webChannel?.country?.name || '';
    const lang = show.language || '';

    // Standarisasi nama negara Asia berdasarkan bahasa dan network country
    let standardCountry = 'Korea Selatan';
    let countryFlag = '🇰🇷';

    if (lang === 'Japanese' || rawCountry === 'Japan') {
        standardCountry = 'Jepang';
        countryFlag = '🇯🇵';
    } else if (lang === 'Chinese' || rawCountry === 'China' || rawCountry === 'Taiwan' || rawCountry === 'Hong Kong') {
        standardCountry = 'China';
        countryFlag = '🇨🇳';
    } else if (lang === 'Korean' || rawCountry === 'Korea, Republic of' || rawCountry === 'South Korea') {
        standardCountry = 'Korea Selatan';
        countryFlag = '🇰🇷';
    }

    const posterUrl = show.image?.original || show.image?.medium || PLACEHOLDER_IMAGE;
    const cleanSummary = stripHtmlTags(show.summary) || 'Ringkasan serial drama Asia belum tersedia.';

    // Normalisasi genres ke format array objek { name: 'Genre' } agar konsisten
    const genres = Array.isArray(show.genres) && show.genres.length > 0
        ? show.genres.map(g => ({ name: g }))
        : [{ name: 'Drama' }];

    const networkName = show.network?.name || show.webChannel?.name || 'Platform Streaming';
    const status = show.status === 'Ended' ? 'Finished' : (show.status || 'Running');

    return {
        id: show.id,
        mal_id: show.id,
        mediaType: 'drama',
        title: show.name || 'Serial Drama Asia',
        name: show.name || 'Serial Drama Asia',
        original_title: show.name || '',
        language: show.language || 'Asian',
        country: standardCountry,
        countryFlag: countryFlag,
        network: networkName,
        status: status,
        premiered: show.premiered || 'N/A',
        score: show.rating?.average || null,
        rating: show.rating?.average || null,
        summary: cleanSummary,
        synopsis: cleanSummary,
        officialSite: show.officialSite || show.url || '',
        tvmaze_url: show.url || `https://www.tvmaze.com/shows/${show.id}`,
        images: {
            webp: { large_image_url: posterUrl, image_url: posterUrl },
            jpg:  { large_image_url: posterUrl, image_url: posterUrl }
        },
        genres: genres
    };
}


// ============================================================
// 5. URL BUILDER UNTUK GLOBAL API SEARCH & AURA (RUBRIK 2 & 4)
// ============================================================

/**
 * Membangun URL permintaan API untuk Anime dengan dukungan keyword global, Aura, dan Pagination.
 */
function buildAnimeApiUrl(source, query, aura, page, offset, limit) {
    if (source === 'jikan') {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', String(limit || PAGE_SIZE_JIKAN));

        if (query) {
            params.set('q', query);
        }

        // Pemetaan Aura ke parameter Jikan v4
        if (aura === 'high-energy') {
            params.set('genres', '1,2,30'); // Action, Adventure, Sports
        } else if (aura === 'melancholy') {
            params.set('genres', '8,22');   // Drama, Romance
        } else if (aura === 'binge-mode') {
            params.set('status', 'complete'); // Tamat
        } else if (!query && aura === 'all') {
            params.set('order_by', 'score');
            params.set('sort', 'desc');
        }

        return `${JIKAN_ANIME_BASE_URL}?${params.toString()}`;
    } else {
        // Default: Kitsu Anime REST API
        const params = new URLSearchParams();
        params.set('page[limit]', String(limit || PAGE_SIZE_KITSU));
        params.set('page[offset]', String(offset));
        params.set('include', 'categories');

        if (query) {
            params.set('filter[text]', query);
        }

        // Kitsu categories filter
        if (aura === 'high-energy') {
            params.set('filter[categories]', 'action'); // Action category filter
        } else if (aura === 'melancholy') {
            params.set('filter[categories]', 'drama');  // Drama category filter
        } else if (aura === 'binge-mode') {
            params.set('filter[status]', 'finished');   // Tamat
        } else if (!query && aura === 'all') {
            params.set('sort', '-averageRating');
            params.set('filter[subtype]', 'TV');
        }

        return `${KITSU_ANIME_BASE_URL}?${params.toString()}`;
    }
}

/**
 * Membangun URL permintaan API untuk Manga dengan dukungan keyword global, Aura, dan Pagination.
 */
function buildMangaApiUrl(source, query, aura, page, offset, limit) {
    if (source === 'jikan') {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', String(limit || PAGE_SIZE_JIKAN));

        if (query) {
            params.set('q', query);
        }

        if (aura === 'action-adventure') {
            params.set('genres', '1,2,10'); // Action, Adventure, Fantasy
        } else if (aura === 'romance-drama') {
            params.set('genres', '22,8,4');  // Romance, Drama, Comedy
        } else if (aura === 'completed') {
            params.set('status', 'complete');
        } else if (!query && aura === 'all') {
            params.set('order_by', 'score');
            params.set('sort', 'desc');
        }

        return `${JIKAN_MANGA_BASE_URL}?${params.toString()}`;
    } else {
        // Default: Kitsu Manga REST API
        const params = new URLSearchParams();
        params.set('page[limit]', String(limit || PAGE_SIZE_KITSU));
        params.set('page[offset]', String(offset));
        params.set('include', 'categories');

        if (query) {
            params.set('filter[text]', query);
        }

        if (aura === 'action-adventure') {
            params.set('filter[categories]', 'action');
        } else if (aura === 'romance-drama') {
            params.set('filter[categories]', 'romance');
        } else if (aura === 'completed') {
            params.set('filter[status]', 'finished');
        } else if (!query && aura === 'all') {
            params.set('sort', '-averageRating');
        }

        return `${KITSU_MANGA_BASE_URL}?${params.toString()}`;
    }
}


// ============================================================
// 6. FETCH API DENGAN GLOBAL SEARCH & PAGINATION (RUBRIK 2 & 3)
// ============================================================

/**
 * Fungsi utama pengambil data media (Anime, Manga, Drama Asia).
 * Mendukung pencarian global API, filter Aura, offline fallback, retry, dan simulasi error.
 *
 * @param {string} mediaType - 'anime' | 'manga' | 'drama'
 * @param {boolean} isFallback - Apakah memuat file JSON cadangan lokal
 * @param {string|null} forcedSource - Paksa API sumber tertentu ('kitsu' | 'jikan')
 */
async function fetchMediaData(mediaType = currentMedia, isFallback = false, forcedSource = null) {
    if (forcedSource) {
        mediaStore[mediaType].sourceType = forcedSource;
    }

    // Reset pagination untuk fetch baru
    appState.currentPage = 1;
    appState.currentOffset = 0;
    appState.hasNextPage = false;

    showLoading(mediaType);

    try {
        // Mode Simulasi Error untuk pengujian praktikum (Rubrik 3)
        if (isErrorSimulationActive) {
            isErrorSimulationActive = false;
            const mediaLabel = mediaType === 'anime' ? 'Anime' : mediaType === 'manga' ? 'Manga' : 'Drama Asia';
            throw new Error(`SIMULASI ERROR PRAKTIKUM: Terjadi kegagalan jaringan HTTP 500 (Internal Server Error) saat memuat koleksi ${mediaLabel}. Gunakan tombol "Coba Lagi (Retry)" untuk memuat kembali.`);
        }

        if (mediaType === 'anime') {
            await fetchAnimeSource(isFallback, forcedSource, appState.currentSearchQuery, appState.currentAura, 1, 0, false);
        } else if (mediaType === 'manga') {
            await fetchMangaSource(isFallback, forcedSource, appState.currentSearchQuery, appState.currentAura, 1, 0, false);
        } else if (mediaType === 'drama') {
            await fetchDramaSource(isFallback, appState.currentSearchQuery, appState.currentAura);
        }

        mediaStore[mediaType].isLoaded = true;
        hideLoading();
        applyFiltersAndRender();

    } catch (error) {
        if (error.name === 'AbortError') {
            console.log(`Fetch untuk ${mediaType} dibatalkan karena request baru.`);
            return;
        }
        console.error(`Fetch Error [${mediaType}]:`, error);
        showError(error.message, mediaType);
    }
}

/**
 * Mengambil data Anime dari Kitsu API, Jikan API, atau Fallback lokal.
 * Mendukung pencarian global langsung ke database API dan penomoran halaman (Pagination).
 */
async function fetchAnimeSource(isFallback, forcedSource, query = appState.currentSearchQuery, aura = appState.currentAura, page = 1, offset = 0, isLoadMore = false, signal = null) {
    if (isFallback) {
        const response = await fetch(ANIME_FALLBACK_URL);
        if (!response.ok) throw new Error(`Gagal memuat anime fallback: HTTP ${response.status}`);
        const result = await response.json();
        mediaStore.anime.list = result.data || [];
        mediaStore.anime.sourceType = 'fallback';
        appState.hasNextPage = false;
        updateDataSourceBadge('fallback', 'anime');
        return;
    }

    const target = forcedSource || mediaStore.anime.sourceType || 'kitsu';

    if (target === 'jikan') {
        // Ambil langsung dari Jikan API v4 dengan Global Search & Aura
        const apiUrl = buildAnimeApiUrl('jikan', query, aura, page, offset, PAGE_SIZE_JIKAN);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const combinedSignal = signal || controller.signal;

        try {
            const response = await fetch(apiUrl, { signal: combinedSignal });
            clearTimeout(timeoutId);

            // Penanganan khusus HTTP 429 (Rate Limit Jikan)
            if (response.status === 429) {
                console.warn('Jikan API terkena rate limit HTTP 429. Beralih otomatis ke Kitsu Anime Live.');
                showToastNotification('Jikan API rate limit (HTTP 429). Beralih otomatis ke Kitsu Anime Live.');
                mediaStore.anime.sourceType = 'kitsu';
                return await fetchAnimeSource(false, 'kitsu', query, aura, page, offset, isLoadMore, signal);
            }

            if (!response.ok) throw new Error(`Jikan HTTP ${response.status}`);
            const result = await response.json();

            const rawData = Array.isArray(result.data) ? result.data : [];
            const normalizedItems = rawData.map(normalizeJikanAnime);

            // Post-filtering untuk memastikan kategori Aura terpenuhi
            const validItems = aura === 'all'
                ? normalizedItems
                : normalizedItems.filter(item => matchesAuraFilter(item, aura, 'anime'));

            // Metadata pagination dari Jikan v4
            appState.hasNextPage = Boolean(result.pagination?.has_next_page);

            if (isLoadMore) {
                // Tambahkan data baru tanpa menduplikasi data yang sudah ada
                const existingIds = new Set(mediaStore.anime.list.map(i => i.id));
                const uniqueNewItems = validItems.filter(item => !existingIds.has(item.id));
                mediaStore.anime.list = [...mediaStore.anime.list, ...uniqueNewItems];
            } else {
                mediaStore.anime.list = validItems;
                // Cache discovery awal jika tanpa filter dan query
                if (!query && aura === 'all') {
                    mediaStore.anime.discoveryList = [...validItems];
                }
            }

            mediaStore.anime.sourceType = 'jikan';
            updateDataSourceBadge('jikan', 'anime');

        } catch (err) {
            clearTimeout(timeoutId);
            if (err.name === 'AbortError' && signal && signal.aborted) throw err;
            console.warn('Jikan Anime gagal/timeout (blokir ISP/Network). Beralih ke Kitsu Anime Live:', err.message);
            showToastNotification('Jikan API timeout (ISP issue). Beralih otomatis ke Kitsu Anime Live.');
            mediaStore.anime.sourceType = 'kitsu';
            return await fetchAnimeSource(false, 'kitsu', query, aura, page, offset, isLoadMore, signal);
        }

    } else {
        // Default: Kitsu Anime REST API Live
        const apiUrl = buildAnimeApiUrl('kitsu', query, aura, page, offset, PAGE_SIZE_KITSU);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const combinedSignal = signal || controller.signal;

        try {
            const response = await fetch(apiUrl, {
                headers: { 'Accept': 'application/vnd.api+json' },
                signal: combinedSignal
            });
            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`Kitsu API merespons status HTTP ${response.status}`);
            }

            const result = await response.json();
            const categoryMap = new Map();
            if (Array.isArray(result.included)) {
                result.included
                    .filter(item => item.type === 'categories')
                    .forEach(cat => categoryMap.set(cat.id, cat.attributes?.title));
            }

            const rawData = Array.isArray(result.data) ? result.data : [];
            const normalizedItems = rawData.map(item => normalizeKitsuAnime(item, categoryMap));

            // Post-filtering untuk memastikan kategori Aura terpenuhi secara akurat
            const validItems = aura === 'all'
                ? normalizedItems
                : normalizedItems.filter(item => matchesAuraFilter(item, aura, 'anime'));

            // Metadata pagination Kitsu API dari properti links.next
            appState.hasNextPage = Boolean(result.links?.next);

            if (isLoadMore) {
                const existingIds = new Set(mediaStore.anime.list.map(i => i.id));
                const uniqueNewItems = validItems.filter(item => !existingIds.has(item.id));
                mediaStore.anime.list = [...mediaStore.anime.list, ...uniqueNewItems];
            } else {
                mediaStore.anime.list = validItems;
                if (!query && aura === 'all') {
                    mediaStore.anime.discoveryList = [...validItems];
                }
            }

            mediaStore.anime.sourceType = 'kitsu';
            updateDataSourceBadge('kitsu', 'anime');

        } catch (err) {
            clearTimeout(timeoutId);
            if (err.name === 'AbortError' && signal && signal.aborted) throw err;
            throw err;
        }
    }
}

/**
 * Mengambil data Manga dari Kitsu Manga API atau Jikan Manga API v4.
 * Mendukung pencarian global manga dan pagination.
 */
async function fetchMangaSource(isFallback, forcedSource, query = appState.currentSearchQuery, aura = appState.currentAura, page = 1, offset = 0, isLoadMore = false, signal = null) {
    if (isFallback) {
        const response = await fetch(MANGA_FALLBACK_URL);
        if (!response.ok) throw new Error(`Gagal memuat manga fallback: HTTP ${response.status}`);
        const result = await response.json();
        mediaStore.manga.list = result.data || [];
        mediaStore.manga.sourceType = 'fallback';
        appState.hasNextPage = false;
        updateDataSourceBadge('fallback', 'manga');
        return;
    }

    const target = forcedSource || mediaStore.manga.sourceType || 'kitsu';

    if (target === 'jikan') {
        const apiUrl = buildMangaApiUrl('jikan', query, aura, page, offset, PAGE_SIZE_JIKAN);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const combinedSignal = signal || controller.signal;

        try {
            const response = await fetch(apiUrl, { signal: combinedSignal });
            clearTimeout(timeoutId);

            if (response.status === 429) {
                console.warn('Jikan Manga HTTP 429 (Rate Limit). Beralih ke Kitsu Manga Live.');
                showToastNotification('Jikan Manga rate limit (HTTP 429). Beralih otomatis ke Kitsu Manga Live.');
                mediaStore.manga.sourceType = 'kitsu';
                return await fetchMangaSource(false, 'kitsu', query, aura, page, offset, isLoadMore, signal);
            }

            if (!response.ok) throw new Error(`Jikan Manga HTTP ${response.status}`);
            const result = await response.json();

            const rawData = Array.isArray(result.data) ? result.data : [];
            const normalizedItems = rawData.map(normalizeJikanManga);

            const validItems = aura === 'all'
                ? normalizedItems
                : normalizedItems.filter(item => matchesAuraFilter(item, aura, 'manga'));

            appState.hasNextPage = Boolean(result.pagination?.has_next_page);

            if (isLoadMore) {
                const existingIds = new Set(mediaStore.manga.list.map(i => i.id));
                const uniqueNewItems = validItems.filter(item => !existingIds.has(item.id));
                mediaStore.manga.list = [...mediaStore.manga.list, ...uniqueNewItems];
            } else {
                mediaStore.manga.list = validItems;
                if (!query && aura === 'all') {
                    mediaStore.manga.discoveryList = [...validItems];
                }
            }

            mediaStore.manga.sourceType = 'jikan';
            updateDataSourceBadge('jikan', 'manga');

        } catch (err) {
            clearTimeout(timeoutId);
            if (err.name === 'AbortError' && signal && signal.aborted) throw err;
            console.warn('Jikan Manga gagal/timeout. Beralih ke Kitsu Manga Live:', err.message);
            showToastNotification('Jikan Manga API timeout. Beralih otomatis ke Kitsu Manga Live.');
            mediaStore.manga.sourceType = 'kitsu';
            return await fetchMangaSource(false, 'kitsu', query, aura, page, offset, isLoadMore, signal);
        }

    } else {
        // Default: Kitsu Manga REST API Live
        const apiUrl = buildMangaApiUrl('kitsu', query, aura, page, offset, PAGE_SIZE_KITSU);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const combinedSignal = signal || controller.signal;

        try {
            const response = await fetch(apiUrl, {
                headers: { 'Accept': 'application/vnd.api+json' },
                signal: combinedSignal
            });
            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`Kitsu Manga API merespons status HTTP ${response.status}`);
            }

            const result = await response.json();
            const categoryMap = new Map();
            if (Array.isArray(result.included)) {
                result.included
                    .filter(item => item.type === 'categories')
                    .forEach(cat => categoryMap.set(cat.id, cat.attributes?.title));
            }

            const rawData = Array.isArray(result.data) ? result.data : [];
            const normalizedItems = rawData.map(item => normalizeKitsuManga(item, categoryMap));

            const validItems = aura === 'all'
                ? normalizedItems
                : normalizedItems.filter(item => matchesAuraFilter(item, aura, 'manga'));

            appState.hasNextPage = Boolean(result.links?.next);

            if (isLoadMore) {
                const existingIds = new Set(mediaStore.manga.list.map(i => i.id));
                const uniqueNewItems = validItems.filter(item => !existingIds.has(item.id));
                mediaStore.manga.list = [...mediaStore.manga.list, ...uniqueNewItems];
            } else {
                mediaStore.manga.list = validItems;
                if (!query && aura === 'all') {
                    mediaStore.manga.discoveryList = [...validItems];
                }
            }

            mediaStore.manga.sourceType = 'kitsu';
            updateDataSourceBadge('kitsu', 'manga');

        } catch (err) {
            clearTimeout(timeoutId);
            if (err.name === 'AbortError' && signal && signal.aborted) throw err;
            throw err;
        }
    }
}

/**
 * Mengambil koleksi Drama Asia dari TVmaze REST API.
 * Mendukung pencarian GLOBAL langsung ke TVmaze database untuk kata kunci apapun (bukan hanya 19 drama awal).
 * Mengembalikan seluruh hasil drama yang cocok dari Korea Selatan, Jepang, dan China.
 */
async function fetchDramaSource(isFallback, query = appState.currentSearchQuery, aura = appState.currentAura, signal = null) {
    if (isFallback) {
        const response = await fetch(DRAMA_FALLBACK_URL);
        if (!response.ok) throw new Error(`Gagal memuat drama fallback: HTTP ${response.status}`);
        const result = await response.json();
        mediaStore.drama.list = result.data || [];
        mediaStore.drama.sourceType = 'fallback';
        appState.hasNextPage = false;
        updateDataSourceBadge('fallback', 'drama');
        return;
    }

    try {
        // TVmaze Search API tidak memiliki server-side pagination, sehingga hasNextPage selalu false
        appState.hasNextPage = false;

        if (query) {
            // GLOBAL SEARCH DRAMA ASIA: Mengirim keyword langsung ke endpoint pencarian TVmaze
            const searchUrl = TVMAZE_SEARCH_URL + encodeURIComponent(query);
            const response = await fetch(searchUrl, { signal });
            if (!response.ok) throw new Error(`TVmaze Search HTTP ${response.status}`);

            const searchResults = await response.json();
            const dramaList = [];
            const seenIds = new Set();

            if (Array.isArray(searchResults)) {
                for (const item of searchResults) {
                    const show = item.show;
                    if (!show || seenIds.has(show.id)) continue;

                    const rawCountry = show.network?.country?.name || show.webChannel?.country?.name || '';
                    const lang = show.language || '';

                    // Filter ketat: Pastikan benar-benar serial drama dari Korea Selatan, Jepang, atau China/Taiwan
                    const isAsian = ['Korean', 'Japanese', 'Chinese'].includes(lang) ||
                                    ['Korea, Republic of', 'Japan', 'China', 'Taiwan', 'Hong Kong', 'South Korea'].includes(rawCountry);

                    if (isAsian) {
                        seenIds.add(show.id);
                        dramaList.push(normalizeTvmazeDrama(show));
                    }
                }
            }

            // Post-filter dengan filter Aura yang aktif
            const validDramas = aura === 'all'
                ? dramaList
                : dramaList.filter(item => matchesAuraFilter(item, aura, 'drama'));

            mediaStore.drama.list = validDramas;
            mediaStore.drama.sourceType = 'tvmaze';
            updateDataSourceBadge('tvmaze', 'drama');

        } else {
            // MODE DISCOVERY AWAL: Mengambil daftar drama Asia populer
            // Jika sudah ada dalam cache discoveryList, gunakan cache agar cepat
            if (mediaStore.drama.discoveryList.length > 0) {
                const validDramas = aura === 'all'
                    ? mediaStore.drama.discoveryList
                    : mediaStore.drama.discoveryList.filter(item => matchesAuraFilter(item, aura, 'drama'));
                mediaStore.drama.list = validDramas;
                mediaStore.drama.sourceType = 'tvmaze';
                updateDataSourceBadge('tvmaze', 'drama');
                return;
            }

            // Fetch serial drama Asia populer secara paralel
            const fetchPromises = POPULAR_ASIAN_DRAMA_QUERIES.map(title =>
                fetch(TVMAZE_SEARCH_URL + encodeURIComponent(title), { signal })
                    .then(res => res.ok ? res.json() : [])
                    .catch(() => [])
            );

            const results = await Promise.all(fetchPromises);
            const dramaList = [];
            const seenIds = new Set();

            results.forEach(itemList => {
                if (!Array.isArray(itemList)) return;
                for (const item of itemList) {
                    const show = item.show;
                    if (!show || seenIds.has(show.id)) continue;

                    const rawCountry = show.network?.country?.name || show.webChannel?.country?.name || '';
                    const lang = show.language || '';

                    const isAsian = ['Korean', 'Japanese', 'Chinese'].includes(lang) ||
                                    ['Korea, Republic of', 'Japan', 'China', 'Taiwan', 'Hong Kong', 'South Korea'].includes(rawCountry);

                    if (isAsian) {
                        seenIds.add(show.id);
                        dramaList.push(normalizeTvmazeDrama(show));
                        break; // Ambil kecocokan terbaik per judul populer
                    }
                }
            });

            if (dramaList.length === 0) {
                throw new Error('TVmaze API tidak mengembalikan data drama Asia yang valid.');
            }

            mediaStore.drama.discoveryList = [...dramaList];

            const validDramas = aura === 'all'
                ? dramaList
                : dramaList.filter(item => matchesAuraFilter(item, aura, 'drama'));

            mediaStore.drama.list = validDramas;
            mediaStore.drama.sourceType = 'tvmaze';
            updateDataSourceBadge('tvmaze', 'drama');
        }

    } catch (err) {
        if (err.name === 'AbortError' && signal && signal.aborted) throw err;
        console.warn('TVmaze API gagal dijangkau, beralih ke Drama Fallback:', err.message);
        showToastNotification('TVmaze API tidak dapat dijangkau. Beralih ke Data Cadangan Drama Offline.');
        return await fetchDramaSource(true);
    }
}


// ============================================================
// 7. REAL-TIME DEBOUNCE & DISPATCH SEARCH (RUBRIK 1 & 4)
// ============================================================

/**
 * Eksekutor pencarian global dan discovery Aura dengan penanganan race-condition token.
 *
 * @param {boolean} isLoadMore - Apakah permintaan ini merupakan penambahan halaman berikutnya
 */
async function executeGlobalSearchOrAura(isLoadMore = false) {
    const requestId = ++appState.activeRequestId;
    const mediaType = currentMedia;
    const query = appState.currentSearchQuery;
    const aura = appState.currentAura;

    if (!isLoadMore) {
        showLoading(mediaType);
    } else {
        setLoadMoreButtonState(true);
    }

    // Buat AbortController baru untuk request ini
    appState.activeAbortController = new AbortController();
    const signal = appState.activeAbortController.signal;

    try {
        if (mediaType === 'anime') {
            await fetchAnimeSource(false, null, query, aura, appState.currentPage, appState.currentOffset, isLoadMore, signal);
        } else if (mediaType === 'manga') {
            await fetchMangaSource(false, null, query, aura, appState.currentPage, appState.currentOffset, isLoadMore, signal);
        } else if (mediaType === 'drama') {
            await fetchDramaSource(false, query, aura, signal);
        }

        // Cek race condition: Jika ada request baru yang masuk setelah request ini, buang respons usang
        if (requestId !== appState.activeRequestId || mediaType !== currentMedia) {
            return;
        }

        if (!isLoadMore) {
            hideLoading();
        } else {
            setLoadMoreButtonState(false);
        }

        applyFiltersAndRender();

    } catch (error) {
        if (error.name === 'AbortError') {
            return; // Permintaan dibatalkan secara normal
        }

        if (requestId !== appState.activeRequestId || mediaType !== currentMedia) {
            return;
        }

        if (isLoadMore) {
            setLoadMoreButtonState(false);
            showToastNotification(`Gagal memuat halaman berikutnya: ${error.message}`);
        } else {
            console.error(`Search Error [${mediaType}]:`, error);
            showError(error.message, mediaType);
        }
    }
}

/**
 * Mengatur tampilan tombol "Load More" saat memuat data halaman berikutnya
 */
function setLoadMoreButtonState(isLoading) {
    appState.isLoadingMore = isLoading;
    if (isLoading) {
        loadMoreBtn.disabled = true;
        loadMoreSpinner.classList.remove('hidden');
        loadMoreIcon.classList.add('hidden');
        loadMoreLabel.textContent = 'Memuat Halaman Berikutnya...';
    } else {
        loadMoreBtn.disabled = false;
        loadMoreSpinner.classList.add('hidden');
        loadMoreIcon.classList.remove('hidden');
        loadMoreLabel.textContent = 'Muat Lebih Banyak';
    }
}

/**
 * Handler input event dengan Debounce 500ms dan pembatalan request lama.
 */
function handleSearchInput(event) {
    const rawValue = event.target.value;
    const trimmed = rawValue.trim();
    appState.currentSearchQuery = trimmed;
    currentSearchQuery = trimmed;

    if (rawValue.length > 0) {
        clearSearchBtn.classList.remove('hidden');
    } else {
        clearSearchBtn.classList.add('hidden');
    }

    // Batalkan timer debounce yang sedang berjalan
    if (appState.searchDebounceTimer) {
        clearTimeout(appState.searchDebounceTimer);
    }

    // Batalkan request fetch yang sedang aktif di jaringan
    if (appState.activeAbortController) {
        try {
            appState.activeAbortController.abort();
        } catch (_) {}
    }

    // Reset pagination
    appState.currentPage = 1;
    appState.currentOffset = 0;

    // Jika input hanya spasi dan kosong, kembalikan ke discovery mode atau filter Aura yang aktif
    if (!trimmed) {
        appState.searchDebounceTimer = setTimeout(async () => {
            await executeGlobalSearchOrAura(false);
        }, 150);
        return;
    }

    // Jalankan debounce 500ms untuk mengirim pencarian ke API
    appState.searchDebounceTimer = setTimeout(async () => {
        await executeGlobalSearchOrAura(false);
    }, 500);
}


// ============================================================
// 8. FILTERING LOGIC (RUBRIK 4: SEARCH REAL-TIME & AURA)
// ============================================================

/**
 * Filter Aura-Based Discovery berdasarkan media yang aktif dan kategori yang dipilih.
 *
 * @param {Object} item - Objek anime, manga, atau drama
 * @param {string} auraCategory - Kategori aura yang aktif
 * @param {string} mediaType - 'anime' | 'manga' | 'drama'
 * @returns {boolean} - Apakah item cocok dengan filter aura
 */
function matchesAuraFilter(item, auraCategory, mediaType = currentMedia) {
    if (auraCategory === 'all') return true;

    // Ambil daftar genre dalam huruf kecil
    const genreNames = Array.isArray(item.genres)
        ? item.genres.map(g => (g.name || '').toLowerCase())
        : [];

    if (mediaType === 'anime') {
        switch (auraCategory) {
            case 'high-energy':
                return genreNames.includes('action') || genreNames.includes('adventure') || genreNames.includes('sports');
            case 'melancholy':
                return genreNames.includes('drama') || genreNames.includes('romance');
            case 'binge-mode':
                const isFinished = (item.status || '').toLowerCase().includes('finished');
                const hasMax24Eps = typeof item.episodes === 'number' && item.episodes > 0 && item.episodes <= 24;
                return isFinished && hasMax24Eps;
            default:
                return true;
        }
    } else if (mediaType === 'manga') {
        switch (auraCategory) {
            case 'action-adventure':
                return genreNames.includes('action') || genreNames.includes('adventure') || genreNames.includes('fantasy') || genreNames.includes('supernatural');
            case 'romance-drama':
                return genreNames.includes('romance') || genreNames.includes('drama') || genreNames.includes('comedy') || genreNames.includes('slice of life') || genreNames.includes('shoujo ai');
            case 'completed':
                return (item.status || '').toLowerCase().includes('finished');
            default:
                return true;
        }
    } else if (mediaType === 'drama') {
        switch (auraCategory) {
            case 'action':
                return genreNames.includes('action') || genreNames.includes('thriller') || genreNames.includes('crime') || genreNames.includes('mystery') || genreNames.includes('horror');
            case 'romance':
                return genreNames.includes('romance') || genreNames.includes('comedy');
            case 'finished':
                return (item.status || '').toLowerCase().includes('ended') || (item.status || '').toLowerCase().includes('finished');
            default:
                return true;
        }
    }

    return true;
}

/**
 * Filter pencarian lokal sebagai lapisan pelindung sanitasi judul.
 *
 * @param {Object} item - Objek media
 * @param {string} query - Kata kunci pencarian
 * @param {string} mediaType - 'anime' | 'manga' | 'drama'
 * @returns {boolean} - Apakah judul cocok dengan query
 */
function matchesSearchQuery(item, query, mediaType = currentMedia) {
    if (!query) return true;

    const normalizedQuery = query.toLowerCase().trim();

    if (mediaType === 'anime' || mediaType === 'manga') {
        const title = (item.title || '').toLowerCase();
        const titleEnglish = (item.title_english || '').toLowerCase();
        const titleJapanese = (item.title_japanese || '').toLowerCase();
        return title.includes(normalizedQuery) || titleEnglish.includes(normalizedQuery) || titleJapanese.includes(normalizedQuery);
    } else if (mediaType === 'drama') {
        const title = (item.title || item.name || '').toLowerCase();
        const originalTitle = (item.original_title || '').toLowerCase();
        const country = (item.country || '').toLowerCase();
        const network = (item.network || '').toLowerCase();
        return title.includes(normalizedQuery) || originalTitle.includes(normalizedQuery) || country.includes(normalizedQuery) || network.includes(normalizedQuery);
    }

    return true;
}


// ============================================================
// 9. RENDERING DATA & ARRAY METHODS (RUBRIK 5: map, filter, join)
// ============================================================

/**
 * Merender daftar card media ke dalam DOM animeGrid serta mengatur tombol Pagination Load More.
 */
function applyFiltersAndRender() {
    const rawList = mediaStore[currentMedia].list || [];

    // RUBRIK 5: Menggunakan method .filter() untuk menyaring data
    const filteredList = rawList.filter(item => {
        const matchesAura = matchesAuraFilter(item, currentAura, currentMedia);
        const matchesSearch = matchesSearchQuery(item, currentSearchQuery, currentMedia);
        return matchesAura && matchesSearch;
    });

    // Perbarui counter hasil di UI
    updateResultsCount(filteredList.length);

    // Tampilkan pesan kosong jika tidak ada hasil yang cocok
    if (filteredList.length === 0) {
        animeGrid.innerHTML = '';
        const mediaLabel = currentMedia === 'anime' ? 'Anime' : currentMedia === 'manga' ? 'Manga' : 'Drama Asia';
        emptyTitle.textContent = `${mediaLabel} tidak ditemukan`;
        
        if (currentSearchQuery) {
            emptyDescription.textContent = `Tidak ada ${currentMedia} dari database API yang sesuai dengan kata kunci "${escapeHtml(currentSearchQuery)}" dan filter yang aktif. Silakan coba judul lain.`;
        } else {
            emptyDescription.textContent = `Tidak ada ${currentMedia} yang sesuai dengan kategori yang aktif. Silakan pilih kategori lain.`;
        }

        emptyState.classList.remove('hidden');
        paginationContainer.classList.add('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    // RUBRIK 5: Menggunakan .map() dan Template Literal (``) untuk merender card responsif
    const cardHtmlArray = filteredList.map(item => {
        const posterUrl = item.images?.webp?.large_image_url || 
                          item.images?.jpg?.large_image_url || 
                          item.image || 
                          PLACEHOLDER_IMAGE;

        const displayTitle = escapeHtml(item.title || item.name || 'Judul Tidak Tersedia');

        const scoreDisplay = typeof item.score === 'number' && item.score > 0
            ? `★ ${item.score.toFixed(1)}`
            : '★ N/A';

        let badgeTopLeft = '';
        let subtitleText = '';

        if (currentMedia === 'anime') {
            badgeTopLeft = item.episodes ? `${item.episodes} Ep` : (item.status || 'Ongoing');
            subtitleText = escapeHtml(item.type || 'Anime TV');
        } else if (currentMedia === 'manga') {
            badgeTopLeft = item.chapters ? `${item.chapters} Ch` : (item.status || 'Publishing');
            subtitleText = escapeHtml(`${item.type || 'Manga'} • ${item.status || 'Ongoing'}`);
        } else if (currentMedia === 'drama') {
            badgeTopLeft = `${item.countryFlag || '🌏'} ${item.country || 'Asia'}`;
            subtitleText = escapeHtml(`${item.network || 'Streaming'} • ${item.status || 'Series'}`);
        }

        // Genre tags (ambil maksimal 2 genre utama)
        const genreBadges = Array.isArray(item.genres) && item.genres.length > 0
            ? item.genres.slice(0, 2).map(g => `<span class="px-2 py-0.5 bg-gray-700/80 rounded-md text-xs text-gray-300 font-medium">${escapeHtml(g.name)}</span>`).join(' ')
            : '<span class="px-2 py-0.5 bg-gray-700/80 rounded-md text-xs text-gray-400">General</span>';

        // Template Literal untuk Card Media
        return `
            <article class="bg-gray-800 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition duration-300 transform hover:-translate-y-2 border border-gray-700 flex flex-col justify-between group">
                <!-- Poster Image Container -->
                <div class="relative overflow-hidden aspect-[3/4] bg-gray-900">
                    <img 
                        src="${posterUrl}" 
                        alt="${displayTitle}" 
                        loading="lazy"
                        class="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                        onerror="this.src='${PLACEHOLDER_IMAGE}'"
                    >
                    <!-- Floating Score Badge -->
                    <div class="absolute top-3 right-3 bg-gray-900/90 backdrop-blur-md px-2.5 py-1 rounded-lg text-amber-400 font-bold text-xs border border-amber-500/30 shadow flex items-center gap-1">
                        ${scoreDisplay}
                    </div>
                    <!-- Media Specific Badge -->
                    <div class="absolute bottom-3 left-3 bg-blue-600/90 backdrop-blur-md text-white text-xs font-semibold px-2.5 py-1 rounded-lg shadow">
                        ${badgeTopLeft}
                    </div>
                </div>

                <!-- Card Content -->
                <div class="p-5 flex flex-col justify-between flex-grow">
                    <div>
                        <!-- Genre Tags -->
                        <div class="flex flex-wrap gap-1.5 mb-2.5">
                            ${genreBadges}
                        </div>
                        
                        <!-- Title with Safe Escaping & Line Clamp -->
                        <h3 class="font-bold text-white text-base line-clamp-2 leading-snug group-hover:text-blue-400 transition" title="${displayTitle}">
                            ${displayTitle}
                        </h3>
                    </div>

                    <!-- Card Actions -->
                    <div class="mt-4 pt-3 border-t border-gray-700/70 flex items-center justify-between">
                        <span class="text-xs text-gray-400 truncate max-w-[130px]">${subtitleText}</span>
                        <button 
                            type="button" 
                            class="btn-detail bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition duration-200 transform hover:scale-105 shadow flex items-center gap-1.5 cursor-pointer"
                            data-id="${item.id}"
                            data-media="${currentMedia}"
                        >
                            <span>Detail</span>
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                </div>
            </article>
        `;
    });

    // RUBRIK 5: Menggunakan method .join('') untuk menyatukan seluruh elemen array card menjadi string HTML
    animeGrid.innerHTML = cardHtmlArray.join('');

    // Perbarui Tampilan Tombol Pagination Load More
    updatePaginationUI(filteredList.length);
}

/**
 * Memperbarui tampilan tombol "Load More" dan status pagination di bawah grid
 */
function updatePaginationUI(displayedCount) {
    if (!paginationContainer) return;

    const isOffline = mediaStore[currentMedia].sourceType === 'fallback';

    // TVmaze Search API dan Offline Fallback tidak memiliki pagination server-side
    if (isOffline || currentMedia === 'drama') {
        paginationContainer.classList.add('hidden');
        return;
    }

    if (appState.hasNextPage) {
        paginationContainer.classList.remove('hidden');
        loadMoreBtn.classList.remove('hidden');
        paginationInfo.textContent = `Menampilkan ${displayedCount} ${currentMedia} • Klik untuk memuat halaman berikutnya langsung dari API`;
    } else {
        // Jika tidak ada halaman berikutnya
        if (displayedCount > 0) {
            paginationContainer.classList.remove('hidden');
            loadMoreBtn.classList.add('hidden');
            paginationInfo.textContent = `✨ Seluruh hasil (${displayedCount} ${currentMedia}) telah selesai dimuat.`;
        } else {
            paginationContainer.classList.add('hidden');
        }
    }
}


// ============================================================
// 10. MODAL DETAIL SPESIFIK (RUBRIK 2: DATA ASLI SETIAP MEDIA)
// ============================================================

/**
 * Menampilkan popup modal dengan detail lengkap data asli berdasarkan jenis media.
 *
 * @param {string} mediaType - 'anime' | 'manga' | 'drama'
 * @param {number|string} id - ID item media
 */
function openMediaDetailModal(mediaType, id) {
    const list = mediaStore[mediaType].list || [];
    const item = list.find(x => String(x.id) === String(id) || String(x.mal_id) === String(id));
    if (!item) return;

    const posterUrl = item.images?.webp?.large_image_url || 
                      item.images?.jpg?.large_image_url || 
                      item.image || 
                      PLACEHOLDER_IMAGE;

    const displayTitle = escapeHtml(item.title || item.name || 'Detail Media');
    modalTitle.textContent = displayTitle;

    const genresList = Array.isArray(item.genres) && item.genres.length > 0
        ? item.genres.map(g => `<span class="px-2.5 py-1 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-lg text-xs font-medium">${escapeHtml(g.name)}</span>`).join(' ')
        : '<span class="text-gray-400 text-xs">-</span>';

    const synopsisText = escapeHtml(item.synopsis || item.summary || 'Belum ada sinopsis resmi.').replace(/\n/g, '<br>');

    let specificGridHtml = '';

    if (mediaType === 'anime') {
        const studioName = escapeHtml(Array.isArray(item.studios) && item.studios.length > 0 ? item.studios.map(s => s.name).join(', ') : 'Studio Animasi');
        specificGridHtml = `
            <div>
                <span class="text-gray-400 block">Tipe Media:</span>
                <span class="text-white font-semibold">${escapeHtml(item.type || 'TV Series')}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Total Episode:</span>
                <span class="text-white font-semibold">${item.episodes ? item.episodes + ' Episode' : 'Ongoing'}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Status Penayangan:</span>
                <span class="text-white font-semibold">${escapeHtml(item.status || '-')}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Studio:</span>
                <span class="text-white font-semibold">${studioName}</span>
            </div>
        `;
    } else if (mediaType === 'manga') {
        const serialization = escapeHtml(item.serialization || 'Digital Serialization');
        specificGridHtml = `
            <div>
                <span class="text-gray-400 block">Format:</span>
                <span class="text-white font-semibold">${escapeHtml(item.type || 'Manga')}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Jumlah Chapter:</span>
                <span class="text-white font-semibold">${item.chapters ? item.chapters + ' Chapter' : 'Ongoing'}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Status Publikasi:</span>
                <span class="text-white font-semibold">${escapeHtml(item.status || '-')}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Serialisasi / Penerbit:</span>
                <span class="text-white font-semibold">${serialization}</span>
            </div>
        `;
    } else if (mediaType === 'drama') {
        specificGridHtml = `
            <div>
                <span class="text-gray-400 block">Negara Asal:</span>
                <span class="text-white font-semibold">${item.countryFlag || '🌏'} ${escapeHtml(item.country || 'Asia')} (${escapeHtml(item.language || 'Asian')})</span>
            </div>
            <div>
                <span class="text-gray-400 block">Jaringan / Platform:</span>
                <span class="text-white font-semibold">${escapeHtml(item.network || 'Streaming')}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Status Tayang:</span>
                <span class="text-white font-semibold">${escapeHtml(item.status || '-')}</span>
            </div>
            <div>
                <span class="text-gray-400 block">Tanggal Rilis:</span>
                <span class="text-white font-semibold">${escapeHtml(item.premiered || 'N/A')}</span>
            </div>
        `;
    }

    // Atribusi lisensi resmi TVmaze untuk serial Drama Asia
    const tvmazeAttribution = mediaType === 'drama' ? `
        <div class="mt-4 p-3 rounded-xl bg-purple-950/40 border border-purple-800/50 text-xs text-purple-300 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span class="flex items-center gap-1.5">
                <span>ℹ️</span> Data serial drama disediakan oleh 
                <a href="${escapeHtml(item.officialSite || item.tvmaze_url)}" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-purple-200 hover:text-white">TVmaze REST API</a>
            </span>
            <span class="text-gray-400">Atribusi Lisensi Resmi</span>
        </div>
    ` : '';

    modalBody.innerHTML = `
        <div class="flex flex-col sm:flex-row gap-6">
            <div class="w-full sm:w-48 flex-shrink-0">
                <img src="${posterUrl}" alt="${displayTitle}" class="w-full rounded-xl shadow-lg border border-gray-700 object-cover" onerror="this.src='${PLACEHOLDER_IMAGE}'">
                <div class="mt-3 text-center">
                    <span class="inline-block bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-bold">
                        Skor: ${item.score ? item.score : 'N/A'} ★
                    </span>
                </div>
            </div>
            <div class="flex-grow space-y-4 text-sm text-gray-300">
                <div>
                    <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Judul Resmi</h4>
                    <p class="text-white font-medium">${displayTitle}</p>
                </div>
                <div class="grid grid-cols-2 gap-3 text-xs bg-gray-900/60 p-3 rounded-xl border border-gray-700/60">
                    ${specificGridHtml}
                </div>
                <div>
                    <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Genre</h4>
                    <div class="flex flex-wrap gap-1.5">
                        ${genresList}
                    </div>
                </div>
                <div>
                    <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Sinopsis & Ringkasan Cerita</h4>
                    <p class="text-gray-300 text-xs sm:text-sm leading-relaxed max-h-48 overflow-y-auto pr-2">
                        ${synopsisText}
                    </p>
                </div>
                ${tvmazeAttribution}
            </div>
        </div>
    `;

    animeModal.classList.remove('hidden');
    setTimeout(() => {
        modalContainer.classList.remove('scale-95', 'opacity-0');
        modalContainer.classList.add('scale-100', 'opacity-100');
    }, 10);
}

/**
 * Menutup popup modal detail.
 */
function closeDetailModal() {
    document.body.style.overflow = '';
    modalContainer.classList.remove('scale-100', 'opacity-100');
    modalContainer.classList.add('scale-95', 'opacity-0');
    setTimeout(() => {
        animeModal.classList.add('hidden');
        document.body.style.overflow = '';
    }, 200);
}


// ============================================================
// 11. MEDIA TAB & AURA BUTTONS (RUBRIK 1 & RUBRIK 2)
// ============================================================

/**
 * Berpindah tab media (Anime, Manga, Drama Asia) tanpa me-reload halaman.
 *
 * @param {string} targetMedia - 'anime' | 'manga' | 'drama'
 */
function switchMediaTab(targetMedia) {
    if (currentMedia === targetMedia && mediaStore[targetMedia].isLoaded && !appState.currentSearchQuery) return;

    // Batalkan debounce dan request fetch yang sedang berjalan
    if (appState.searchDebounceTimer) clearTimeout(appState.searchDebounceTimer);
    if (appState.activeAbortController) {
        try { appState.activeAbortController.abort(); } catch (_) {}
    }

    currentMedia = targetMedia;
    appState.currentMedia = targetMedia;

    // Perbarui tab tombol navigasi
    mediaTabButtons.forEach(btn => {
        const media = btn.getAttribute('data-media');
        if (media === targetMedia) {
            btn.className = 'media-tab px-5 py-2.5 rounded-xl font-bold text-sm transition duration-200 flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 ring-2 ring-blue-400';
        } else {
            btn.className = 'media-tab px-5 py-2.5 rounded-xl font-bold text-sm transition duration-200 flex items-center gap-2 text-gray-400 hover:text-white hover:bg-gray-700/60';
        }
    });

    // Reset pencarian dan Aura ke 'all'
    searchInput.value = '';
    currentSearchQuery = '';
    appState.currentSearchQuery = '';
    clearSearchBtn.classList.add('hidden');
    currentAura = 'all';
    appState.currentAura = 'all';
    appState.currentPage = 1;
    appState.currentOffset = 0;
    appState.hasNextPage = false;

    // Perbarui placeholder search input
    if (targetMedia === 'anime') {
        searchInput.placeholder = 'Ketik judul anime untuk pencarian real-time (contoh: Jujutsu, One Piece, Violet, Bocchi)...';
    } else if (targetMedia === 'manga') {
        searchInput.placeholder = 'Ketik judul manga untuk pencarian real-time (contoh: Berserk, Solo Leveling, Kusuriya)...';
    } else if (targetMedia === 'drama') {
        searchInput.placeholder = 'Ketik judul drama Asia untuk pencarian real-time (contoh: Squid Game, Crash Landing, The Glory)...';
    }

    // Render tombol Aura yang sesuai untuk media ini
    renderAuraButtons(targetMedia);

    // Ambil data media
    if (mediaStore[targetMedia].discoveryList.length > 0) {
        mediaStore[targetMedia].list = [...mediaStore[targetMedia].discoveryList];
        updateDataSourceBadge(mediaStore[targetMedia].sourceType, targetMedia);
        applyFiltersAndRender();
    } else {
        fetchMediaData(targetMedia, false);
    }
}

/**
 * Merender daftar tombol kategori Aura Discovery yang sesuai dengan media yang aktif.
 *
 * @param {string} mediaType - 'anime' | 'manga' | 'drama'
 */
function renderAuraButtons(mediaType) {
    const config = AURA_CONFIG[mediaType] || AURA_CONFIG.anime;

    auraFiltersContainer.innerHTML = config.map(aura => {
        const isActive = aura.id === currentAura;
        const btnClass = isActive
            ? 'aura-btn px-4 py-2 rounded-xl text-sm font-semibold transition duration-200 bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/20 ring-2 ring-blue-400 flex items-center gap-1.5 cursor-pointer'
            : 'aura-btn px-4 py-2 rounded-xl text-sm font-semibold transition duration-200 bg-gray-700/80 hover:bg-gray-700 text-gray-300 hover:text-white border border-gray-600 flex items-center gap-1.5 cursor-pointer';

        const descSpan = aura.desc ? `<span class="text-xs text-gray-400 font-normal hidden lg:inline">${escapeHtml(aura.desc)}</span>` : '';

        return `
            <button 
                type="button" 
                data-aura="${aura.id}" 
                class="${btnClass}"
            >
                ${escapeHtml(aura.label)}${descSpan ? ` ${descSpan}` : ''}
            </button>
        `;
    }).join('');
}


// ============================================================
// 12. EVENT HANDLING (RUBRIK 1)
// ============================================================

/**
 * Inisialisasi seluruh event listener pada halaman The Vibe Grid
 */
function initEventListeners() {

    // 1. EVENT "click" pada Tab Navigasi Pilihan Media (Anime, Manga, Drama Asia)
    mediaTabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const selectedMedia = button.getAttribute('data-media');
            switchMediaTab(selectedMedia);
        });
    });

    // 2. EVENT "input" pada input search dengan Debounce 500ms (Rubrik 1 & Rubrik 4: Global Search)
    searchInput.addEventListener('input', handleSearchInput);

    // Tombol Clear Search
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        appState.currentSearchQuery = '';
        clearSearchBtn.classList.add('hidden');
        searchInput.focus();

        if (appState.searchDebounceTimer) clearTimeout(appState.searchDebounceTimer);
        if (appState.activeAbortController) {
            try { appState.activeAbortController.abort(); } catch (_) {}
        }

        appState.currentPage = 1;
        appState.currentOffset = 0;

        if (currentAura === 'all' && mediaStore[currentMedia].discoveryList.length > 0) {
            mediaStore[currentMedia].list = [...mediaStore[currentMedia].discoveryList];
            applyFiltersAndRender();
        } else {
            executeGlobalSearchOrAura(false);
        }
    });

    // 3. EVENT "click" pada tombol kategori Aura Discovery (Rubrik 1 & Rubrik 4)
    auraFiltersContainer.addEventListener('click', async (event) => {
        const auraBtn = event.target.closest('.aura-btn');
        if (!auraBtn) return;

        const selectedAura = auraBtn.getAttribute('data-aura');
        if (currentAura === selectedAura) return;

        currentAura = selectedAura;
        appState.currentAura = selectedAura;

        // Perbarui styling tombol aktif
        const allAuraBtns = auraFiltersContainer.querySelectorAll('.aura-btn');
        allAuraBtns.forEach(btn => {
            btn.className = 'aura-btn px-4 py-2 rounded-xl text-sm font-semibold transition duration-200 bg-gray-700/80 hover:bg-gray-700 text-gray-300 hover:text-white border border-gray-600 flex items-center gap-1.5 cursor-pointer';
        });
        auraBtn.className = 'aura-btn px-4 py-2 rounded-xl text-sm font-semibold transition duration-200 bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/20 ring-2 ring-blue-400 flex items-center gap-1.5 cursor-pointer';

        // Reset pagination untuk filter kategori baru
        appState.currentPage = 1;
        appState.currentOffset = 0;

        if (appState.searchDebounceTimer) clearTimeout(appState.searchDebounceTimer);
        if (appState.activeAbortController) {
            try { appState.activeAbortController.abort(); } catch (_) {}
        }

        await executeGlobalSearchOrAura(false);
    });

    // 4. EVENT "click" pada Tombol Pagination "Load More" (Rubrik 1 & Rubrik 2: Pagination API)
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', async () => {
            if (appState.isLoadingMore || !appState.hasNextPage) return;

            appState.currentPage += 1;
            appState.currentOffset += (mediaStore[currentMedia].sourceType === 'jikan' ? PAGE_SIZE_JIKAN : PAGE_SIZE_KITSU);

            await executeGlobalSearchOrAura(true);
        });
    }

    // 5. EVENT "click" pada tombol Retry saat Error State (Rubrik 1 & 3)
    retryBtn.addEventListener('click', () => {
        console.log(`Mengulang request untuk ${currentMedia}...`);
        executeGlobalSearchOrAura(false);
    });

    // 6. EVENT "click" pada tombol Fallback Data Cadangan Offline
    fallbackBtn.addEventListener('click', () => {
        console.log(`Memuat offline fallback untuk ${currentMedia}...`);
        fetchMediaData(currentMedia, true);
    });

    // 7. EVENT "click" pada tombol Simulasi Error (Rubrik 3: Pengujian demo praktikum yang aman)
    simulateErrorBtn.addEventListener('click', () => {
        isErrorSimulationActive = true;
        fetchMediaData(currentMedia, false);
    });

    // 8. EVENT "click" pada tombol Refresh Toolbar
    refreshBtn.addEventListener('click', () => {
        executeGlobalSearchOrAura(false);
    });

    // 9. EVENT "click" pada tombol Ganti API (Kitsu vs Jikan)
    if (switchApiBtn) {
        switchApiBtn.addEventListener('click', async () => {
            const currentSource = mediaStore[currentMedia].sourceType;

            if (currentMedia === 'anime' || currentMedia === 'manga') {
                const nextSource = currentSource === 'kitsu' ? 'jikan' : 'kitsu';
                showToastNotification(`Beralih ke ${currentMedia.toUpperCase()} API: ${nextSource.toUpperCase()}...`);
                mediaStore[currentMedia].sourceType = nextSource;
                updateDataSourceBadge(nextSource, currentMedia);

                appState.currentPage = 1;
                appState.currentOffset = 0;
                await executeGlobalSearchOrAura(false);
            } else if (currentMedia === 'drama') {
                showToastNotification('Memuat ulang Drama Asia dari TVmaze REST API Live...');
                await executeGlobalSearchOrAura(false);
            }
        });
    }

    // 10. EVENT "click" pada tombol Reset Filters di Empty State
    resetFiltersBtn.addEventListener('click', () => {
        resetAllFilters();
    });

    // 11. EVENT "click" pada Grid Card untuk Membuka Modal Detail (Event Delegation)
    animeGrid.addEventListener('click', (event) => {
        const detailButton = event.target.closest('.btn-detail');
        if (detailButton) {
            const id = detailButton.getAttribute('data-id');
            const media = detailButton.getAttribute('data-media') || currentMedia;
            openMediaDetailModal(media, id);
        }
    });

    // 12. EVENT "click" untuk Menutup Modal Detail
    modalCloseBtn.addEventListener('click', closeDetailModal);
    modalCloseFooterBtn.addEventListener('click', closeDetailModal);
    animeModal.addEventListener('click', (event) => {
        if (event.target === animeModal) {
            closeDetailModal();
        }
    });

    // 13. EVENT "keydown" Escape untuk Menutup Modal
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !animeModal.classList.contains('hidden')) {
            closeDetailModal();
        }
    });

    // 14. EVENT "click" pada Hamburger Menu Mobile
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });
    }
}


// ============================================================
// 13. UI HELPER & STATE DISPLAY FUNCTIONS
// ============================================================

/**
 * Menampilkan loading state dengan teks yang sesuai dengan jenis media yang sedang dimuat.
 */
function showLoading(mediaType = currentMedia) {
    loadingState.classList.remove('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
    animeGrid.innerHTML = '';
    resultsCount.textContent = 'Menghubungi REST API...';
    if (paginationContainer) paginationContainer.classList.add('hidden');

    const mediaNames = { anime: 'Anime', manga: 'Manga', drama: 'Drama Asia' };
    const apiNames = {
        anime: mediaStore.anime.sourceType === 'jikan' ? 'Jikan Anime API v4' : 'Kitsu Anime REST API',
        manga: mediaStore.manga.sourceType === 'jikan' ? 'Jikan Manga API v4' : 'Kitsu Manga REST API',
        drama: 'TVmaze REST API'
    };

    if (loadingTitle) {
        loadingTitle.textContent = `Memuat Data ${mediaNames[mediaType] || 'Media'}...`;
    }
    if (loadingDescription) {
        loadingDescription.textContent = `Mengambil koleksi ${mediaNames[mediaType] || 'media'} dari ${apiNames[mediaType] || 'REST API'} secara asynchronous.`;
    }
}

/**
 * Menyembunyikan loading state
 */
function hideLoading() {
    loadingState.classList.add('hidden');
}

/**
 * Menampilkan pesan error dan menyediakan tombol Coba Lagi (Retry).
 */
function showError(message, mediaType = currentMedia) {
    loadingState.classList.add('hidden');
    emptyState.classList.add('hidden');
    animeGrid.innerHTML = '';
    if (paginationContainer) paginationContainer.classList.add('hidden');

    const mediaNames = { anime: 'Anime', manga: 'Manga', drama: 'Drama Asia' };
    if (errorTitle) {
        errorTitle.textContent = `Gagal Memuat Data ${mediaNames[mediaType] || 'Media'}`;
    }
    if (errorMessageEl) {
        errorMessageEl.textContent = message;
    }
    if (fallbackBtnLabel) {
        fallbackBtnLabel.textContent = `Gunakan Data Cadangan ${mediaNames[mediaType] || 'Offline'} (Fallback)`;
    }

    errorState.classList.remove('hidden');
    resultsCount.textContent = 'Gagal memuat';
}

/**
 * Memperbarui counter hasil yang ditemukan
 */
function updateResultsCount(count) {
    const mediaLabels = { anime: 'anime', manga: 'manga', drama: 'drama' };
    const currentAuraObj = (AURA_CONFIG[currentMedia] || []).find(a => a.id === currentAura);
    const auraLabel = currentAuraObj ? currentAuraObj.label : 'Semua';

    if (currentSearchQuery) {
        resultsCount.textContent = `Menampilkan ${count} ${mediaLabels[currentMedia] || 'item'} untuk "${currentSearchQuery}" (${auraLabel})`;
    } else {
        resultsCount.textContent = `Menampilkan ${count} ${mediaLabels[currentMedia] || 'item'} (${auraLabel})`;
    }
}

/**
 * Memperbarui status badge sumber data di toolbar dan banner atas
 */
function updateDataSourceBadge(type, mediaType = currentMedia) {
    const isOffline = type === 'fallback';

    if (isOffline) {
        // Badge Offline Fallback jelas berwarna Amber/Kuning (Bukan API Live)
        dataSourceBadge.className = 'px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium flex items-center gap-1.5';
        dataSourceBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span> 🟡 Data Cadangan Offline';

        if (apiTitleBadge) {
            apiTitleBadge.textContent = `Digital Discovery Engine • ${mediaType.toUpperCase()} Data Cadangan (Offline Fallback)`;
        }
        if (switchApiLabel) {
            switchApiLabel.textContent = 'Muat API Live';
        }
    } else {
        // Badge API Live berwarna Hijau Emerald dengan animasi ping
        dataSourceBadge.className = 'px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium flex items-center gap-1.5';

        let apiName = 'Live API';
        if (mediaType === 'anime') {
            apiName = type === 'jikan' ? 'Jikan Anime API v4 Live' : 'Kitsu Anime REST API Live';
            if (switchApiLabel) switchApiLabel.textContent = type === 'jikan' ? 'Pakai Kitsu API' : 'Coba Jikan API';
        } else if (mediaType === 'manga') {
            apiName = type === 'jikan' ? 'Jikan Manga API v4 Live' : 'Kitsu Manga REST API Live';
            if (switchApiLabel) switchApiLabel.textContent = type === 'jikan' ? 'Pakai Kitsu Manga' : 'Coba Jikan Manga';
        } else if (mediaType === 'drama') {
            apiName = 'TVmaze REST API Live';
            if (switchApiLabel) switchApiLabel.textContent = 'Refresh TVmaze';
        }

        dataSourceBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span> 🟢 ${apiName}`;

        if (apiTitleBadge) {
            apiTitleBadge.textContent = `Digital Discovery Engine • ${apiName}`;
        }
    }
}

/**
 * Reset seluruh filter dan pencarian ke kondisi default
 */
function resetAllFilters() {
    searchInput.value = '';
    currentSearchQuery = '';
    appState.currentSearchQuery = '';
    clearSearchBtn.classList.add('hidden');
    currentAura = 'all';
    appState.currentAura = 'all';
    appState.currentPage = 1;
    appState.currentOffset = 0;

    renderAuraButtons(currentMedia);
    executeGlobalSearchOrAura(false);
}

/**
 * Menampilkan toast notifikasi singkat di pojok kanan bawah
 */
function showToastNotification(message, duration = 4000) {
    let toast = document.getElementById('toast-notification');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast-notification';
        toast.className = 'fixed bottom-6 right-6 z-50 bg-gray-800/95 border border-blue-500/50 text-white text-xs sm:text-sm px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 transition-all duration-300 max-w-md';
        document.body.appendChild(toast);
    }
    toast.innerHTML = `
        <span class="text-base">ℹ️</span>
        <span class="flex-grow text-gray-200">${escapeHtml(message)}</span>
    `;
    toast.classList.remove('hidden', 'opacity-0', 'translate-y-4');
    toast.classList.add('opacity-100', 'translate-y-0');

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-4');
        setTimeout(() => toast.classList.add('hidden'), 300);
    }, duration);
}


// ============================================================
// 14. INITIALIZATION ON PAGE LOAD
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    // 1. Periksa URL Query Parameter untuk membuka tab spesifik langsung (misal: ?media=manga atau ?media=drama)
    const urlParams = new URLSearchParams(window.location.search);
    const mediaParam = urlParams.get('media');
    if (mediaParam && ['anime', 'manga', 'drama'].includes(mediaParam.toLowerCase())) {
        currentMedia = mediaParam.toLowerCase();
        appState.currentMedia = currentMedia;
    }

    // 2. Render tombol kategori Aura awal
    renderAuraButtons(currentMedia);

    // 3. Daftarkan seluruh event listener (Rubrik 1)
    initEventListeners();

    // 4. Sinkronkan tampilan tab awal
    mediaTabButtons.forEach(btn => {
        const media = btn.getAttribute('data-media');
        if (media === currentMedia) {
            btn.className = 'media-tab px-5 py-2.5 rounded-xl font-bold text-sm transition duration-200 flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/25 ring-2 ring-blue-400';
        } else {
            btn.className = 'media-tab px-5 py-2.5 rounded-xl font-bold text-sm transition duration-200 flex items-center gap-2 text-gray-400 hover:text-white hover:bg-gray-700/60';
        }
    });

    // 5. Jalankan fetch media data pertama kali
    fetchMediaData(currentMedia, false);
});

/**
 * FlipPlay - Main Landing Page Controller
 * Mengintegrasikan Hero Slider, Trending Showcase, dan The Vibe Grid Langsung di Beranda
 */

// Dataset Khusus Hero Spotlight & Trending Showcase (URL Gambar Terverifikasi HTTP 200 OK)
const HERO_SLIDES_DATA = [
    {
        title: "Shingeki no Kyojin (Attack on Titan)",
        originalTitle: "進撃の巨人",
        category: "Anime",
        score: 9.0,
        status: "Tamat",
        year: 2013,
        meta: "Wit Studio / MAPPA • Action, Fantasy",
        poster: "https://cdn.myanimelist.net/images/anime/10/47347.jpg",
        synopsis: "Umat manusia hidup di dalam dinding raksasa untuk berlindung dari monster Titan pemakan manusia. Ketika dinding Maria tertembus, Eren Yeager bersumpah membasmi seluruh Titan demi membebaskan umat manusia.",
        apiSource: "Kitsu & Jikan REST API",
        genres: ["Action", "Award Winning", "Drama", "Fantasy", "Suspense"]
    },
    {
        title: "Queen of Tears (눈물의 여왕)",
        originalTitle: "Queen of Tears",
        category: "Drama Asia",
        score: 8.3,
        status: "Tamat",
        year: 2024,
        meta: "tvN / Netflix • 16 Episode",
        poster: "https://static.tvmaze.com/uploads/images/medium_portrait/507/1269260.jpg",
        synopsis: "Kisah cinta penuh liku antara ratu pusat perbelanjaan konglomerat dan pengacara desa yang pintar ketika harus menghadapi krisis pernikahan yang secara ajaib memicu kembali rasa cinta mereka.",
        apiSource: "TVmaze REST API",
        genres: ["Drama", "Romance", "Comedy"]
    },
    {
        title: "The Greatest Estate Developer",
        originalTitle: "역대급 영지 설계사",
        category: "Manga / Manhwa",
        score: 8.6,
        status: "Tamat",
        year: 2021,
        meta: "Naver Webtoon • 220+ Chapter",
        poster: "https://media.kitsu.app/manga/60854/poster_image/large-ba3773a341c7730b98c2efcfc7e0f919.jpeg",
        synopsis: "Mahasiswa teknik sipil Kim Su-ho bereinkarnasi ke dalam novel fantasi sebagai bangsawan pemalas yang terancam bangkrut, lalu memanfaatkan ilmu teknik modern untuk merancang dan membangun wilayahnya.",
        apiSource: "Kitsu & Jikan Manga API",
        genres: ["Adventure", "Comedy", "Fantasy", "Isekai"]
    }
];

const TRENDING_SHOWCASE = [
    {
        id: "trend-1",
        title: "Shingeki no Kyojin",
        category: "anime",
        categoryLabel: "Anime",
        score: 9.0,
        status: "Tamat",
        year: 2013,
        genre: "Action",
        poster: "https://cdn.myanimelist.net/images/anime/10/47347.jpg",
        synopsis: "Eren Yeager dan Korps Survei berjuang menyingkap misteri keberadaan Titan di luar dinding.",
        meta: "87 Episode • Wit / MAPPA"
    },
    {
        id: "trend-2",
        title: "Queen of Tears",
        category: "drama",
        categoryLabel: "Drama Asia",
        score: 8.3,
        status: "Tamat",
        year: 2024,
        genre: "Romance",
        poster: "https://static.tvmaze.com/uploads/images/medium_portrait/507/1269260.jpg",
        synopsis: "Kisah pernikahan penuh drama dan cinta antara pewaris konglomerat dan pria desa.",
        meta: "16 Episode • tvN"
    },
    {
        id: "trend-3",
        title: "The Greatest Estate Developer",
        category: "manga",
        categoryLabel: "Manga",
        score: 8.6,
        status: "Tamat",
        year: 2021,
        genre: "Fantasy",
        poster: "https://media.kitsu.app/manga/60854/poster_image/large-ba3773a341c7730b98c2efcfc7e0f919.jpeg",
        synopsis: "Insinyur sipil modern mengubah wilayah kerajaan fantasi dengan inovasi arsitektur.",
        meta: "220+ Chapter • Webtoon"
    },
    {
        id: "trend-4",
        title: "Jujutsu Kaisen",
        category: "anime",
        categoryLabel: "Anime",
        score: 8.8,
        status: "Tamat",
        year: 2023,
        genre: "Supernatural",
        poster: "https://cdn.myanimelist.net/images/anime/1171/109222.jpg",
        synopsis: "Pertarungan epik para penyihir jujutsu menghadapi kutukan terkuat di Shibuya.",
        meta: "47 Episode • MAPPA"
    },
    {
        id: "trend-5",
        title: "Crash Landing on You",
        category: "drama",
        categoryLabel: "Drama Asia",
        score: 8.0,
        status: "Tamat",
        year: 2019,
        genre: "Romance",
        poster: "https://static.tvmaze.com/uploads/images/medium_portrait/235/588087.jpg",
        synopsis: "Pendaratan darurat paralayang di Korea Utara yang memicu romansa menegangkan.",
        meta: "16 Episode • tvN"
    },
    {
        id: "trend-6",
        title: "One Piece",
        category: "anime",
        categoryLabel: "Anime",
        score: 8.7,
        status: "Ongoing",
        year: 1999,
        genre: "Adventure",
        poster: "https://cdn.myanimelist.net/images/anime/1244/138851.jpg",
        synopsis: "Luffy dan kru Topi Jerami mengarungi lautan Grand Line mencari harta karun legendaris.",
        meta: "1100+ Episode • Toei"
    },
    {
        id: "trend-7",
        title: "Squid Game",
        category: "drama",
        categoryLabel: "Drama Asia",
        score: 7.9,
        status: "Tamat",
        year: 2021,
        genre: "Thriller",
        poster: "https://static.tvmaze.com/uploads/images/medium_portrait/576/1440521.jpg",
        synopsis: "Permainan tradisional mematikan berhadiah 45,6 miliar won dengan taruhan nyawa.",
        meta: "9 Episode • Netflix"
    },
    {
        id: "trend-8",
        title: "Bocchi the Rock!",
        category: "anime",
        categoryLabel: "Anime",
        score: 8.9,
        status: "Tamat",
        year: 2022,
        genre: "Comedy",
        poster: "https://cdn.myanimelist.net/images/anime/1448/127956.jpg",
        synopsis: "Gadis pemalu dengan bakat gitar luar biasa menemukan teman dan keberanian di Kessoku Band.",
        meta: "12 Episode • CloverWorks"
    }
];

/**
 * Switch media di The Vibe Grid dan scroll otomatis ke section Vibe Grid
 * @param {'anime' | 'manga' | 'drama'} mediaType
 */
window.switchVibeGridMedia = function(mediaType) {
    const modal = document.getElementById('anime-modal');
    if (modal && !modal.classList.contains('hidden')) {
        modal.classList.add('hidden');
    }
    document.body.style.overflow = '';
    const targetTab = document.querySelector(`.media-tab[data-media="${mediaType}"]`);
    if (targetTab) {
        targetTab.click();
    }
    const vibeSection = document.getElementById('vibe-grid');
    if (vibeSection) {
        vibeSection.scrollIntoView({ behavior: 'smooth' });
    }
};

/**
 * Buka modal detail untuk Hero Spotlight Slide
 */
window.openHeroModal = function(index) {
    const data = HERO_SLIDES_DATA[index];
    if (!data) return;

    const modal = document.getElementById('anime-modal');
    const modalContainer = document.getElementById('modal-container');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    if (!modal || !modalBody) return;

    modalTitle.textContent = data.title;
    modalBody.innerHTML = `
        <div class="flex flex-col sm:flex-row gap-5 items-start">
            <img 
                src="${data.poster}" 
                alt="${data.title}" 
                onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&fit=crop';" 
                class="w-32 sm:w-40 rounded-xl shadow-lg border border-gray-700 object-cover shrink-0">
            <div class="space-y-2.5 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">${data.category}</span>
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-black">★ ${data.score}/10</span>
                    <span class="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">${data.status}</span>
                    <span class="text-xs text-gray-400">${data.year}</span>
                </div>
                <h4 class="text-lg font-bold text-white">${data.title}</h4>
                <p class="text-xs text-gray-400 italic">${data.originalTitle}</p>
                <div class="flex flex-wrap gap-1.5 pt-1">
                    ${data.genres.map(g => `<span class="text-[11px] bg-gray-800 text-gray-300 border border-gray-700 px-2 py-0.5 rounded">${g}</span>`).join('')}
                </div>
                <p class="text-xs sm:text-sm text-gray-300 leading-relaxed pt-2">${data.synopsis}</p>
                <div class="pt-2 text-[11px] text-gray-400 border-t border-gray-700/60">
                    <span>Sumber Data: <strong>${data.apiSource}</strong></span>
                </div>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');
    setTimeout(() => {
        if (modalContainer) {
            modalContainer.classList.remove('scale-95', 'opacity-0');
            modalContainer.classList.add('scale-100', 'opacity-100');
        }
    }, 10);
    document.body.style.overflow = 'hidden';
};

/**
 * Buka modal detail untuk item Trending Showcase
 */
window.openTrendingModal = function(id) {
    const item = TRENDING_SHOWCASE.find(t => t.id === id);
    if (!item) return;

    const modal = document.getElementById('anime-modal');
    const modalContainer = document.getElementById('modal-container');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    if (!modal || !modalBody) return;

    modalTitle.textContent = item.title;
    modalBody.innerHTML = `
        <div class="flex flex-col sm:flex-row gap-5 items-start">
            <img 
                src="${item.poster}" 
                alt="${item.title}" 
                onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&fit=crop';" 
                class="w-32 sm:w-40 rounded-xl shadow-lg border border-gray-700 object-cover shrink-0">
            <div class="space-y-2.5 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 uppercase">${item.categoryLabel}</span>
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-black">★ ${item.score}/10</span>
                    <span class="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">${item.status}</span>
                    <span class="text-xs text-gray-400">${item.year}</span>
                </div>
                <h4 class="text-lg font-bold text-white">${item.title}</h4>
                <p class="text-xs text-blue-400 font-semibold">${item.genre} • ${item.meta}</p>
                <p class="text-xs sm:text-sm text-gray-300 leading-relaxed pt-2">${item.synopsis}</p>
                <div class="pt-4 flex items-center justify-end">
                    <button onclick="switchVibeGridMedia('${item.category}')" class="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-bold rounded-xl transition shadow-lg cursor-pointer">
                        Eksplor ${item.categoryLabel} di The Vibe Grid →
                    </button>
                </div>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');
    setTimeout(() => {
        if (modalContainer) {
            modalContainer.classList.remove('scale-95', 'opacity-0');
            modalContainer.classList.add('scale-100', 'opacity-100');
        }
    }, 10);
    document.body.style.overflow = 'hidden';
};

document.addEventListener('DOMContentLoaded', () => {

    // 1. Render Trending Showcase (Dengan Proteksi Gambar Utuh 100%)
    const trendingContainer = document.getElementById('trending-container');
    if (trendingContainer) {
        trendingContainer.innerHTML = TRENDING_SHOWCASE.map(item => {
            let badgeColor = 'bg-blue-600';
            if (item.category === 'drama') badgeColor = 'bg-purple-600';
            if (item.category === 'manga') badgeColor = 'bg-pink-600';

            return `
            <div class="w-36 sm:w-44 shrink-0 group relative flex flex-col cursor-pointer transition transform hover:-translate-y-1.5 duration-300" onclick="openTrendingModal('${item.id}')">
                <div class="relative w-full aspect-[2/3] rounded-xl overflow-hidden bg-[#151b2b] border border-gray-800 group-hover:border-blue-500/80 transition-all duration-300 shadow-lg card-glow">
                    <img 
                        src="${item.poster}" 
                        alt="${item.title}" 
                        loading="lazy" 
                        onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&fit=crop';" 
                        class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                    
                    <!-- Top Left: Category Badge -->
                    <div class="absolute top-2 left-2 z-10">
                        <span class="${badgeColor} text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-md uppercase tracking-wider">
                            ${item.categoryLabel}
                        </span>
                    </div>

                    <!-- Top Right: Rating Badge -->
                    <div class="absolute top-2 right-2 z-10">
                        <span class="bg-amber-400 text-black text-[10px] font-black px-1.5 py-0.5 rounded flex items-center gap-0.5 shadow-md">
                            ★ ${item.score}
                        </span>
                    </div>

                    <!-- Bottom Left: Status Badge -->
                    <div class="absolute bottom-2 left-2 z-10">
                        <span class="bg-black/75 backdrop-blur-sm text-gray-200 border border-gray-700/80 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            ${item.status}
                        </span>
                    </div>

                    <!-- Hover Play/View Overlay -->
                    <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center p-3 text-center transition duration-300 backdrop-blur-[2px]">
                        <div class="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/40 mb-1.5 transform scale-75 group-hover:scale-100 transition">
                            <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
                        </div>
                        <span class="text-xs font-bold text-white">Lihat Detail</span>
                    </div>
                </div>

                <div class="mt-2 text-left">
                    <h4 class="text-xs sm:text-sm font-bold text-gray-200 group-hover:text-blue-400 transition truncate" title="${item.title}">
                        ${item.title}
                    </h4>
                    <div class="flex items-center justify-between text-[11px] text-gray-400 mt-0.5">
                        <span>${item.year}</span>
                        <span class="text-gray-500">${item.genre}</span>
                    </div>
                </div>
            </div>
            `;
        }).join('');

        const leftBtn = document.getElementById('scroll-trending-left');
        const rightBtn = document.getElementById('scroll-trending-right');
        if (leftBtn && rightBtn) {
            leftBtn.addEventListener('click', () => trendingContainer.scrollBy({ left: -320, behavior: 'smooth' }));
            rightBtn.addEventListener('click', () => trendingContainer.scrollBy({ left: 320, behavior: 'smooth' }));
        }
    }

    // 2. Hero Carousel Slider Logic
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.slide-dot');
    const prevBtn = document.getElementById('prev-slide');
    const nextBtn = document.getElementById('next-slide');
    let currentSlide = 0;
    let slideTimer = null;

    function showSlide(index) {
        slides.forEach((s, i) => {
            if (i === index) {
                s.classList.remove('opacity-0', 'pointer-events-none');
                s.classList.add('opacity-100', 'pointer-events-auto');
            } else {
                s.classList.remove('opacity-100', 'pointer-events-auto');
                s.classList.add('opacity-0', 'pointer-events-none');
            }
        });

        dots.forEach((dot, i) => {
            if (i === index) {
                dot.classList.add('w-8', 'bg-blue-500');
                dot.classList.remove('w-2', 'bg-gray-600');
            } else {
                dot.classList.remove('w-8', 'bg-blue-500');
                dot.classList.add('w-2', 'bg-gray-600');
            }
        });
        currentSlide = index;
    }

    function nextSlide() {
        const next = (currentSlide + 1) % slides.length;
        showSlide(next);
    }
    function prevSlide() {
        const prev = (currentSlide - 1 + slides.length) % slides.length;
        showSlide(prev);
    }

    if (nextBtn && prevBtn && slides.length > 0) {
        nextBtn.addEventListener('click', () => {
            nextSlide();
            resetSlideTimer();
        });
        prevBtn.addEventListener('click', () => {
            prevSlide();
            resetSlideTimer();
        });

        dots.forEach(dot => {
            dot.addEventListener('click', () => {
                const idx = parseInt(dot.getAttribute('data-index'), 10);
                showSlide(idx);
                resetSlideTimer();
            });
        });

        function resetSlideTimer() {
            clearInterval(slideTimer);
            slideTimer = setInterval(nextSlide, 7000);
        }
        resetSlideTimer();
    }
});

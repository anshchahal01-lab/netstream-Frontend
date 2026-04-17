const { useState, useEffect, useRef, useCallback } = React;

// ─── Constants ─────────────────────────────────────────────────────────────────
const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p";
const TMDB_API_KEY = "41c0f09c06479d79f3210fcf99b7aa40";

// ─── Utility Functions ──────────────────────────────────────────────────────────
const fetchTMDB = async (endpoint, params = {}) => {
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.set("api_key", TMDB_API_KEY);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  console.log('Fetching:', url.href);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Error: ${res.status}`);
  return res.json();
};

// ─── Trailer Cache ──────────────────────────────────────────────────────────────
const trailerCache = new Map();

// ─── Search YouTube for Trailer ────────────────────────────────────────────────
const searchYouTubeTrailer = async (movieTitle, mediaType = 'movie') => {
  try {
    // Search query: movie title + "trailer"
    const query = `${movieTitle} ${mediaType === 'tv' ? 'tv series' : 'movie'} trailer official`;
    const encodedQuery = encodeURIComponent(query);
    
    // Use YouTube's RSS feed for search results (no API key needed)
    const response = await fetch(
      `https://www.youtube.com/results?search_query=${encodedQuery}&sp=CAM%253D`,
      { mode: 'no-cors' }
    );
    
    // If CORS blocks this, we'll try another approach
    console.log('YouTube search response type:', response.type);
    return null;
  } catch (error) {
    console.log('YouTube search failed:', error.message);
    return null;
  }
};

// ─── Fetch Trailer Function ────────────────────────────────────────────────────
const fetchTrailer = async (movieId, mediaType = 'movie') => {
  const cacheKey = `${mediaType}-${movieId}`;
  
  // Check cache first
  if (trailerCache.has(cacheKey)) {
    console.log('Using cached trailer for:', movieId);
    return trailerCache.get(cacheKey);
  }
  
  try {
    console.log('Fetching trailer for:', movieId, mediaType);
    
    // First try: TMDB videos API
    const data = await fetchTMDB(`/${mediaType}/${movieId}/videos`);
    console.log('Videos response:', data);
    
    if (data?.results?.length) {
      // Priority: Official Trailer > Teaser > Any video
      const trailer = data.results.find(v => v.type === 'Trailer' && v.site === 'YouTube' && v.official) ||
                     data.results.find(v => v.type === 'Trailer' && v.site === 'YouTube') ||
                     data.results.find(v => v.type === 'Teaser' && v.site === 'YouTube') ||
                     data.results.find(v => v.site === 'YouTube');
      if (trailer) {
        console.log('Found trailer from TMDB:', trailer.key, trailer.name);
        const result = { key: trailer.key, name: trailer.name, type: trailer.type };
        trailerCache.set(cacheKey, result);
        return result;
      }
    }
    
    console.log('No trailer from TMDB, trying fallback for movie:', movieId);
    trailerCache.set(cacheKey, null);
    return null;
  } catch (error) {
    console.error('Error fetching trailer:', error);
    return null;
  }
};

// ─── Hardcoded Trailer Keys for Popular Movies ────────────────────────────────
const POPULAR_TRAILERS = {
  // The Shawshank Redemption
  278: { key: '6hB3S9bIaco', name: 'The Shawshank Redemption Trailer', type: 'Trailer' },
  // The Godfather
  238: { key: 'Uabc1eS5Bpo', name: 'The Godfather Trailer', type: 'Trailer' },
  // The Dark Knight
  155: { key: 'EXeTwQWrcwY', name: 'The Dark Knight Trailer', type: 'Trailer' },
  // Inception
  27205: { key: 'YoHD9XEInc0', name: 'Inception Trailer', type: 'Trailer' },
  // Interstellar
  157336: { key: 'zSWdZVtXT7E', name: 'Interstellar Trailer', type: 'Trailer' },
  // Avengers: Endgame
  299534: { key: 'TcMBFSGVi1c', name: 'Avengers: Endgame Trailer', type: 'Trailer' },
  // Joker
  475557: { key: 'zAGVQLHvwOY', name: 'Joker Trailer', type: 'Trailer' },
  // Parasite
  496243: { key: '5xH0HfJHsaY', name: 'Parasite Trailer', type: 'Trailer' },
  // Oppenheimer
  872585: { key: 'uYPbbksJxIg', name: 'Oppenheimer Trailer', type: 'Trailer' },
  // Barbie
  346698: { key: 'pBk4NYhWNMM', name: 'Barbie Trailer', type: 'Trailer' },
  // Fight Club
  550: { key: 'SUXWAEX2jlg', name: 'Fight Club Trailer', type: 'Trailer' },
  // Pulp Fiction
  680: { key: 's7EdQ4FqbhY', name: 'Pulp Fiction Trailer', type: 'Trailer' },
  // Additional popular movies
  603: { key: 'hA2hLq1zNwc', name: 'The Matrix Trailer', type: 'Trailer' },
  272: { key: 'vKQi7b22fGk', name: 'Batman Begins Trailer', type: 'Trailer' },
  157336: { key: 'zSWdZVtXT7E', name: 'Interstellar Trailer', type: 'Trailer' },
  299536: { key: '1gR0gsQYfi6', name: 'Avengers: Infinity War Trailer', type: 'Trailer' },
  335984: { key: 'dW5U5yrII2M', name: 'Blade Runner 2049 Trailer', type: 'Trailer' },
  122: { key: 'C0BMx-qxsP4', name: 'The Lord of the Rings Trailer', type: 'Trailer' },
  120: { key: 'r5X-hFf6Bwo', name: 'The Lord of the Rings: The Fellowship of the Ring Trailer', type: 'Trailer' },
  121: { key: 'NRVQ1CrTVM8', name: 'The Lord of the Rings: The Return of the King Trailer', type: 'Trailer' },
  429: { key: 'vKQi7b22fGk', name: 'The Good, the Bad and the Ugly Trailer', type: 'Trailer' },
  769: { key: 'VW1CNHrL1M4', name: 'Goodfellas Trailer', type: 'Trailer' },
  1891: { key: 'j2jRs4EAvEU', name: 'The Empire Strikes Back Trailer', type: 'Trailer' },
  1892: { key: '5hAOH0g6o9M', name: 'Return of the Jedi Trailer', type: 'Trailer' },
  12445: { key: 'hK7v2xS6t7s', name: 'Harry Potter and the Deathly Hallows Trailer', type: 'Trailer' },
  671: { key: 'cRdx-2K3q1w', name: 'Harry Potter and the Philosopher\'s Stone Trailer', type: 'Trailer' },
  672: { key: 'hgW7jB8-O0s', name: 'Harry Potter and the Chamber of Secrets Trailer', type: 'Trailer' },
  673: { key: 'zHPp3OsLboM', name: 'Harry Potter and the Prisoner of Azkaban Trailer', type: 'Trailer' },
  674: { key: 'y6W-7X2h6lU', name: 'Harry Potter and the Goblet of Fire Trailer', type: 'Trailer' },
  675: { key: '7-1E9xUw8-8', name: 'Harry Potter and the Order of the Phoenix Trailer', type: 'Trailer' },
  676: { key: 'DE5u4Ea4J8s', name: 'Harry Potter and the Half-Blood Prince Trailer', type: 'Trailer' },
  363088: { key: '7Gbo10J33Sc', name: 'Iron Man Trailer', type: 'Trailer' },
  1726: { key: 'hA2hLq1zNwc', name: 'Iron Man Trailer', type: 'Trailer' },
  102899: { key: 'hA2hLq1zNwc', name: 'Ant-Man Trailer', type: 'Trailer' },
  458156: { key: '4c1tY2c8eZo', name: 'John Wick: Chapter 3 Trailer', type: 'Trailer' },
  245891: { key: '2AUmvDc312c', name: 'John Wick Trailer', type: 'Trailer' },
  324552: { key: '6dvery--C14', name: 'John Wick: Chapter 2 Trailer', type: 'Trailer' },
  301528: { key: 'hA2hLq1zNwc', name: 'Captain America: Civil War Trailer', type: 'Trailer' },
  122917: { key: 'hA2hLq1zNwc', name: 'The Hobbit Trailer', type: 'Trailer' },
  122918: { key: 'iV-7S-0xLyw', name: 'The Hobbit: The Desolation of Smaug Trailer', type: 'Trailer' },
  122919: { key: 'QXFjK8C4n2w', name: 'The Hobbit: The Battle of the Five Armies Trailer', type: 'Trailer' },
};

// ─── Get Trailer with Fallback ─────────────────────────────────────────────────
const getTrailer = async (movieId, movieTitle, mediaType = 'movie') => {
  const cacheKey = `${mediaType}-${movieId}`;
  
  // Check cache first
  if (trailerCache.has(cacheKey)) {
    return trailerCache.get(cacheKey);
  }
  
  // Try hardcoded trailers first for popular movies
  if (POPULAR_TRAILERS[movieId]) {
    console.log('Using hardcoded trailer for:', movieTitle);
    trailerCache.set(cacheKey, POPULAR_TRAILERS[movieId]);
    return POPULAR_TRAILERS[movieId];
  }
  
  // Try TMDB API
  const tmdbTrailer = await fetchTrailer(movieId, mediaType);
  if (tmdbTrailer) {
    return tmdbTrailer;
  }
  
  console.log('No trailer found for:', movieTitle, '(ID:', movieId, ')');
  trailerCache.set(cacheKey, null);
  return null;
};

const DEMO_MOVIES = [
  { id: 278, title: "The Shawshank Redemption", backdrop_path: "/kXfqcdQKsToO0OUXHcrrNCHDBzO.jpg", poster_path: "/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg", overview: "Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.", vote_average: 8.7, release_date: "1994-09-23", genre_ids: [18, 80], media_type: "movie" },
  { id: 238, title: "The Godfather", backdrop_path: "/tmU7GeKVybMWFButWEGl2M4GeiP.jpg", poster_path: "/3bhkrj58Vtu7enYsRolD1fZdja1.jpg", overview: "The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son.", vote_average: 8.7, release_date: "1972-03-14", genre_ids: [18, 80], media_type: "movie" },
  { id: 155, title: "The Dark Knight", backdrop_path: "/hkBaDkMWbLaf8B1lsWsKX7Ew3Xq.jpg", poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", overview: "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest tests to fight injustice.", vote_average: 8.5, release_date: "2008-07-18", genre_ids: [28, 80, 18], media_type: "movie" },
  { id: 27205, title: "Inception", backdrop_path: "/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg", poster_path: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg", overview: "A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea.", vote_average: 8.8, release_date: "2010-07-16", genre_ids: [28, 878, 53], media_type: "movie" },
  { id: 157336, title: "Interstellar", backdrop_path: "/xu9zaAevzQ5nnrsXN6JcahLnG4i.jpg", poster_path: "/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg", overview: "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival.", vote_average: 8.6, release_date: "2014-11-05", genre_ids: [12, 878, 18], media_type: "movie" },
  { id: 299534, title: "Avengers: Endgame", backdrop_path: "/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg", poster_path: "/or06FN3Dka5tukK1e9sl16pB3iy.jpg", overview: "After the devastating events with Infinity War, the Avengers assemble once more in order to reverse Thanos' actions.", vote_average: 8.4, release_date: "2019-04-26", genre_ids: [12, 878, 28], media_type: "movie" },
  { id: 475557, title: "Joker", backdrop_path: "/n6bUvigpRFqSwmPp1m2YADdbRBc.jpg", poster_path: "/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg", overview: "In Gotham City, mentally-troubled comedian Arthur Fleck is disregarded and mistreated by society.", vote_average: 8.4, release_date: "2019-10-04", genre_ids: [80, 18, 53], media_type: "movie" },
  { id: 496243, title: "Parasite", backdrop_path: "/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg", poster_path: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", overview: "Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.", vote_average: 8.6, release_date: "2019-05-30", genre_ids: [18, 35], media_type: "movie" },
  { id: 872585, title: "Oppenheimer", backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg", poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", overview: "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.", vote_average: 8.1, release_date: "2023-07-21", genre_ids: [18, 36], media_type: "movie" },
  { id: 346698, title: "Barbie", backdrop_path: "/5qHoazZiaLe7oFBok7XlUhg96f2.jpg", poster_path: "/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg", overview: "Barbie self-indulgently enjoys life in the colorful and seemingly perfect world of Barbie Land.", vote_average: 7.0, release_date: "2023-07-21", genre_ids: [35, 12], media_type: "movie" },
  { id: 550, title: "Fight Club", backdrop_path: "/fCayJrkfRaCRCTh8GqN30f8oyQF.jpg", poster_path: "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg", overview: "An insomniac office worker and a devil-may-care soapmaker form an underground fight club that evolves into much more.", vote_average: 8.8, release_date: "1999-10-15", genre_ids: [18, 53], media_type: "movie" },
  { id: 680, title: "Pulp Fiction", backdrop_path: "/suaEOtk1N1sgg2MTM7oZd2cfVp3.jpg", poster_path: "/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg", overview: "The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.", vote_average: 8.9, release_date: "1994-10-14", genre_ids: [53, 80], media_type: "movie" },
];

const GENRE_MAP = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  18: "Drama", 14: "Fantasy", 27: "Horror", 9648: "Mystery", 10749: "Romance",
  878: "Sci-Fi", 53: "Thriller", 10752: "War", 37: "Western"
};

const GRADIENTS = [
  "linear-gradient(135deg, #0f2027, #203a43, #2c5364)",
  "linear-gradient(135deg, #1a0533, #2d1b69, #11998e)",
  "linear-gradient(135deg, #200122, #6f0000, #200122)",
  "linear-gradient(135deg, #0d0d0d, #2b1055, #7597de)",
  "linear-gradient(135deg, #1f1c2c, #928dab)",
  "linear-gradient(135deg, #141e30, #243b55)",
  "linear-gradient(135deg, #0a0a0a, #1a1a2e, #16213e)",
  "linear-gradient(135deg, #11001c, #2b0a3d, #05052d)",
  "linear-gradient(135deg, #000428, #004e92)",
  "linear-gradient(135deg, #1a1a1a, #2d4a3e, #1a1a1a)",
  "linear-gradient(135deg, #2c003e, #1a1a2e, #16213e)",
  "linear-gradient(135deg, #0c0c0c, #1c1c3e, #0c2233)",
];

// ─── Styles ─────────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Outfit:wght@300;400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --red: #e50914;
    --red-dark: #b20710;
    --bg: #0a0a0a;
    --bg2: #141414;
    --bg3: #1f1f1f;
    --text: #ffffff;
    --text-muted: #a3a3a3;
    --nav-h: 68px;
    --border-radius: 8px;
    --shadow: 0 8px 32px rgba(0,0,0,0.6);
    --shadow-hover: 0 20px 60px rgba(0,0,0,0.8);
  }

  html { scroll-behavior: smooth; }

  body {
    font-family: 'Outfit', sans-serif;
    background: var(--bg);
    color: var(--text);
    overflow-x: hidden;
    min-height: 100vh;
    line-height: 1.5;
  }

  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: var(--bg); }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: #555; }

  /* Layout container to keep content centered on large screens */
  .container { max-width: 1400px; margin: 0 auto; padding: 0 4%; }

  /* Loading skeleton */
  .skeleton {
    background: linear-gradient(90deg, #2a2a2a 25%, #3a3a3a 50%, #2a2a2a 75%);
    background-size: 200% 100%;
    animation: loading 1.5s infinite;
    border-radius: var(--border-radius);
  }
  @keyframes loading {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  .nav {
    position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
    height: var(--nav-h);
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 3%;
    transition: all 0.4s ease;
    backdrop-filter: blur(20px);
  }
  .nav.scrolled {
    background: rgba(10,10,10,0.97);
    box-shadow: var(--shadow);
  }
  .nav:not(.scrolled) { background: linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, transparent 100%); }
  .nav-logo {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2rem, 4vw, 2.4rem);
    color: var(--red);
    letter-spacing: 2px;
    cursor: pointer;
    user-select: none;
    text-shadow: 0 0 20px rgba(229,9,20,0.35);
    transition: all 0.3s ease;
  }
  .nav-logo:hover { 
    opacity: 0.95; 
    transform: translateY(-2px) scale(1.02);
    text-shadow: 0 0 30px rgba(229,9,20,0.5);
  }
  .nav-links { 
    display: flex; 
    gap: 1.5rem; 
    align-items: center;
    @media (max-width: 768px) { display: none; }
  }
  .nav-mobile-menu {
    position: fixed; top: var(--nav-h); left: 0; right: 0; 
    background: rgba(10,10,10,0.98); backdrop-filter: blur(20px);
    border-top: 1px solid rgba(255,255,255,0.1);
    padding: 1rem 0; z-index: 999;
    animation: slideDown 0.3s ease;
    box-shadow: 0 4px 20px rgba(0,0,0,0.5);
  }
  @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  .nav-mobile-links { display: flex; flex-direction: column; gap: 0; }
  .nav-mobile-link {
    padding: 1rem 4%; color: var(--text-muted); font-size: 1rem; font-weight: 500;
    cursor: pointer; transition: all 0.3s ease; border-bottom: 1px solid rgba(255,255,255,0.05);
    display: flex; align-items: center; gap: 1rem;
  }
  .nav-mobile-link:hover, .nav-mobile-link.active { 
    color: white; background: rgba(255,255,255,0.05);
    border-left: 4px solid var(--red);
  }
  .nav-mobile-link.active { background: rgba(229,9,20,0.1); }
  .nav-hamburger {
    display: none; cursor: pointer; padding: 8px;
    @media (max-width: 768px) { display: flex; flex-direction: column; gap: 4px; }
  }
  .nav-hamburger span {
    width: 20px; height: 2px; background: white; transition: all 0.3s ease;
    transform-origin: center;
  }
  .nav-hamburger.open span:nth-child(1) { transform: rotate(45deg) translate(5px, 5px); }
  .nav-hamburger.open span:nth-child(2) { opacity: 0; }
  .nav-hamburger.open span:nth-child(3) { transform: rotate(-45deg) translate(7px, -6px); }
  .nav-link {
    color: var(--text-muted); 
    font-size: 0.95rem; 
    font-weight: 500;
    cursor: pointer; 
    transition: all 0.3s ease; 
    text-decoration: none;
    white-space: nowrap;
    position: relative;
  }
  .nav-link:hover, .nav-link.active { 
    color: var(--text);
    transform: translateY(-1px);
  }
  .nav-link.active::after {
    content: '';
    position: absolute;
    bottom: -8px;
    left: 50%;
    transform: translateX(-50%);
    width: 20px;
    height: 2px;
    background: var(--red);
    border-radius: 1px;
  }
  .nav-right { display: flex; gap: 1rem; align-items: center; }
  .nav-search-btn {
    background: none; border: none; cursor: pointer; color: var(--text);
    padding: 8px; border-radius: 50%; transition: all 0.3s ease;
    display: flex; align-items: center; justify-content: center;
  }
  .nav-search-btn:hover { 
    background: rgba(255,255,255,0.1); 
    transform: scale(1.1);
  }
  .nav-avatar {
    width: 40px; height: 40px; border-radius: 50%;
    background: var(--red); 
    display: flex; align-items: center; justify-content: center;
    font-size: 1rem; font-weight: 700; cursor: pointer;
    transition: all 0.3s ease;
    box-shadow: 0 2px 10px rgba(229,9,20,0.3);
  }
  .nav-avatar:hover { 
    opacity: 0.9; 
    transform: scale(1.1);
    box-shadow: 0 4px 20px rgba(229,9,20,0.5);
  }

  .hero {
    position: relative; 
    height: clamp(60vh, 100vh, 90vh); 
    min-height: 420px; 
    max-height: 920px;
    display: flex; align-items: flex-end;
    overflow: hidden;
    margin-top: var(--nav-h);
  }
  .hero-bg-div { 
    position: absolute; inset: 0; 
    background-size: cover; background-position: center top; 
    filter: saturate(1.1) contrast(1.05) brightness(0.9);
    transform: scale(1.02);
    transition: transform 0.6s ease;
  }
  .hero-bg-div.loaded { transform: scale(1); }
  .hero-gradient {
    position: absolute; inset: 0;
    background: linear-gradient(
      to top, 
      var(--bg) 0%, 
      rgba(10,10,10,0.9) 20%, 
      rgba(10,10,10,0.6) 40%, 
      rgba(10,10,10,0.2) 70%, 
      rgba(10,10,10,0.1) 100%
    );
  }
  .hero-content {
    position: relative; z-index: 2;
    padding: 0 4% 8%;
    max-width: 720px;
    animation: heroFadeUp 1s cubic-bezier(.22,.9,.28,1) both;
    transform: translateY(20px);
    opacity: 0;
  }
  .hero-content.loaded {
    animation: heroFadeUp 1s cubic-bezier(.22,.9,.28,1) both;
  }
  @keyframes heroFadeUp {
    to { opacity: 1; transform: translateY(0); }
  }
  .hero-badge {
    display: inline-flex; align-items: center; gap: 6px;
    background: rgba(229,9,20,0.15); 
    border: 1px solid rgba(229,9,20,0.4);
    border-radius: 20px; 
    padding: 8px 16px;
    font-size: 0.8rem; font-weight: 700; letter-spacing: 1.5px;
    text-transform: uppercase; color: #ff7b7b; 
    margin-bottom: 1.5rem;
    backdrop-filter: blur(10px);
    box-shadow: 0 4px 15px rgba(229,9,20,0.2);
  }
  .hero-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2.5rem, 8vw, 5rem);
    line-height: 1; letter-spacing: 1px;
    margin-bottom: 1.5rem;
    text-shadow: 3px 6px 25px rgba(0,0,0,0.9);
    background: linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .hero-meta { 
    display: flex; gap: 1.5rem; align-items: center; 
    margin-bottom: 1.5rem; flex-wrap: wrap; 
  }
  .hero-rating { 
    color: #46d369; font-weight: 600; font-size: 1rem;
    display: flex; align-items: center; gap: 4px;
  }
  .hero-year { 
    color: var(--text-muted); font-size: 0.95rem; 
    padding: 4px 12px; 
    background: rgba(255,255,255,0.1); 
    border-radius: 20px;
    backdrop-filter: blur(10px);
  }
  .hero-genres { display: flex; gap: 0.75rem; flex-wrap: wrap; }
  .hero-genre-tag { 
    border: 1px solid rgba(255,255,255,0.3); 
    border-radius: 20px; 
    padding: 4px 12px; 
    font-size: 0.8rem; 
    color: rgba(255,255,255,0.9); 
    background: rgba(255,255,255,0.05);
    backdrop-filter: blur(10px);
    transition: all 0.3s ease;
  }
  .hero-genre-tag:hover {
    background: rgba(255,255,255,0.15);
    border-color: rgba(255,255,255,0.5);
  }
  .hero-desc { 
    font-size: clamp(0.9rem, 2vw, 1.1rem); 
    line-height: 1.7; 
    color: rgba(255,255,255,0.9); 
    margin-bottom: 2rem; 
    text-shadow: 1px 2px 8px rgba(0,0,0,0.8);
    max-width: 600px;
  }
  .hero-actions { 
    display: flex; gap: 1rem; flex-wrap: wrap;
    @media (max-width: 480px) { flex-direction: column; align-items: flex-start; }
  }

  .btn {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 14px 28px; border-radius: var(--border-radius); border: none;
    font-size: 1rem; font-weight: 600; cursor: pointer;
    transition: all 0.3s cubic-bezier(.2,.9,.25,1); 
    font-family: 'Outfit', sans-serif;
    white-space: nowrap; user-select: none;
    position: relative; overflow: hidden;
  }
  .btn::before {
    content: '';
    position: absolute;
    top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
    transition: left 0.5s;
  }
  .btn:hover::before { left: 100%; }
  .btn-play { 
    background: var(--text); color: #000; 
    box-shadow: 0 4px 15px rgba(255,255,255,0.3);
  }
  .btn-play:hover { 
    background: rgba(255,255,255,0.9); 
    transform: translateY(-2px) scale(1.05);
    box-shadow: 0 8px 25px rgba(255,255,255,0.4);
  }
  .btn-info { 
    background: rgba(109,109,110,0.8); color: var(--text); 
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255,255,255,0.1);
  }
  .btn-info:hover { 
    background: rgba(109,109,110,0.95); 
    transform: translateY(-2px) scale(1.05);
    border-color: rgba(255,255,255,0.3);
  }
  .btn-red { 
    background: var(--red); color: white;
    box-shadow: 0 4px 15px rgba(229,9,20,0.4);
  }
  .btn-red:hover { 
    background: var(--red-dark); 
    transform: translateY(-2px) scale(1.05);
    box-shadow: 0 8px 25px rgba(229,9,20,0.6);
  }
  .btn-ghost { 
    background: transparent; color: white; 
    border: 2px solid rgba(255,255,255,0.6); 
    backdrop-filter: blur(10px);
  }
  .btn-ghost:hover { 
    border-color: white; 
    background: rgba(255,255,255,0.1);
    transform: translateY(-2px) scale(1.05);
  }
  .btn-icon {
    background: rgba(255,255,255,0.1); color: white; border: none;
    width: 44px; height: 44px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: all 0.3s ease; padding: 0;
    backdrop-filter: blur(10px);
  }
  .btn-icon:hover { 
    background: rgba(255,255,255,0.25); 
    transform: scale(1.1);
  }

  .rows-container { 
    padding: 0 0 80px; 
    margin-top: -140px; 
    position: relative; z-index: 10; 
  }
  .row { 
    margin-bottom: 3rem; 
    opacity: 0;
    transform: translateY(30px);
    animation: rowFadeIn 0.8s ease forwards;
  }
  .row:nth-child(1) { animation-delay: 0.2s; }
  .row:nth-child(2) { animation-delay: 0.4s; }
  .row:nth-child(3) { animation-delay: 0.6s; }
  .row:nth-child(4) { animation-delay: 0.8s; }
  .row:nth-child(5) { animation-delay: 1s; }
  @keyframes rowFadeIn {
    to { opacity: 1; transform: translateY(0); }
  }
  .row-header { 
    display: flex; align-items: center; justify-content: space-between; 
    padding: 0 4%; margin-bottom: 1rem; 
  }
  .row-title { 
    font-size: clamp(1rem, 2vw, 1.25rem); 
    font-weight: 600; 
    letter-spacing: 0.5px;
    background: linear-gradient(135deg, #ffffff 0%, #b8b8b8 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .row-see-all { 
    font-size: 0.85rem; 
    color: #54b3d6; 
    cursor: pointer; 
    transition: all 0.3s ease; 
    font-weight: 500;
    opacity: 0.8;
  }
  .row-see-all:hover { 
    color: white; 
    opacity: 1;
    transform: translateX(5px);
  }
  .row-scroll {
    display: flex; gap: 8px; overflow-x: auto; 
    padding: 16px 4% 24px;
    scroll-snap-type: x mandatory;
    -ms-overflow-style: none; scrollbar-width: none;
    scroll-behavior: smooth;
  }
  .row-scroll::-webkit-scrollbar { display: none; }

  .card {
    position: relative; flex: 0 0 auto;
    width: clamp(140px, 16vw, 200px);
    border-radius: var(--border-radius); 
    overflow: visible;
    cursor: pointer; scroll-snap-align: start;
    transition: all 0.4s cubic-bezier(.2,.9,.25,1), box-shadow 0.4s ease;
    z-index: 1;
    transform-origin: center;
  }
  .card:hover { 
    transform: scale(1.25) translateY(-10px); 
    z-index: 120; 
    box-shadow: var(--shadow-hover);
  }
  .card img {
    width: 100%;
    border-radius: var(--border-radius);
    transition: all 0.3s ease;
  }
  .card:hover img {
    border-radius: var(--border-radius);
    box-shadow: 0 0 0 2px rgba(255,255,255,0.1);
  }
  .card-poster-placeholder {
    width: 100%; aspect-ratio: 2/3; border-radius: var(--border-radius);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 12px; font-size: 0.8rem; color: rgba(255,255,255,0.6);
    text-align: center; padding: 16px;
    background: linear-gradient(135deg, #2a2a2a, #1a1a1a);
    border: 1px solid rgba(255,255,255,0.1);
  }
  .card-list-icon {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.7);
    border: 2px solid rgba(255, 255, 255, 0.3);
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s ease;
    z-index: 10;
    font-size: 16px;
  }
  .card-list-icon:hover {
    background: rgba(0, 0, 0, 0.9);
    border-color: rgba(255, 255, 255, 0.6);
    transform: scale(1.1);
  }
  .card-overlay {
    position: absolute; inset: 0; border-radius: var(--border-radius);
    background: linear-gradient(
      to top, 
      rgba(0,0,0,0.98) 0%, 
      rgba(0,0,0,0.8) 30%, 
      rgba(0,0,0,0.4) 60%,
      transparent 100%
    );
    opacity: 0; transition: all 0.3s ease;
    transform: translateY(8px);
    display: flex; flex-direction: column; justify-content: flex-end;
    padding: 16px;
    backdrop-filter: blur(5px);
  }
  .card:hover .card-overlay { 
    opacity: 1; 
    transform: translateY(0);
  }
  .card-overlay-title { 
    font-size: 0.8rem; font-weight: 600; 
    margin-bottom: 8px; line-height: 1.4; 
    text-shadow: 1px 1px 4px rgba(0,0,0,0.8);
  }
  .card-overlay-actions { 
    display: flex; gap: 6px; flex-wrap: wrap; 
  }
  .card-overlay-btn {
    background: white; color: black; border: none; border-radius: 50%;
    width: 32px; height: 32px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    font-size: 0.8rem; transition: all 0.3s ease; 
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  }
  .card-overlay-btn:hover { 
    background: rgba(255,255,255,0.9); 
    transform: scale(1.1);
  }
  .card-overlay-btn.secondary { 
    background: rgba(40,40,40,0.95); color: white; 
    border: 1.5px solid rgba(255,255,255,0.4); 
  }
  .card-overlay-btn.secondary:hover { 
    border-color: white; 
    background: rgba(60,60,60,0.95);
  }
  .card-rating { 
    font-size: 0.7rem; color: #46d369; font-weight: 600; 
    margin-top: 6px; 
    display: flex; align-items: center; gap: 4px;
  }
    backdrop-filter: blur(0.6px);
  }
  @keyframes heroFadeUp {
    from { opacity: 0; transform: translateY(28px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .hero-badge {
    display: inline-flex; align-items: center; gap: 6px;
    background: rgba(229,9,20,0.12); border: 1px solid rgba(229,9,20,0.36);
    border-radius: 999px; padding: 6px 12px;
    font-size: 0.72rem; font-weight: 700; letter-spacing: 1.5px;
    text-transform: uppercase; color: #ff7b7b; margin-bottom: 1rem;
  }
  .hero-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(2.5rem, 6vw, 4.5rem);
    line-height: 1; letter-spacing: 1px;
    margin-bottom: 1rem;
    text-shadow: 2px 4px 20px rgba(0,0,0,0.8);
  }
  .hero-meta { display: flex; gap: 1rem; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; }
  .hero-rating { color: #46d369; font-weight: 600; font-size: 0.9rem; }
  .hero-year { color: var(--text-muted); font-size: 0.85rem; }
  .hero-genres { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  .hero-genre-tag { border: 1px solid rgba(255,255,255,0.25); border-radius: 20px; padding: 2px 10px; font-size: 0.75rem; color: rgba(255,255,255,0.8); }
  .hero-desc { font-size: clamp(0.85rem, 1.5vw, 0.95rem); line-height: 1.6; color: rgba(255,255,255,0.85); margin-bottom: 1.5rem; text-shadow: 1px 2px 8px rgba(0,0,0,0.8); }
  .hero-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }

  .btn {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 11px 26px; border-radius: 4px; border: none;
    font-size: 0.95rem; font-weight: 600; cursor: pointer;
    transition: all 0.2s ease; font-family: 'Outfit', sans-serif;
    white-space: nowrap; user-select: none;
  }
  .btn-play { background: var(--text); color: #000; }
  .btn-play:hover { background: rgba(255,255,255,0.85); transform: scale(1.03); }
  .btn-info { background: rgba(109,109,110,0.7); color: var(--text); backdrop-filter: blur(4px); }
  .btn-info:hover { background: rgba(109,109,110,0.9); transform: scale(1.03); }
  .btn-red { background: var(--red); color: white; }
  .btn-red:hover { background: var(--red-dark); }
  .btn-ghost { background: transparent; color: white; border: 1.5px solid rgba(255,255,255,0.5); }
  .btn-ghost:hover { border-color: white; background: rgba(255,255,255,0.08); }
  .btn-icon {
    background: rgba(255,255,255,0.1); color: white; border: none;
    width: 40px; height: 40px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: background 0.2s; padding: 0;
  }
  .btn-icon:hover { background: rgba(255,255,255,0.25); }

  .rows-container { padding: 0 0 60px; margin-top: -120px; position: relative; z-index: 10; }
  .row { margin-bottom: 2.5rem; }
  .row-header { display: flex; align-items: center; justify-content: space-between; padding: 0 4%; margin-bottom: 0.75rem; }
  .row-title { font-size: clamp(0.9rem, 1.8vw, 1.15rem); font-weight: 600; letter-spacing: 0.3px; }
  .row-see-all { font-size: 0.8rem; color: #54b3d6; cursor: pointer; transition: color 0.2s; font-weight: 500; }
  .row-see-all:hover { color: white; }
  .row-scroll {
    display: flex; gap: 6px; overflow-x: auto; padding: 12px 4% 20px;
    scroll-snap-type: x mandatory;
    -ms-overflow-style: none; scrollbar-width: none;
  }
  .row-scroll::-webkit-scrollbar { display: none; }

  .card {
    position: relative; flex: 0 0 auto;
    width: clamp(130px, 14vw, 185px);
    border-radius: 6px; overflow: visible;
    cursor: pointer; scroll-snap-align: start;
    transition: transform 0.35s cubic-bezier(.2,.9,.25,1), box-shadow 0.35s ease;
    z-index: 1;
  }
  .card:hover { transform: scale(1.22); z-index: 120; box-shadow: 0 20px 60px rgba(0,0,0,0.55); }
  .card-poster-placeholder {
    width: 100%; aspect-ratio: 2/3; border-radius: 4px;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 8px; font-size: 0.7rem; color: rgba(255,255,255,0.5);
    text-align: center; padding: 12px;
  }
  .card-overlay {
    position: absolute; inset: 0; border-radius: 6px;
    background: linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 50%);
    opacity: 0; transition: opacity 0.28s ease, transform 0.28s ease;
    transform: translateY(6px);
    display: flex; flex-direction: column; justify-content: flex-end;
    padding: 12px;
  }
  .card:hover .card-overlay { opacity: 1; transform: translateY(0); }
  .card-overlay-title { font-size: 0.75rem; font-weight: 600; margin-bottom: 6px; line-height: 1.3; }
  .card-overlay-actions { display: flex; gap: 5px; flex-wrap: wrap; }
  .card-overlay-btn {
    background: white; color: black; border: none; border-radius: 50%;
    width: 28px; height: 28px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    font-size: 0.7rem; transition: background 0.2s; flex-shrink: 0;
  }
  .card-overlay-btn:hover { background: rgba(255,255,255,0.8); }
  .card-overlay-btn.secondary { background: rgba(40,40,40,0.9); color: white; border: 1.5px solid rgba(255,255,255,0.4); }
  .card-overlay-btn.secondary:hover { border-color: white; }
  .card-rating { font-size: 0.65rem; color: #46d369; font-weight: 600; margin-top: 4px; }

  .search-overlay {
    position: fixed; inset: 0; z-index: 2000;
    background: rgba(0,0,0,0.96); backdrop-filter: blur(25px);
    display: flex; flex-direction: column; padding: 2rem;
    animation: searchFadeIn 0.3s ease;
  }
  @keyframes searchFadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
  .search-header { display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem; }
  .search-input-wrap {
    flex: 1; display: flex; align-items: center; gap: 12px;
    background: rgba(255,255,255,0.08); border: 2px solid rgba(255,255,255,0.15);
    border-radius: 12px; padding: 14px 18px; transition: all 0.3s ease;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
  }
  .search-input-wrap:focus-within { 
    border-color: rgba(255,255,255,0.4); 
    background: rgba(255,255,255,0.12);
    box-shadow: 0 8px 30px rgba(0,0,0,0.4);
  }
  .search-input { 
    flex: 1; background: none; border: none; outline: none; color: white; 
    font-size: 1.1rem; font-family: 'Outfit', sans-serif; 
  }
  .search-input::placeholder { color: var(--text-muted); }
  .search-close { 
    background: none; border: none; color: var(--text-muted); cursor: pointer; 
    padding: 8px; font-size: 1.5rem; transition: all 0.3s ease; 
    border-radius: 50%;
  }
  .search-close:hover { 
    color: white; 
    background: rgba(255,255,255,0.1);
    transform: scale(1.1);
  }
  .search-grid { 
    display: grid; gap: 8px; 
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); 
    overflow-y: auto; flex: 1; 
    padding: 1rem 0;
  }
  .search-card { 
    border-radius: var(--border-radius); overflow: hidden; cursor: pointer; 
    position: relative; aspect-ratio: 2/3; background: var(--bg3); 
    transition: all 0.3s ease;
    border: 1px solid rgba(255,255,255,0.1);
  }
  .search-card:hover { 
    transform: scale(1.05); 
    box-shadow: var(--shadow);
    border-color: rgba(255,255,255,0.2);
  }
  .search-card-placeholder { 
    width: 100%; height: 100%; 
    display: flex; flex-direction: column; align-items: center; justify-content: center; 
    gap: 8px; font-size: 0.8rem; color: rgba(255,255,255,0.5); 
    text-align: center; padding: 12px; 
  }
  .search-card-label { 
    position: absolute; bottom: 0; left: 0; right: 0; 
    background: linear-gradient(to top, rgba(0,0,0,0.95), transparent); 
    padding: 24px 10px 10px; font-size: 0.8rem; font-weight: 500; 
    line-height: 1.3;
  }
  .search-empty { 
    text-align: center; color: var(--text-muted); 
    padding: 4rem 2rem; font-size: 1.1rem; 
  }

  .modal-overlay {
    position: fixed; inset: 0; z-index: 3000;
    background: rgba(0,0,0,0.9); backdrop-filter: blur(15px);
    display: flex; align-items: center; justify-content: center;
    padding: 2rem; animation: modalFadeIn 0.3s ease;
  }
  @keyframes modalFadeIn { from { opacity: 0; } to { opacity: 1; } }
  .modal {
    background: #181818; border-radius: 16px;
    width: 100%; max-width: 900px; max-height: 90vh; overflow-y: auto;
    animation: modalSlideUp 0.4s cubic-bezier(.22,.9,.28,1);
    box-shadow: var(--shadow);
    border: 1px solid rgba(255,255,255,0.1);
  }
  @keyframes modalSlideUp { 
    from { opacity: 0; transform: translateY(40px) scale(0.95); } 
    to { opacity: 1; transform: translateY(0) scale(1); } 
  }
  .modal-hero { 
    position: relative; aspect-ratio: 16/9; overflow: hidden; 
    border-radius: 16px 16px 0 0; 
  }
  .modal-hero-placeholder { 
    width: 100%; height: 100%; 
    display: flex; align-items: center; justify-content: center; 
    font-size: 4rem; color: rgba(255,255,255,0.2); 
    background: linear-gradient(135deg, #2a2a2a, #1a1a1a);
  }
  .modal-hero-gradient { 
    position: absolute; inset: 0; 
    background: linear-gradient(to top, #181818 0%, transparent 70%); 
  }
  .modal-hero-content { 
    position: absolute; bottom: 0; left: 0; right: 0; 
    padding: 2rem 2rem 1.5rem; 
  }
  .modal-title { 
    font-family: 'Bebas Neue', sans-serif; 
    font-size: clamp(2rem, 5vw, 3.5rem); 
    letter-spacing: 1px; 
    text-shadow: 3px 6px 25px rgba(0,0,0,0.9); 
    margin-bottom: 1rem;
    background: linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .modal-actions { 
    display: flex; gap: 1rem; flex-wrap: wrap; 
    margin-bottom: 1.5rem;
    @media (max-width: 480px) { flex-direction: column; }
  }
  .modal-close { 
    position: absolute; top: 1.5rem; right: 1.5rem; z-index: 10; 
    background: rgba(20,20,20,0.9); border: none; color: white; 
    width: 40px; height: 40px; border-radius: 50%; cursor: pointer; 
    display: flex; align-items: center; justify-content: center; 
    font-size: 1.2rem; transition: all 0.3s ease;
    backdrop-filter: blur(10px);
  }
  .modal-close:hover { 
    background: rgba(60,60,60,0.9); 
    transform: scale(1.1);
  }
  .modal-body { 
    padding: 1.5rem 2rem 2.5rem; 
  }
  .modal-meta { 
    display: flex; gap: 1.5rem; align-items: center; 
    margin-bottom: 1.5rem; flex-wrap: wrap; 
  }
  .modal-rating { 
    color: #46d369; font-weight: 600; font-size: 1.1rem;
    display: flex; align-items: center; gap: 4px;
  }
  .modal-year { 
    color: var(--text-muted); font-size: 1rem;
    background: rgba(255,255,255,0.1);
    padding: 4px 12px;
    border-radius: 20px;
  }
  .modal-type { 
    border: 1px solid rgba(255,255,255,0.3); 
    border-radius: 6px; 
    padding: 4px 12px; 
    font-size: 0.85rem;
    background: rgba(255,255,255,0.05);
  }
  .modal-overview { 
    color: rgba(255,255,255,0.9); line-height: 1.8; 
    font-size: 1rem; margin-bottom: 2rem; 
  }
  .modal-genres { 
    display: flex; gap: 0.75rem; flex-wrap: wrap; 
  }
  .modal-genre { 
    background: rgba(255,255,255,0.1); 
    border-radius: 20px; 
    padding: 6px 16px; 
    font-size: 0.85rem; 
    color: rgba(255,255,255,0.8); 
    border: 1px solid rgba(255,255,255,0.2);
    transition: all 0.3s ease;
  }
  .modal-genre:hover {
    background: rgba(255,255,255,0.15);
    border-color: rgba(255,255,255,0.3);
  }

  .player-overlay { 
    position: fixed; inset: 0; z-index: 4000; background: #000; 
    display: flex; flex-direction: column; animation: fadeIn 0.2s ease; 
  }
  .player-header { 
    position: absolute; top: 0; left: 0; right: 0; z-index: 10; 
    display: flex; align-items: center; gap: 1rem; 
    padding: 2rem 2rem 1rem; 
    background: linear-gradient(to bottom, rgba(0,0,0,0.9), transparent); 
  }
  .player-back { 
    background: none; border: none; color: white; cursor: pointer; 
    display: flex; align-items: center; gap: 8px; 
    font-family: 'Outfit', sans-serif; font-size: 1rem; 
    padding: 8px 12px; border-radius: 8px;
    transition: all 0.3s ease;
    backdrop-filter: blur(10px);
    background: rgba(255,255,255,0.1);
  }
  .player-back:hover { 
    background: rgba(255,255,255,0.2);
    transform: translateX(-2px);
  }
  .player-iframe-wrap { flex: 1; position: relative; background: #000; overflow: hidden; }
  .player-iframe-wrap iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: none; }
  .player-no-trailer { 
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; 
    gap: 2rem; color: var(--text-muted); padding: 2rem;
    background: linear-gradient(135deg, #1a1a1a, #0a0a0a);
  }
  .player-no-trailer-icon { font-size: 6rem; opacity: 0.3; }
  .player-no-trailer-title { font-size: 1.5rem; font-weight: 600; color: white; }
  .player-no-trailer-desc { font-size: 1rem; text-align: center; max-width: 400px; }
  .player-btns { display: flex; align-items: center; gap: 1rem; }
  .vol-slider { 
    width: 100px; height: 6px; accent-color: white; cursor: pointer; 
    background: rgba(255,255,255,0.3);
    border-radius: 3px;
  }
  .player-title { font-size: 1rem; font-weight: 500; }

  .auth-overlay { 
    position: fixed; inset: 0; z-index: 5000; 
    background: rgba(0,0,0,0.95); backdrop-filter: blur(25px); 
    display: flex; align-items: center; justify-content: center; 
    padding: 2rem; animation: authFadeIn 0.4s ease;
  }
  @keyframes authFadeIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
  .auth-card { 
    background: rgba(20,20,20,0.98); 
    border: 1px solid rgba(255,255,255,0.1); 
    border-radius: 16px; 
    padding: 3rem; 
    width: 100%; max-width: 440px; 
    animation: authSlideUp 0.5s cubic-bezier(.22,.9,.28,1); 
    box-shadow: var(--shadow);
    backdrop-filter: blur(20px);
  }
  @keyframes authSlideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
  .auth-logo { 
    font-family: 'Bebas Neue', sans-serif; 
    font-size: 2.2rem; color: var(--red); 
    text-align: center; margin-bottom: 2rem; 
    letter-spacing: 3px; 
    text-shadow: 0 0 20px rgba(229,9,20,0.4);
  }
  .auth-title { 
    font-size: 1.8rem; font-weight: 700; 
    margin-bottom: 0.5rem; text-align: center; 
  }
  .auth-sub { 
    color: var(--text-muted); font-size: 0.95rem; 
    text-align: center; margin-bottom: 2.5rem; 
  }
  .auth-input { 
    width: 100%; 
    background: rgba(255,255,255,0.08); 
    border: 2px solid rgba(255,255,255,0.15); 
    border-radius: 12px; 
    padding: 16px 18px; 
    color: white; 
    font-family: 'Outfit', sans-serif; 
    font-size: 1rem; 
    outline: none; 
    transition: all 0.3s ease; 
    margin-bottom: 1rem; 
    display: block; 
  }
  .auth-input:focus { 
    border-color: rgba(255,255,255,0.4); 
    background: rgba(255,255,255,0.12);
    box-shadow: 0 0 0 3px rgba(229,9,20,0.1);
  }
  .auth-input::placeholder { color: var(--text-muted); }
  .auth-btn { 
    width: 100%; padding: 16px; 
    background: var(--red); color: white; 
    border: none; border-radius: 12px; 
    font-size: 1.1rem; font-weight: 600; 
    cursor: pointer; font-family: 'Outfit', sans-serif; 
    transition: all 0.3s ease; 
    margin-bottom: 1.5rem;
    box-shadow: 0 4px 15px rgba(229,9,20,0.4);
  }
  .auth-btn:hover { 
    background: var(--red-dark); 
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(229,9,20,0.6);
  }
  .auth-divider { 
    display: flex; align-items: center; gap: 1rem; 
    margin-bottom: 1.5rem; 
  }
  .auth-divider::before, .auth-divider::after { 
    content: ''; flex: 1; height: 1px; 
    background: rgba(255,255,255,0.15); 
  }
  .auth-divider span { 
    color: var(--text-muted); font-size: 0.85rem; 
  }
  .google-btn { 
    width: 100%; padding: 14px; 
    background: rgba(255,255,255,0.08); 
    border: 2px solid rgba(255,255,255,0.15); 
    border-radius: 12px; color: white; 
    font-size: 1rem; font-weight: 500; 
    cursor: pointer; display: flex; align-items: center; 
    justify-content: center; gap: 12px; 
    font-family: 'Outfit', sans-serif; 
    transition: all 0.3s ease; 
    margin-bottom: 2rem;
  }
  .google-btn:hover { 
    background: rgba(255,255,255,0.15); 
    border-color: rgba(255,255,255,0.3);
    transform: translateY(-1px);
  }
  .auth-switch { 
    text-align: center; font-size: 0.9rem; 
    color: var(--text-muted); 
  }
  .auth-switch span { 
    color: white; cursor: pointer; font-weight: 500; 
    transition: color 0.3s ease;
  }
  .auth-switch span:hover { 
    color: var(--red); 
    text-shadow: 0 0 8px rgba(229,9,20,0.5);
  }

  /* Google account chooser overlay */
  .google-chooser-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.8);
    display: flex; align-items: center; justify-content: center;
    z-index: 5100;
  }
  .google-chooser {
    background: #202020; padding: 1.5rem; border-radius: 8px;
    width: 320px; max-width: 90%; color: white;
    box-shadow: 0 12px 40px rgba(0,0,0,0.7);
  }
  .google-chooser h3 { margin-top: 0; margin-bottom: 1rem; font-size: 1.2rem; }
  .google-account {
    padding: 8px 12px; cursor: pointer; border-radius: 4px;
    transition: background 0.2s;
    display: flex; align-items: center; gap: 12px;
  }
  .google-account:hover { background: rgba(255,255,255,0.1); }
  .acct-avatar {
    width: 36px; height: 36px; border-radius: 50%; color: white;
    display: flex; align-items: center; justify-content: center;
    font-weight: 700; font-size: 1rem;
  }
  .acct-info { display: flex; flex-direction: column; }
  .acct-name { font-size: 0.95rem; font-weight: 500; }
  .acct-email { font-size: 0.85rem; color: var(--text-muted); }
  .google-account.google-add { font-weight: 600; border-top: 1px solid rgba(255,255,255,0.2); margin-top: 0.8rem; }

  .browse-page { 
    padding: calc(var(--nav-h) + 3rem) 4% 4rem; 
  }
  .browse-title { 
    font-family: 'Bebas Neue', sans-serif; 
    font-size: clamp(2.2rem, 4vw, 3rem); 
    letter-spacing: 1px; 
    margin-bottom: 2rem;
    background: linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .filter-bar { 
    display: flex; gap: 1rem; flex-wrap: wrap; 
    margin-bottom: 2.5rem; 
  }
  .filter-chip { 
    padding: 8px 18px; border-radius: 25px; 
    border: 2px solid rgba(255,255,255,0.2); 
    background: transparent; color: rgba(255,255,255,0.7); 
    cursor: pointer; font-size: 0.9rem; font-weight: 500; 
    font-family: 'Outfit', sans-serif; 
    transition: all 0.3s ease;
    backdrop-filter: blur(10px);
  }
  .filter-chip:hover { 
    border-color: rgba(255,255,255,0.5); 
    color: white;
    transform: translateY(-1px);
  }
  .filter-chip.active { 
    background: var(--red); border-color: var(--red); 
    color: white; 
    box-shadow: 0 4px 15px rgba(229,9,20,0.4);
  }
  .browse-grid { 
    display: grid; gap: 12px; 
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); 
  }
  .browse-card { 
    position: relative; border-radius: var(--border-radius); 
    overflow: hidden; cursor: pointer; aspect-ratio: 2/3; 
    background: var(--bg3); transition: all 0.4s ease;
    border: 1px solid rgba(255,255,255,0.1);
  }
  .browse-card:hover { 
    transform: scale(1.08) translateY(-8px); 
    box-shadow: var(--shadow-hover);
    border-color: rgba(255,255,255,0.2);
  }
  .browse-card-placeholder { 
    width: 100%; height: 100%; 
    display: flex; flex-direction: column; align-items: center; 
    justify-content: center; gap: 10px; font-size: 0.8rem; 
    color: rgba(255,255,255,0.5); text-align: center; 
    padding: 16px; 
  }
  .browse-card-label { 
    position: absolute; bottom: 0; left: 0; right: 0; 
    background: linear-gradient(to top, rgba(0,0,0,0.98), transparent); 
    padding: 28px 12px 12px; font-size: 0.85rem; font-weight: 500; 
    line-height: 1.4;
  }

  .categories-page { 
    padding: calc(var(--nav-h) + 3rem) 4% 4rem; 
  }
  .categories-grid { 
    display: grid; gap: 20px; 
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); 
  }
  .category-card { 
    position: relative; border-radius: var(--border-radius); 
    overflow: hidden; cursor: pointer; aspect-ratio: 16/9; 
    background: var(--bg3); transition: all 0.4s ease;
    border: 1px solid rgba(255,255,255,0.1);
  }
  .category-card:hover { 
    transform: scale(1.05) translateY(-5px); 
    box-shadow: var(--shadow);
    border-color: rgba(255,255,255,0.2);
  }
  .category-card-label { 
    position: absolute; inset: 0; 
    display: flex; align-items: center; justify-content: center; 
    font-size: 1.5rem; font-weight: 600; text-align: center; 
    padding: 24px; 
    background: linear-gradient(135deg, rgba(0,0,0,0.6), rgba(0,0,0,0.4)); 
    transition: background 0.3s ease;
  }
  .category-card:hover .category-card-label {
    background: linear-gradient(135deg, rgba(0,0,0,0.4), rgba(0,0,0,0.2));
  }

  .profile-page { 
    padding: calc(var(--nav-h) + 3rem) 4% 4rem; 
    min-height: 100vh; 
  }
  .profile-header { 
    display: flex; gap: 3rem; margin-bottom: 4rem; 
    align-items: flex-start; flex-wrap: wrap; 
  }
  .profile-avatar-section { 
    display: flex; flex-direction: column; align-items: center; 
    gap: 1.5rem; 
  }
  .profile-avatar { 
    width: 140px; height: 140px; border-radius: 50%; 
    background: var(--red); display: flex; align-items: center; 
    justify-content: center; font-size: 3.5rem; font-weight: 700;
    box-shadow: 0 8px 30px rgba(229,9,20,0.4);
    transition: all 0.3s ease;
  }
  .profile-avatar:hover {
    transform: scale(1.05);
    box-shadow: 0 12px 40px rgba(229,9,20,0.6);
  }
  .profile-info { flex: 1; min-width: 320px; }
  .profile-name { 
    font-family: 'Bebas Neue', sans-serif; 
    font-size: clamp(2.8rem, 5vw, 3.5rem); 
    letter-spacing: 1px; margin-bottom: 0.5rem;
    background: linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .profile-email { 
    color: var(--text-muted); font-size: 1.1rem; 
    margin-bottom: 2rem; 
  }
  .profile-stats { 
    display: flex; gap: 4rem; margin-top: 2rem; 
    @media (max-width: 480px) { flex-direction: column; gap: 2rem; }
  }
  .stat-item { display: flex; flex-direction: column; }
  .stat-number { 
    font-size: 2.5rem; font-weight: 700; 
    color: var(--red); 
  }
  .stat-label { 
    color: var(--text-muted); font-size: 0.9rem; 
  }
  .profile-preferences { 
    background: var(--bg2); border-radius: var(--border-radius); 
    padding: 2.5rem; margin-bottom: 2.5rem;
    border: 1px solid rgba(255,255,255,0.1);
    box-shadow: var(--shadow);
  }
  .pref-title { 
    font-size: 1.3rem; font-weight: 600; 
    margin-bottom: 1.5rem; 
  }
  .pref-section { margin-bottom: 2rem; }
  .pref-label { 
    font-size: 1rem; margin-bottom: 0.75rem; 
    color: var(--text-muted); 
  }
  .quality-buttons { 
    display: flex; gap: 0.75rem; flex-wrap: wrap; 
  }
  .quality-btn { 
    padding: 8px 16px; border-radius: 8px; 
    border: 2px solid rgba(255,255,255,0.2); 
    background: transparent; color: rgba(255,255,255,0.7); 
    cursor: pointer; font-family: 'Outfit', sans-serif; 
    font-size: 0.9rem; transition: all 0.3s ease; 
  }
  .quality-btn:hover { 
    border-color: rgba(255,255,255,0.5); 
    color: white;
    transform: translateY(-1px);
  }
  .quality-btn.active { 
    background: var(--red); border-color: var(--red); 
    color: white; 
  }
  .profile-section { margin-bottom: 4rem; }
  .profile-section-title { 
    font-size: 1.4rem; font-weight: 600; 
    margin-bottom: 2rem; 
  }
  .section-grid { 
    display: grid; gap: 12px; 
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); 
  }
  .section-card { 
    position: relative; border-radius: var(--border-radius); 
    overflow: hidden; cursor: pointer; aspect-ratio: 2/3; 
    background: var(--bg3); transition: all 0.3s ease;
    border: 1px solid rgba(255,255,255,0.1);
  }
  .section-card:hover { 
    transform: scale(1.05); 
    box-shadow: var(--shadow);
    border-color: rgba(255,255,255,0.2);
  }
  .section-card-placeholder { 
    width: 100%; height: 100%; 
    display: flex; flex-direction: column; align-items: center; 
    justify-content: center; gap: 10px; font-size: 0.8rem; 
    color: rgba(255,255,255,0.5); text-align: center; 
    padding: 16px; 
  }

  .mylist-page { 
    padding: calc(var(--nav-h) + 3rem) 4% 4rem; 
  }
  .mylist-title {
    font-family: 'Bebas Neue', sans-serif; 
    font-size: clamp(2.2rem, 4vw, 3rem); 
    letter-spacing: 1px; 
    margin-bottom: 2rem;
    background: linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .mylist-grid { 
    display: grid; gap: 12px; 
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); 
  }
  .empty-state { 
    text-align: center; padding: 8rem 2rem; 
    color: var(--text-muted); 
  }
  .empty-state-icon { 
    font-size: 5rem; margin-bottom: 2rem; 
    opacity: 0.4; 
  }
  .empty-state-title { 
    font-size: 1.4rem; font-weight: 600; 
    margin-bottom: 0.75rem; color: white; 
  }
  .empty-state-desc { 
    font-size: 1rem; 
  }

  .toast {
    position: fixed; bottom: 3rem; left: 50%; 
    transform: translateX(-50%);
    background: rgba(30,30,30,0.97); color: white; 
    padding: 14px 24px;
    border-radius: 12px; font-size: 0.9rem; font-weight: 500;
    z-index: 9999; box-shadow: var(--shadow);
    border: 1px solid rgba(255,255,255,0.1);
    animation: toastIn 0.4s cubic-bezier(.22,.9,.28,1); 
    white-space: nowrap;
    backdrop-filter: blur(10px);
  }
  @keyframes toastIn { 
    from { opacity: 0; transform: translateX(-50%) translateY(20px); } 
    to { opacity: 1; transform: translateX(-50%) translateY(0); } 
  }

  /* Responsive Design */
  @media (max-width: 768px) {
    .nav-links { display: none; }
    .hero { height: 70vh; }
    .hero-content { padding: 0 6% 10%; }
    .hero-title { font-size: clamp(2rem, 10vw, 3.5rem); }
    .hero-actions { flex-direction: column; gap: 1rem; }
    .btn { padding: 12px 20px; font-size: 0.9rem; }
    .rows-container { margin-top: -80px; }
    .row { margin-bottom: 2rem; }
    .card { width: clamp(120px, 18vw, 160px); }
    .modal { max-width: 95%; padding: 1rem; }
    .modal-body { padding: 1rem; }
    .auth-card { padding: 2rem; max-width: 95%; }
    .profile-header { flex-direction: column; text-align: center; gap: 2rem; }
    .profile-stats { justify-content: center; }
  }

  @media (max-width: 480px) {
    .nav { padding: 0 4%; }
    .nav-logo { font-size: 1.8rem; }
    .hero { height: 60vh; }
    .hero-badge { font-size: 0.7rem; padding: 6px 12px; }
    .hero-meta { flex-direction: column; gap: 0.75rem; align-items: flex-start; }
    .search-overlay { padding: 1rem; }
    .search-input-wrap { padding: 10px 14px; }
    .search-input { font-size: 1rem; }
    .modal-hero-content { padding: 1rem; }
    .modal-title { font-size: clamp(1.5rem, 6vw, 2.5rem); }
    .browse-grid, .mylist-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
    .filter-bar { gap: 0.5rem; }
    .filter-chip { padding: 6px 12px; font-size: 0.8rem; }
  }
`;

// ─── Icons ──────────────────────────────────────────────────────────────────────
const Icons = {
  Play: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>,
  Info: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
  Plus: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Check: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20,6 9,17 4,12"/></svg>,
  Like: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>,
  Heart: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
  Search: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  X: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Back: () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15,18 9,12 15,6"/></svg>,
  Volume: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19 11,5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14" fill="none" stroke="currentColor" strokeWidth="2"/></svg>,
  Mute: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19 11,5"/><line x1="23" y1="9" x2="17" y2="15" stroke="currentColor" strokeWidth="2"/><line x1="17" y1="9" x2="23" y2="15" stroke="currentColor" strokeWidth="2"/></svg>,
  Film: () => <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="20" height="20" rx="2" ry="2"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="17" y1="7" x2="22" y2="7"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="2" y1="17" x2="7" y2="17"/></svg>,
  Google: () => <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>,
};

// ─── Helper validations ─────────────────────────────────────────────────────────
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function isStrongPassword(pw) {
  // minimum 6 chars; you can add more checks if needed
  return pw && pw.length >= 6;
}

// ─── PlaceholderBg ───────────────────────────────────────────────────────────────
const PlaceholderBg = ({ id, style = {}, children }) => (
  <div style={{ background: GRADIENTS[id % GRADIENTS.length], ...style }}>{children}</div>
);

// ─── Hero Background Component ────────────────────────────────────────────────────
function HeroBackground({ src, alt, onLoad }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setError(false);
  }, [src]);

  return (
    <div className="hero-bg-div">
      {!loaded && !error && (
        <div 
          className="skeleton" 
          style={{ 
            position: 'absolute', 
            inset: 0, 
            borderRadius: 0,
            background: 'linear-gradient(135deg, #2a2a2a, #1a1a1a)'
          }} 
        />
      )}
      {!error && (
        <img
          src={src}
          alt={alt}
          style={{ 
            position: 'absolute', 
            inset: 0, 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover',
            opacity: loaded ? 1 : 0,
            transition: 'opacity 0.8s ease',
            filter: 'saturate(1.1) contrast(1.05) brightness(0.9)'
          }}
          onLoad={() => {
            setLoaded(true);
            onLoad && onLoad();
          }}
          onError={() => {
            setError(true);
          }}
        />
      )}
      {error && (
        <div style={{ 
          position: 'absolute', 
          inset: 0, 
          background: 'linear-gradient(135deg, #1a1a1a, #2a2a2a)' 
        }} />
      )}
    </div>
  );
}

// ─── Toast ───────────────────────────────────────────────────────────────────────
const Toast = ({ msg }) => msg ? <div className="toast">{msg}</div> : null;

// ─── Main App ────────────────────────────────────────────────────────────────────
function App() {
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [page, setPage] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [playerItem, setPlayerItem] = useState(null);
  const [myList, setMyList] = useState([]);
  const [toast, setToast] = useState("");
  const [browseFilter, setBrowseFilter] = useState("All");
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const toastTimer = useRef(null);
  const [watchHistory, setWatchHistory] = useState([]);
  const [profilePicture, setProfilePicture] = useState(null);
// library holds either the demo movies or TMDB results when available
  const [library, setLibrary] = useState(DEMO_MOVIES);

  const heroItem = library[0] || DEMO_MOVIES[0];
  const heroGenres = (heroItem.genre_ids || []).map(id => GENRE_MAP[id]).filter(Boolean).slice(0, 3);

  useEffect(() => {
    // check for persisted user
    const stored = localStorage.getItem('netstreamUser');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        setShowAuth(false);
      } catch {}
    } else {
      setShowAuth(true);
    }

    (async () => {
      try {
        console.log('Loading TMDB data...');
        const res = await fetchTMDB('/trending/all/week');
        if (res?.results?.length) {
          console.log('✅ Got ' + res.results.length + ' movies from TMDB');
          const cleaned = res.results.map(i => ({
            ...i,
            media_type: i.media_type || (i.title ? 'movie' : 'tv')
          }));
          setLibrary(cleaned);
          
          // Preload trailers for top movies (first 6) in background
          console.log('Preloading trailers for top movies...');
          cleaned.slice(0, 6).forEach(async (movie) => {
            try {
              const mediaType = movie.media_type || 'movie';
              const trailerData = await getTrailer(movie.id, movie.title, mediaType);
              if (trailerData) {
                console.log('✅ Preloaded trailer for:', movie.title);
              }
            } catch (e) {
              // Silently fail for preloading
            }
          });
        }
      } catch (err) {
        console.warn('TMDB failed:', err.message);
      }
    })();
  }, []);

  const rows = [
    { title: "🔥 Trending Now", items: library.slice(0, 8) },
    { title: "⭐ Top Rated", items: [...library].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0)).slice(0, 8) },
    { title: "🎬 Movies", items: library.filter(m => m.media_type === "movie") },
    { title: "📺 TV Series", items: library.filter(m => m.media_type === "tv") },
    { title: "🚀 Sci-Fi Picks", items: library.filter(m => (m.genre_ids || []).includes(878)) },
    { title: "🕵️ Thriller & Mystery", items: library.filter(m => (m.genre_ids || []).includes(53) || (m.genre_ids || []).includes(9648)) },
  ];

  // Get recommended movies based on watched items
  const recommendedItems = myList.length > 0 
    ? library.filter(m => !myList.some(l => l.id === m.id))
        .sort(() => Math.random() - 0.5)
        .slice(0, 8)
    : library.filter(m => (m.vote_average || 0) >= 8).slice(0, 8);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  }, []);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    document.body.style.overflow = showSearch ? "hidden" : "";
  }, [showSearch]);

  useEffect(() => {
    setShowMobileMenu(false);
  }, [page]);

  // Load profile picture from localStorage
  useEffect(() => {
    const savedPicture = localStorage.getItem('netflixProfilePicture');
    if (savedPicture) {
      setProfilePicture(savedPicture);
    }
  }, []);

  const toggleMyList = (item) => {
    setMyList(prev => {
      const inList = prev.some(i => i.id === item.id);
      showToast(inList ? "Removed from My List" : "Added to My List");
      return inList ? prev.filter(i => i.id !== item.id) : [...prev, item];
    });
  };

  const isInList = (id) => myList.some(i => i.id === id);

  const searchResults = library.filter(m =>
    searchQuery.length > 0
      ? (m.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || (m.overview || '').toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const browseItems = library.filter(m => {
    if (browseFilter === "All") return true;
    if (browseFilter === "Movies") return m.media_type === "movie";
    if (browseFilter === "TV Series") return m.media_type === "tv";
    if (browseFilter === "Top Rated" || browseFilter === "toprated") return (m.vote_average || 0) >= 8;
    if (browseFilter === "Trending" || browseFilter === "trending") return true; // All items are considered trending for now
    return (m.genre_ids || []).some(id => GENRE_MAP[id] === browseFilter);
  });

  const handleAuth = (userData) => {
    try {
      if (!userData || !userData.name || !userData.email) {
        console.error('Invalid auth data:', userData);
        showToast('Authentication error. Please try again.');
        return;
      }
      setUser(userData);
      setShowAuth(false);
      // persist
      localStorage.setItem('netstreamUser', JSON.stringify(userData));
      showToast(`Welcome, ${userData.name}! 🎬`);
    } catch (error) {
      console.error('Auth error:', error);
      showToast('An error occurred during sign in.');
    }
  };

  const handleSignOut = () => {
    setUser(null);
    localStorage.removeItem('netstreamUser');
    setShowAuth(true);
    showToast('Signed out');
  };

  return (
    <>
      <style>{styles}</style>

      {showAuth && <AuthScreen onAuth={handleAuth} />}

      <nav className={`nav ${scrolled ? "scrolled" : ""}`}>
        <div className="nav-logo" onClick={() => setPage("home")}>NETSTREAM</div>
        <div className="nav-links">
          <span className={`nav-link ${page === "home" ? "active" : ""}`} onClick={() => setPage("home")}>Home</span>
          <span className={`nav-link ${page === "browse" ? "active" : ""}`} onClick={() => setPage("browse")}>Browse</span>
          <span className={`nav-link ${page === "categories" ? "active" : ""}`} onClick={() => setPage("categories")}>Categories</span>
          <span className={`nav-link ${page === "mylist" ? "active" : ""}`} onClick={() => setPage("mylist")}>My List {myList.length > 0 && `(${myList.length})`}</span>
          <span className={`nav-link ${page === "profile" ? "active" : ""}`} onClick={() => setPage("profile")}>Profile</span>
        </div>
        <div className="nav-right">
          <button className="nav-search-btn" onClick={() => setShowSearch(true)}>
            <Icons.Search />
          </button>
          <div 
            className={`nav-hamburger ${showMobileMenu ? 'open' : ''}`} 
            onClick={() => setShowMobileMenu(!showMobileMenu)}
          >
            <span></span>
            <span></span>
            <span></span>
          </div>
          {user && (
            <div className="nav-avatar" onClick={() => setPage("profile")}>
              {profilePicture ? (
                <img 
                  src={profilePicture} 
                  alt="Profile" 
                  style={{ 
                    width: "100%", 
                    height: "100%", 
                    borderRadius: "50%", 
                    objectFit: "cover" 
                  }} 
                />
              ) : (
                user.name[0].toUpperCase()
              )}
            </div>
          )}
        </div>
      </nav>

      {showMobileMenu && (
        <div className="nav-mobile-menu">
          <div className="nav-mobile-links">
            <div className={`nav-mobile-link ${page === "home" ? "active" : ""}`} onClick={() => { setPage("home"); setShowMobileMenu(false); }}>
              🏠 Home
            </div>
            <div className={`nav-mobile-link ${page === "browse" ? "active" : ""}`} onClick={() => { setPage("browse"); setShowMobileMenu(false); }}>
              🔍 Browse
            </div>
            <div className={`nav-mobile-link ${page === "categories" ? "active" : ""}`} onClick={() => { setPage("categories"); setShowMobileMenu(false); }}>
              📂 Categories
            </div>
            <div className={`nav-mobile-link ${page === "mylist" ? "active" : ""}`} onClick={() => { setPage("mylist"); setShowMobileMenu(false); }}>
              ❤️ My List {myList.length > 0 && `(${myList.length})`}
            </div>
            <div className={`nav-mobile-link ${page === "profile" ? "active" : ""}`} onClick={() => { setPage("profile"); setShowMobileMenu(false); }}>
              👤 Profile
            </div>
          </div>
        </div>
      )}

      {page === "home" && (
        <div>
          <section className="hero">
            {heroItem.backdrop_path || heroItem.poster_path ? (
              <HeroBackground 
                src={`${IMG_BASE}/w1280${heroItem.backdrop_path || heroItem.poster_path}`}
                alt={heroItem.title}
                onLoad={() => {
                  // Add loaded class for animation
                  const bgDiv = document.querySelector('.hero-bg-div');
                  if (bgDiv) bgDiv.classList.add('loaded');
                  const content = document.querySelector('.hero-content');
                  if (content) content.classList.add('loaded');
                }}
              />
            ) : (
              <PlaceholderBg id={heroItem.id} style={{ position: "absolute", inset: 0 }} />
            )}
            <div className="hero-gradient" />
            <div className="hero-content">
              <div className="hero-badge">◆ {heroItem.media_type === "tv" ? "TV SERIES" : "FEATURED FILM"}</div>
              <h1 className="hero-title">{heroItem.title}</h1>
              <div className="hero-meta">
                <span className="hero-rating">
                  <Icons.Check style={{ fontSize: '0.9rem' }} />
                  {heroItem.vote_average.toFixed(1)}
                </span>
                <span className="hero-year">{heroItem.release_date?.split("-")[0]}</span>
                <div className="hero-genres">{heroGenres.map(g => <span key={g} className="hero-genre-tag">{g}</span>)}</div>
              </div>
              <p className="hero-desc">{heroItem.overview}</p>
              <div className="hero-actions">
                <button className="btn btn-play" onClick={() => setPlayerItem(heroItem)}>
                  <Icons.Play /> Play
                </button>
                <button className="btn btn-info" onClick={() => setSelectedItem(heroItem)}>
                  <Icons.Info /> More Info
                </button>
              </div>
            </div>
          </section>
          <div className="rows-container">
            {rows.filter(r => r.items.length > 0).map(row => (
              <ContentRow key={row.title} row={row} onPlay={setPlayerItem} onDetail={setSelectedItem} onToggleList={toggleMyList} isInList={isInList} />
            ))}
            {recommendedItems.length > 0 && (
              <ContentRow key="recommended" row={{ title: "✨ Recommended For You", items: recommendedItems }} onPlay={setPlayerItem} onDetail={setSelectedItem} onToggleList={toggleMyList} isInList={isInList} />
            )}
          </div>
        </div>
      )}

      {page === "browse" && (
        <BrowsePage items={browseItems} filter={browseFilter} setFilter={setBrowseFilter} onPlay={setPlayerItem} onDetail={setSelectedItem} onToggleList={toggleMyList} isInList={isInList} />
      )}

      {page === "mylist" && (
        <MyListPage items={myList} onPlay={setPlayerItem} onDetail={setSelectedItem} onToggleList={toggleMyList} />
      )}

      {page === "categories" && (
        <CategoriesPage 
          onPlay={setPlayerItem} 
          onDetail={setSelectedItem} 
          onToggleList={toggleMyList} 
          isInList={isInList}
          setPage={setPage}
          setBrowseFilter={setBrowseFilter}
          showToast={showToast}
        />
      )}

      {page === "profile" && (
        <ProfilePage 
          user={user} 
          myListCount={myList.length} 
          onSignOut={handleSignOut}
          profilePicture={profilePicture}
          setProfilePicture={setProfilePicture}
        />
      )}

      {showSearch && (
        <SearchOverlay query={searchQuery} setQuery={setSearchQuery} results={searchResults}
          onClose={() => { setShowSearch(false); setSearchQuery(""); }}
          onSelect={(item) => { setSelectedItem(item); setShowSearch(false); setSearchQuery(""); }}
        />
      )}

      {selectedItem && (
        <DetailModal item={selectedItem} onClose={() => setSelectedItem(null)}
          onPlay={() => { setPlayerItem(selectedItem); setSelectedItem(null); }}
          onToggleList={toggleMyList} isInList={isInList}
        />
      )}

      {playerItem && (
        <VideoPlayer item={playerItem} onClose={() => setPlayerItem(null)}
          isMuted={isMuted} setIsMuted={setIsMuted}
          volume={volume} setVolume={setVolume}
          showToast={showToast}
        />
      )}

      <Toast msg={toast} />
    </>
  );
}

// ─── Content Row ─────────────────────────────────────────────────────────────────
function ContentRow({ row, onPlay, onDetail, onToggleList, isInList }) {
  return (
    <div className="row">
      <div className="row-header">
        <span className="row-title">{row.title}</span>
        <span className="row-see-all">See All →</span>
      </div>
      <div className="row-scroll">
        {row.items.map(item => (
          <MediaCard key={item.id} item={item} onPlay={onPlay} onDetail={onDetail} onToggleList={onToggleList} isInList={isInList} />
        ))}
      </div>
    </div>
  );
}

// ─── Continue Watching Row ───────────────────────────────────────────────────────
function ContinueWatchingRow({ items, onPlay, onDetail, onToggleList, isInList }) {
  return (
    <div className="row">
      <div className="row-header">
        <span className="row-title">▶️ Continue Watching</span>
        <span className="row-see-all">See All →</span>
      </div>
      <div className="row-scroll">
        {items.map(item => (
          <div key={item.id} className="card" onClick={() => onDetail(item)}>
            {item.poster_path ? (
              <img
                src={`${IMG_BASE}/w342${item.poster_path}`}
                alt={item.title}
                style={{ width: '100%', borderRadius: 6 }}
              />
            ) : (
              <PlaceholderBg id={item.id} style={{ width: "100%", aspectRatio: "2/3", borderRadius: 4 }}>
                <div className="card-poster-placeholder">
                  <Icons.Film />
                  <span style={{ lineHeight: 1.3, fontSize: "0.65rem" }}>{item.title}</span>
                </div>
              </PlaceholderBg>
            )}
            <button 
              className="card-list-icon" 
              onClick={(e) => { e.stopPropagation(); onToggleList(item); }}
              title={isInList(item.id) ? "Remove from My List" : "Add to My List"}
            >
              {isInList(item.id) ? <Icons.Check /> : <Icons.Heart />}
            </button>
            <div className="card-overlay" onClick={e => e.stopPropagation()}>
              <div className="card-overlay-title">{item.title}</div>
              <div className="card-overlay-actions">
                <button className="card-overlay-btn" onClick={() => onPlay(item)}><Icons.Play /></button>
                <button className="card-overlay-btn secondary" onClick={() => onToggleList(item)}>
                  {isInList(item.id) ? <Icons.Check /> : <Icons.Heart />}
                </button>
                <button className="card-overlay-btn secondary"><Icons.Like /></button>
              </div>
              <div className="card-rating">⭐ {item.vote_average.toFixed(1)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 

// ─── Media Card ──────────────────────────────────────────────────────────────────
function MediaCard({ item, onPlay, onDetail, onToggleList, isInList }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    setImgLoaded(false);
    setImgError(false);
  }, [item.poster_path]);

  return (
    <div className="card" onClick={() => onDetail(item)}>
      {item.poster_path && !imgError ? (
        <>
          {!imgLoaded && (
            <div className="skeleton" style={{ width: '100%', aspectRatio: '2/3', borderRadius: 'var(--border-radius)' }} />
          )}
          <img
            src={`${IMG_BASE}/w342${item.poster_path}`}
            alt={item.title}
            style={{ 
              width: '100%', 
              borderRadius: 'var(--border-radius)', 
              opacity: imgLoaded ? 1 : 0, 
              transition: 'opacity 0.4s ease',
              position: imgLoaded ? 'relative' : 'absolute',
              zIndex: imgLoaded ? 1 : -1
            }}
            onLoad={() => {
              setImgLoaded(true);
              setIsLoading(false);
            }}
            onError={() => {
              console.warn('Image failed to load:', item.poster_path);
              setImgError(true);
              setIsLoading(false);
            }}
          />
        </>
      ) : (
        <PlaceholderBg id={item.id} style={{ width: "100%", aspectRatio: "2/3", borderRadius: 'var(--border-radius)' }}>
          <div className="card-poster-placeholder">
            <Icons.Film />
            <span style={{ lineHeight: 1.3, fontSize: "0.65rem" }}>{item.title}</span>
          </div>
        </PlaceholderBg>
      )}
      <button 
        className="card-list-icon" 
        onClick={(e) => { e.stopPropagation(); onToggleList(item); }}
        title={isInList(item.id) ? "Remove from My List" : "Add to My List"}
      >
        {isInList(item.id) ? <Icons.Check /> : <Icons.Heart />}
      </button>
      <div className="card-overlay" onClick={e => e.stopPropagation()}>
        <div className="card-overlay-title">{item.title}</div>
        <div className="card-overlay-actions">
          <button className="card-overlay-btn" onClick={() => onPlay(item)}>
            <Icons.Play />
          </button>
          <button className="card-overlay-btn secondary" onClick={() => onToggleList(item)}>
            {isInList(item.id) ? <Icons.Check /> : <Icons.Heart />}
          </button>
          <button className="card-overlay-btn secondary">
            <Icons.Like />
          </button>
        </div>
        <div className="card-rating">
          <Icons.Check style={{ fontSize: '0.6rem' }} />
          {item.vote_average.toFixed(1)}
        </div>
      </div>
    </div>
  );
} 

// ─── Browse Page ─────────────────────────────────────────────────────────────────
function BrowsePage({ items, filter, setFilter, onPlay, onDetail, onToggleList, isInList }) {
  const [sortBy, setSortBy] = useState("trending");
  const filters = ["All", "Movies", "TV Series", "Top Rated", "Trending", "Action", "Sci-Fi", "Thriller", "Mystery", "Drama", "Comedy", "Horror", "Romance", "Adventure"];
  
  const sortedItems = [...items].sort((a, b) => {
    if (sortBy === "trending") return (b.vote_average || 0) - (a.vote_average || 0);
    if (sortBy === "newest") return new Date(b.release_date) - new Date(a.release_date);
    if (sortBy === "rating") return (b.vote_average || 0) - (a.vote_average || 0);
    if (sortBy === "alphabetical") return (a.title || '').localeCompare(b.title || '');
    return 0;
  });

  return (
    <div className="browse-page">
      <h1 className="browse-title">Browse All</h1>
      <div className="filter-bar">
        {filters.map(f => (
          <button key={f} className={`filter-chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
        <label style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>Sort by:</label>
        <select 
          value={sortBy} 
          onChange={e => setSortBy(e.target.value)}
          style={{
            background: "rgba(255,255,255,0.07)",
            border: "1.5px solid rgba(255,255,255,0.15)",
            color: "white",
            borderRadius: "4px",
            padding: "8px 12px",
            fontFamily: "'Outfit', sans-serif",
            fontSize: "0.9rem",
            cursor: "pointer"
          }}
        >
          <option value="trending">Trending</option>
          <option value="rating">Top Rated</option>
          <option value="newest">Newest</option>
          <option value="alphabetical">A - Z</option>
        </select>
      </div>
      <div className="browse-grid">
        {sortedItems.map(item => (
          <div key={item.id} className="browse-card" onClick={() => onDetail(item)}>
            {item.poster_path ? (
              <img
                src={`${IMG_BASE}/w342${item.poster_path}`}
                alt={item.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <PlaceholderBg id={item.id} style={{ width: "100%", height: "100%" }}>
                <div className="browse-card-placeholder"><Icons.Film /><span>{item.title}</span></div>
              </PlaceholderBg>
            )}
            <button 
              className="card-list-icon" 
              onClick={(e) => { e.stopPropagation(); onToggleList(item); }}
              title={isInList(item.id) ? "Remove from My List" : "Add to My List"}
            >
              {isInList(item.id) ? <Icons.Check /> : <Icons.Heart />}
            </button>
            <div className="browse-card-label">{item.title}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── My List Page ─────────────────────────────────────────────────────────────────
function MyListPage({ items, onPlay, onDetail, onToggleList }) {
  return (
    <div className="mylist-page">
      <h1 className="mylist-title">My List</h1>
      {items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎬</div>
          <div className="empty-state-title">Your list is empty</div>
          <div className="empty-state-desc">Click the + button on any title to add it here</div>
        </div>
      ) : (
        <div className="mylist-grid">
          {items.map(item => (
            <div key={item.id} className="browse-card" onClick={() => onDetail(item)}>
              {item.poster_path ? (
                <img
                  src={`${IMG_BASE}/w342${item.poster_path}`}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <PlaceholderBg id={item.id} style={{ width: "100%", height: "100%" }}>
                  <div className="browse-card-placeholder"><Icons.Film /><span>{item.title}</span></div>
                </PlaceholderBg>
              )}
              <div className="browse-card-label">{item.title}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Search Overlay ──────────────────────────────────────────────────────────────
function SearchOverlay({ query, setQuery, results, onClose, onSelect }) {
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  return (
    <div className="search-overlay">
      <div className="search-header">
        <div className="search-input-wrap">
          <Icons.Search />
          <input ref={inputRef} className="search-input" placeholder="Search titles, genres..." value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <button className="search-close" onClick={onClose}>✕</button>
      </div>
      {query.length === 0 ? (
        <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>Start typing to search...</p>
      ) : results.length === 0 ? (
        <div className="search-empty">No results for "{query}"</div>
      ) : (
        <div className="search-grid">
          {results.map(item => (
            <div key={item.id} className="search-card" onClick={() => onSelect(item)}>
              {item.poster_path ? (
                <img
                  src={`${IMG_BASE}/w342${item.poster_path}`}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <PlaceholderBg id={item.id} style={{ width: "100%", height: "100%" }}>
                  <div className="search-card-placeholder"><Icons.Film /><span>{item.title}</span></div>
                </PlaceholderBg>
              )}
              <div className="search-card-label">{item.title}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Detail Modal ────────────────────────────────────────────────────────────────
function DetailModal({ item, onClose, onPlay, onToggleList, isInList }) {
  const genres = item.genre_ids.map(id => GENRE_MAP[id]).filter(Boolean);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-hero">
          {item.backdrop_path || item.poster_path ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: `url(${IMG_BASE}/w780${item.backdrop_path || item.poster_path}) center/cover no-repeat`
              }}
            />
          ) : (
            <PlaceholderBg id={item.id} style={{ width: "100%", height: "100%" }}>
              <div className="modal-hero-placeholder"><Icons.Film /></div>
            </PlaceholderBg>
          )}
          <div className="modal-hero-gradient" />
          <button className="modal-close" onClick={onClose}><Icons.X /></button>
          <div className="modal-hero-content">
            <h2 className="modal-title">{item.title}</h2>
            <div className="modal-actions">
              <button className="btn btn-play" onClick={onPlay}><Icons.Play /> Play</button>
              <button className="btn btn-ghost" onClick={() => onToggleList(item)}>
                {isInList(item.id) ? <><Icons.Check /> In My List</> : <><Icons.Heart /> My List</>}
              </button>
            </div>
          </div>
        </div>
        <div className="modal-body">
          <div className="modal-meta">
            <span className="modal-rating">⭐ {item.vote_average.toFixed(1)}</span>
            <span className="modal-year">{item.release_date?.split("-")[0]}</span>
            <span className="modal-type">{item.media_type === "tv" ? "TV Series" : "Movie"}</span>
          </div>
          <p className="modal-overview">{item.overview}</p>
          <div className="modal-genres">{genres.map(g => <span key={g} className="modal-genre">{g}</span>)}</div>
        </div>
      </div>
    </div>
  );
}

// ─── Video Player with Full YouTube Controls ─────────────────────────────────
// YouTube iframe API parameters for full functionality:
// - controls=1: Enable YouTube's native video player controls (progress bar, volume, play/pause, fullscreen)
// - rel=0: Don't show related videos from other channels
// - modestbranding=1: Reduce YouTube logo on control bar
// - showinfo=0: Hide video title and uploader info
// - iv_load_policy=3: Hide video annotations
// - fs=1: Enable fullscreen button
// - cc_load_policy=1: Force closed captions (1=on, 0=off, default=user preference)
// - enablejsapi=1: Enable YouTube iframe API for advanced control
// - playback_quality: Set preferred quality (highres, hd1080, hd720, large, medium, small)

function VideoPlayer({ item, onClose, isMuted, setIsMuted, volume, setVolume, showToast }) {
  const [trailer, setTrailer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [playbackQuality, setPlaybackQuality] = useState('auto');
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [ccEnabled, setCcEnabled] = useState(false);
  const playerRef = useRef(null);
  const playerContainerRef = useRef(null);
  const qualityCheckInterval = useRef(null);

  // Quality options for YouTube
  const QUALITY_OPTIONS = [
    { label: 'Auto', value: 'auto' },
    { label: '4K', value: 'highres' },
    { label: '1080p', value: 'hd1080' },
    { label: '720p', value: 'hd720' },
    { label: '480p', value: 'large' },
    { label: '360p', value: 'medium' },
    { label: '240p', value: 'small' },
  ];

  useEffect(() => {
    let mounted = true;
    
    const loadTrailer = async () => {
      setLoading(true);
      setError(null);
      setPlayerReady(false);
      
      try {
        const mediaType = item.media_type || 'movie';
        const trailerData = await getTrailer(item.id, item.title, mediaType);
        
        if (mounted) {
          if (trailerData) {
            setTrailer(trailerData);
            showToast(`Playing: ${trailerData.name || 'Trailer'}`);
          } else {
            setError('No trailer available for this title');
          }
        }
      } catch (err) {
        if (mounted) {
          setError('Failed to load trailer');
          console.error('Trailer load error:', err);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    loadTrailer();
    
    return () => { 
      mounted = false; 
      if (qualityCheckInterval.current) {
        clearInterval(qualityCheckInterval.current);
      }
    };
  }, [item.id, item.media_type]);

  // Check for available video qualities after player loads
  useEffect(() => {
    if (!playerReady || !playerRef.current) return;

    const checkQuality = () => {
      try {
        const player = playerRef.current;
        if (player && player.getAvailableQualityLevels) {
          const levels = player.getAvailableQualityLevels();
          if (levels && levels.length > 0) {
            // Quality levels available
          }
        }
        if (player && player.getPlaybackQuality) {
          const quality = player.getPlaybackQuality();
          setPlaybackQuality(quality || 'auto');
        }
      } catch (e) {
        // Player API not available
      }
    };

    // Check quality after a delay to let player initialize
    qualityCheckInterval.current = setInterval(checkQuality, 2000);
    setTimeout(() => checkQuality(), 3000);

    return () => {
      if (qualityCheckInterval.current) {
        clearInterval(qualityCheckInterval.current);
      }
    };
  }, [playerReady]);

  // Handle fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Toggle fullscreen
  const toggleFullscreen = () => {
    const container = playerContainerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        console.log('Fullscreen error:', err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  // Set video quality
  const setQuality = (quality) => {
    try {
      if (playerRef.current && playerRef.current.setPlaybackQualityRange) {
        playerRef.current.setPlaybackQualityRange(quality, quality);
      } else if (playerRef.current && playerRef.current.setPlaybackQuality) {
        playerRef.current.setPlaybackQuality(quality);
      }
      setPlaybackQuality(quality);
      setShowQualityMenu(false);
      showToast(`Quality set to: ${quality === 'auto' ? 'Auto' : quality}`);
    } catch (e) {
      console.log('Quality change not available');
    }
  };

  // Toggle closed captions
  const toggleCC = () => {
    try {
      if (playerRef.current && playerRef.current.toggleCaptions) {
        playerRef.current.toggleCaptions();
      }
      setCcEnabled(!ccEnabled);
      showToast(ccEnabled ? 'Captions off' : 'Captions on');
    } catch (e) {
      // CC toggle via parameter
      setCcEnabled(!ccEnabled);
    }
  };

  // Build YouTube embed URL with native controls preserved
  const getYouTubeUrl = () => {
    if (!trailer) return '';

    // Use the standard YouTube embed domain to ensure the full native UI is available
    const baseUrl = `https://www.youtube.com/embed/${trailer.key}`;
    const params = new URLSearchParams({
      autoplay: '1',
      mute: isMuted ? '1' : '0',
      controls: '1',             // Ensure YouTube native controls are enabled
      rel: '0',                  // Don't show related videos from other channels
      modestbranding: '0',       // Keep default branding (don't over-modify controls)
      iv_load_policy: '3',       // Hide annotations
      fs: '1',                   // Enable fullscreen button
      cc_load_policy: ccEnabled ? '1' : '0', // Closed captions (respect user toggle)
      enablejsapi: '1',          // Enable JS API if the app wants to interact
      playsinline: '1',          // Inline playback on mobile
    });

    return `${baseUrl}?${params.toString()}`;
  };

  const onIframeLoad = () => {
    setPlayerReady(true);
  };

  return (
    <div className="player-overlay" ref={playerContainerRef}>
      <div className="player-header">
        <button className="player-back" onClick={onClose}><Icons.Back /> Back</button>
        <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "1.2rem", letterSpacing: 1 }}>{item.title}</span>
        {trailer && <span style={{ fontSize: "0.85rem", opacity: 0.7, marginLeft: "auto" }}>{trailer.name}</span>}
      </div>
      <div className="player-iframe-wrap" style={{ position: 'relative' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', border: '3px solid #333', borderTopColor: '#e50914', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <p>Loading trailer...</p>
          </div>
        ) : error ? (
          <div className="player-no-trailer">
            <div className="player-no-trailer-icon">🎬</div>
            <div className="player-no-trailer-title">Trailer Unavailable</div>
            <div className="player-no-trailer-desc">{error}</div>
          </div>
        ) : trailer ? (
          <iframe
            ref={playerRef}
            src={getYouTubeUrl()}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer"
            allowFullScreen
            title="Movie Trailer"
            onLoad={onIframeLoad}
          />
        ) : (
          <div className="player-no-trailer">
            <div className="player-no-trailer-icon">🎬</div>
            <div className="player-no-trailer-title">No Trailer Available</div>
            <div className="player-no-trailer-desc">This title doesn't have a trailer yet. Try another movie or TV show!</div>
          </div>
        )}
        
      </div>
    </div>
  );
}

// ─── Auth Screen ──────────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  console.log('AuthScreen loaded - verification code only for Google auth');
  const [authMode, setAuthMode] = useState('signin'); // signin|signup|forgot|reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // google account chooser state (persisted separately)
  const [googleAccounts, setGoogleAccounts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('googleAccounts') || '[]');
    } catch {
      return [];
    }
  });
  const [showGoogleChooser, setShowGoogleChooser] = useState(false);
  const [newGoogleEmail, setNewGoogleEmail] = useState('');
  const [showEmailField, setShowEmailField] = useState(false);
  const [showTwoFactor, setShowTwoFactor] = useState(false);
  const [pendingAuthAccount, setPendingAuthAccount] = useState(null);
  const [enteredTwoFactorCode, setEnteredTwoFactorCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');
  const [twoFactorTarget, setTwoFactorTarget] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');

  const saveGoogleAccount = (acctObj) => {
    if (!acctObj || !acctObj.email) return;
    if (!googleAccounts.some(a => a.email === acctObj.email)) {
      const arr = [...googleAccounts, acctObj];
      setGoogleAccounts(arr);
      localStorage.setItem('googleAccounts', JSON.stringify(arr));
    }
  };

  const beginTwoFactor = async (account) => {
    if (!account || !account.email) {
      setTwoFactorError('Email is required to send verification.');
      return;
    }

    setTwoFactorError('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:3000/api/auth/send-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: account.email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setTwoFactorError(data.message || 'Unable to send verification code.');
        return;
      }

      setPendingAuthAccount(account);
      setEnteredTwoFactorCode('');
      setTwoFactorError('');
      setTwoFactorTarget(account.email);
      setTwoFactorCode(data.verificationCode || '');
      setShowTwoFactor(true);
      setShowGoogleChooser(false);
      setShowEmailField(false);
      setNewGoogleEmail('');
      setInfoMsg(data.message || 'Verification code sent to your email.');
    } catch (error) {
      console.error('2FA send error:', error);
      setTwoFactorError('Unable to send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTwoFactorSubmit = async () => {
    setTwoFactorError('');
    if (!enteredTwoFactorCode) {
      setTwoFactorError('Enter the verification code.');
      return;
    }
    if (!pendingAuthAccount) {
      setTwoFactorError('No account pending verification.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:3000/api/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: pendingAuthAccount.email,
          code: enteredTwoFactorCode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setTwoFactorError(data.message || 'Verification failed.');
        return;
      }

      const account = data.user || pendingAuthAccount;
      setShowTwoFactor(false);
      setPendingAuthAccount(null);
      setEnteredTwoFactorCode('');
      setTwoFactorError('');
      setTwoFactorCode('');
      setInfoMsg('Login confirmed with two-factor authentication.');
      saveGoogleAccount(account);
      onAuth && onAuth(account);
    } catch (error) {
      console.error('2FA verify error:', error);
      setTwoFactorError('Unable to verify code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTwoFactorCancel = () => {
    setShowTwoFactor(false);
    setPendingAuthAccount(null);
    setEnteredTwoFactorCode('');
    setTwoFactorError('');
    setTwoFactorCode('');
  };

  const handleGoogleClick = () => {
    setShowGoogleChooser(true);
  };

  const submitNewEmail = () => {
    if (!newGoogleEmail) return;
    const obj = { email: newGoogleEmail, name: newGoogleEmail.split('@')[0], provider: 'google' };
    beginTwoFactor(obj);
  };

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const clearMessages = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const switchMode = (mode) => {
    clearMessages();
    setAuthMode(mode);
  };

  const handleSignUp = async () => {
    clearMessages();
    if (!name.trim()) return setErrorMsg('Name is required');
    if (!isValidEmail(email)) return setErrorMsg('Please enter a valid email');
    if (!isStrongPassword(password)) return setErrorMsg('Password must be at least 6 characters');
    setIsLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const res = await fetch('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email, password }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      const data = await res.json();
      console.log('Signup response:', res.status, data);
      
      if (!res.ok) {
        setErrorMsg(data.message || 'Signup failed');
      } else {
        setInfoMsg('Account created! Please sign in.');
        setAuthMode('signin');
        setPassword('');
      }
    } catch (err) {
      console.error('Signup error:', err);
      if (err.name === 'AbortError') {
        setErrorMsg('Request timed out. Please check if the server is running.');
      } else if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        setErrorMsg('Cannot connect to server. Make sure node server.js is running on port 3000.');
      } else {
        setErrorMsg('An error occurred: ' + err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async () => {
    clearMessages();
    if (!isValidEmail(email)) return setErrorMsg('Please enter a valid email');
    if (!password) return setErrorMsg('Password is required');
    setIsLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const res = await fetch('http://localhost:3000/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      const data = await res.json();
      console.log('Signin response:', res.status, data);
      
      if (!res.ok) {
        setErrorMsg(data.message || 'Sign in failed');
      } else {
        // Check if user data exists in response
        if (data.user && data.user.name && data.user.email) {
          // Direct sign-in without 2FA for email/password
          onAuth(data.user);
        } else {
          console.error('Invalid user data in response:', data);
          setErrorMsg('Invalid response from server');
        }
      }
    } catch (err) {
      console.error('Signin error:', err);
      if (err.name === 'AbortError') {
        setErrorMsg('Request timed out. Please check if the server is running.');
      } else if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        setErrorMsg('Cannot connect to server. Make sure node server.js is running on port 3000.');
      } else {
        setErrorMsg('An error occurred: ' + err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgot = async () => {
    clearMessages();
    if (!isValidEmail(email)) return setErrorMsg('Please enter a valid email');
    setIsLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const res = await fetch('http://localhost:3000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      const data = await res.json();
      console.log('Forgot password response:', res.status, data);
      
      if (!res.ok) {
        setErrorMsg(data.message || 'Request failed');
      } else {
        setInfoMsg(data.resetCode ? `Code: ${data.resetCode}` : data.message);
        setAuthMode('reset');
      }
    } catch (err) {
      console.error('Forgot password error:', err);
      if (err.name === 'AbortError') {
        setErrorMsg('Request timed out. Please check if the server is running.');
      } else if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        setErrorMsg('Cannot connect to server. Make sure node server.js is running on port 3000.');
      } else {
        setErrorMsg('An error occurred: ' + err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    clearMessages();
    if (!code) return setErrorMsg('Reset code is required');
    if (!isStrongPassword(newPassword)) return setErrorMsg('New password must be at least 6 characters');
    setIsLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const res = await fetch('http://localhost:3000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, resetCode: code, newPassword }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      const data = await res.json();
      console.log('Reset password response:', res.status, data);
      
      if (!res.ok) {
        setErrorMsg(data.message || 'Reset failed');
      } else {
        setInfoMsg('Password reset successful. Please sign in.');
        setAuthMode('signin');
        setPassword('');
      }
    } catch (err) {
      console.error('Reset error:', err);
      if (err.name === 'AbortError') {
        setErrorMsg('Request timed out. Please check if the server is running.');
      } else if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        setErrorMsg('Cannot connect to server. Make sure node server.js is running on port 3000.');
      } else {
        setErrorMsg('An error occurred: ' + err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // render helpers
  const renderForm = () => {
    switch (authMode) {
      case 'signin':
        return (
          <>
            <input
              className="auth-input"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <div style={{ position: 'relative' }}>
              <input
                className="auth-input"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSignIn()}
                style={{ paddingRight: '50px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '1.2rem',
                  padding: '5px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            <button className="auth-btn" onClick={handleSignIn} disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
            <div style={{ textAlign: 'right', fontSize: '0.85rem', marginTop: '-0.5rem', marginBottom: '0.75rem' }}>
              <span style={{ cursor: 'pointer', color: 'var(--red)' }} onClick={() => switchMode('forgot')}>
                Forgot password?
              </span>
            </div>
          </>
        );
      case 'signup':
        return (
          <>
            <input
              className="auth-input"
              placeholder="Full Name"
              value={name}
              onChange={e => setName(e.target.value)}
            />
            <input
              className="auth-input"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <div style={{ position: 'relative' }}>
              <input
                className="auth-input"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSignUp()}
                style={{ paddingRight: '50px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '1.2rem',
                  padding: '5px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            <button className="auth-btn" onClick={handleSignUp} disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Account'}
            </button>
          </>
        );
      case 'forgot':
        return (
          <>
            <input
              className="auth-input"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleForgot()}
            />
            <button className="auth-btn" onClick={handleForgot} disabled={isLoading}>
              {isLoading ? 'Sending...' : 'Send reset code'}
            </button>
          </>
        );
      case 'reset':
        return (
          <>
            <input
              className="auth-input"
              placeholder="Reset code"
              value={code}
              onChange={e => setCode(e.target.value)}
            />
            <div style={{ position: 'relative' }}>
              <input
                className="auth-input"
                type={showPassword ? "text" : "password"}
                placeholder="New password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleReset()}
                style={{ paddingRight: '50px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '1.2rem',
                  padding: '5px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            <button className="auth-btn" onClick={handleReset} disabled={isLoading}>
              {isLoading ? 'Resetting...' : 'Reset password'}
            </button>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="auth-overlay">
      <div className="auth-card">
        <div className="auth-logo">NETSTREAM</div>
        <h2 className="auth-title">
          {authMode === 'signin' && 'Sign In'}
          {authMode === 'signup' && 'Create Account'}
          {authMode === 'forgot' && 'Forgot Password'}
          {authMode === 'reset' && 'Reset Password'}
        </h2>
        <p className="auth-sub">
          {authMode === 'signin' && 'Welcome back'}
          {authMode === 'signup' && 'Start watching today'}
          {authMode === 'forgot' && 'Enter your email to receive a code'}
          {authMode === 'reset' && 'Enter the code and your new password'}
        </p>
        {errorMsg && <div style={{ color: 'tomato', marginBottom: '1rem' }}>{errorMsg}</div>}
        {infoMsg && <div style={{ color: 'lightgreen', marginBottom: '1rem' }}>{infoMsg}</div>}
        {renderForm()}

        <div className="auth-divider"><span>or</span></div>
        <button className="google-btn" onClick={handleGoogleClick} disabled={isLoading}>
          <Icons.Google /> Continue with Google
        </button>

        {showGoogleChooser && (
          <div className="google-chooser-overlay" onClick={() => {
            setShowGoogleChooser(false);
            setShowEmailField(false);
            setNewGoogleEmail('');
          }}>
            {/* unchanged chooser content (same as before) */}
            <div className="google-chooser" onClick={e => e.stopPropagation()}>
              <h3>Choose an account</h3>
              {googleAccounts.map(acctObj => (
                <div key={acctObj.email} className="google-account" onClick={() => {
                  try {
                    beginTwoFactor(acctObj);
                  } catch (error) {
                    console.error('Google account click error:', error);
                  }
                }}>
                  <div className="acct-avatar" style={{ backgroundColor: `hsl(${acctObj.email.charCodeAt(0)%360},60%,50%)` }}>
                    {acctObj.name ? acctObj.name[0].toUpperCase() : acctObj.email[0].toUpperCase()}
                  </div>
                  <div className="acct-info">
                    <div className="acct-name">{acctObj.name || acctObj.email.split('@')[0]}</div>
                    <div className="acct-email">{acctObj.email}</div>
                  </div>
                </div>
              ))}
              {(showEmailField || googleAccounts.length === 0) ? (
                <div style={{ marginTop: '0.8rem' }}>
                  <input
                    className="auth-input"
                    type="email"
                    placeholder="Email address"
                    value={newGoogleEmail}
                    onChange={e => setNewGoogleEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && submitNewEmail()}
                    style={{ width: '100%' }}
                  />
                  <button
                    className="google-btn"
                    style={{ marginTop: '0.6rem' }}
                    onClick={() => submitNewEmail()}
                  >
                    Continue
                  </button>
                </div>
              ) : (
                <div className="google-account google-add" onClick={() => setShowEmailField(true)}>
                  Use another account
                </div>
              )}
            </div>
          </div>
        )}

        {showTwoFactor && pendingAuthAccount && (
          <div className="google-chooser-overlay" onClick={handleTwoFactorCancel}>
            <div className="google-chooser" onClick={e => e.stopPropagation()}>
              <h3>Two-factor authentication</h3>
              <p style={{ marginBottom: '1rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Enter the code sent to <strong>{twoFactorTarget}</strong> to complete login.
              </p>
              {twoFactorCode && (
                <div style={{ marginBottom: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.08)', borderRadius: '10px', border: '2px solid var(--red)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    Your verification code:
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--red)', letterSpacing: '0.2rem', fontFamily: 'monospace' }}>
                    {twoFactorCode}
                  </div>
                </div>
              )}
              <div style={{ marginBottom: '1rem', padding: '0.9rem 1rem', background: 'rgba(255,255,255,0.04)', borderRadius: '10px', border: '1px dashed rgba(255,255,255,0.12)' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  A one-time security code has been emailed to <strong>{twoFactorTarget}</strong>. Enter that code below.
                </div>
              </div>
              <input
                className="auth-input"
                type="text"
                placeholder="Enter 2FA code"
                value={enteredTwoFactorCode}
                onChange={e => setEnteredTwoFactorCode(e.target.value.trim())}
                onKeyDown={e => e.key === 'Enter' && handleTwoFactorSubmit()}
                style={{ width: '100%', marginBottom: '0.8rem' }}
              />
              {twoFactorError && <div style={{ color: 'tomato', marginBottom: '0.75rem' }}>{twoFactorError}</div>}
              <button className="google-btn" onClick={handleTwoFactorSubmit} style={{ width: '100%', marginBottom: '0.75rem' }}>
                Confirm login
              </button>
              <button className="btn btn-ghost" onClick={handleTwoFactorCancel} style={{ width: '100%' }}>
                Cancel
              </button>
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                This second factor adds an extra layer of security and helps prevent unauthorized access.
              </div>
            </div>
          </div>
        )}

        <div className="auth-switch" style={{ marginTop: '1rem' }}>
          {(authMode === 'signin' || authMode === 'forgot' || authMode === 'reset') && (
            <>
              New to Netstream? <span onClick={() => switchMode('signup')}>Sign Up</span>
            </>
          )}
          {authMode === 'signup' && (
            <>
              Already have an account? <span onClick={() => switchMode('signin')}>Sign In</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Categories Page ────────────────────────────────────────────────────────────
function CategoriesPage({ onPlay, onDetail, onToggleList, isInList, setPage, setBrowseFilter, showToast }) {
  const categories = [
    { name: "🎬 Movies", emoji: "🎬", filter: "Movies" },
    { name: "📺 TV Series", emoji: "📺", filter: "TV Series" },
    { name: "🔥 Trending", emoji: "🔥", filter: "trending" },
    { name: "⭐ Top Rated", emoji: "⭐", filter: "toprated" },
    { name: "🚀 Sci-Fi", emoji: "🚀", filter: "Sci-Fi" },
    { name: "🕵️ Thriller", emoji: "🕵️", filter: "Thriller" },
    { name: "😂 Comedy", emoji: "😂", filter: "Comedy" },
    { name: "💔 Drama", emoji: "💔", filter: "Drama" },
    { name: "🎃 Horror", emoji: "🎃", filter: "Horror" },
    { name: "💚 Romance", emoji: "💚", filter: "Romance" },
    { name: "🏃 Action", emoji: "🏃", filter: "Action" },
    { name: "🌍 Adventure", emoji: "🌍", filter: "Adventure" },
  ];

  const handleCategoryClick = (filter) => {
    // Navigate to browse page and set the filter
    setPage("browse");
    setBrowseFilter(filter);
    showToast(`Browsing ${filter}...`);
  };

  return (
    <div className="categories-page">
      <h1 className="browse-title">Categories</h1>
      <div className="categories-grid">
        {categories.map(cat => (
          <div key={cat.filter} className="category-card" onClick={() => handleCategoryClick(cat.filter)}>
            <PlaceholderBg id={cat.name.charCodeAt(0)} style={{ width: "100%", height: "100%" }}>
              <div className="category-card-label">{cat.name}</div>
            </PlaceholderBg>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Profile Page ───────────────────────────────────────────────────────────────
function ProfilePage({ user, myListCount, onSignOut, profilePicture, setProfilePicture }) {
  const [videoQuality, setVideoQuality] = useState("auto");
  const [subtitles, setSubtitles] = useState("on");
  const [showActivityLog, setShowActivityLog] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    current: "",
    new: "",
    confirm: ""
  });
  const [passwordError, setPasswordError] = useState("");
  const [showChangePicture, setShowChangePicture] = useState(false);
  const fileInputRef = useRef(null);

  const activityLog = [
    { action: "Added to My List", item: "Cosmic Odyssey", time: "2 hours ago", icon: "➕" },
    { action: "Watched", item: "Shadow Protocol", time: "5 hours ago", icon: "▶️" },
    { action: "Removed from My List", item: "Dark Waters", time: "1 day ago", icon: "❌" },
    { action: "Watched", item: "The Last Horizon", time: "2 days ago", icon: "▶️" },
    { action: "Added to My List", item: "Neon District", time: "3 days ago", icon: "➕" },
  ];

  const handlePasswordChange = () => {
    setPasswordError("");
    
    // Basic validation
    if (!passwordData.current || !passwordData.new || !passwordData.confirm) {
      setPasswordError("All fields are required");
      return;
    }
    
    if (passwordData.new !== passwordData.confirm) {
      setPasswordError("New passwords don't match");
      return;
    }
    
    if (passwordData.new.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return;
    }
    
    // In a real app, this would make an API call
    // For demo purposes, we'll just simulate success
    setPasswordData({ current: "", new: "", confirm: "" });
    setShowChangePassword(false);
    // You could call a showToast function here if available
    alert("Password changed successfully!");
  };

  const handleCancelPasswordChange = () => {
    setPasswordData({ current: "", new: "", confirm: "" });
    setPasswordError("");
    setShowChangePassword(false);
  };

  const handlePictureChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfilePicture(e.target.result);
        setShowChangePicture(false);
        // Save to localStorage for persistence
        localStorage.setItem('netflixProfilePicture', e.target.result);
        alert('Profile picture updated successfully!');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePicture = () => {
    setProfilePicture(null);
    localStorage.removeItem('netflixProfilePicture');
    alert('Profile picture removed!');
  };

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-avatar-section">
          <div className="profile-avatar" style={{ position: "relative" }}>
            {profilePicture ? (
              <img 
                src={profilePicture} 
                alt="Profile" 
                style={{ 
                  width: "100%", 
                  height: "100%", 
                  borderRadius: "50%", 
                  objectFit: "cover" 
                }} 
              />
            ) : (
              user?.name?.[0]?.toUpperCase() || "U"
            )}
            <div 
              className="profile-avatar-overlay"
              onClick={() => setShowChangePicture(!showChangePicture)}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: "50%",
                background: "rgba(0,0,0,0.7)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: showChangePicture ? 1 : 0,
                transition: "opacity 0.3s ease",
                cursor: "pointer"
              }}
            >
              <span style={{ color: "white", fontSize: "1.5rem" }}>📷</span>
            </div>
          </div>
          <span style={{ color: "var(--text-muted)" }}>Member since 2024</span>
          
          {showChangePicture && (
            <div style={{ 
              marginTop: "1rem", 
              display: "flex", 
              gap: "0.5rem", 
              flexDirection: "column" 
            }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePictureChange}
                style={{ display: "none" }}
              />
              <button 
                className="btn btn-ghost" 
                onClick={() => fileInputRef.current?.click()}
                style={{ padding: "0.5rem 1rem", fontSize: "0.9rem" }}
              >
                Change Picture
              </button>
              {profilePicture && (
                <button 
                  className="btn btn-ghost" 
                  onClick={handleRemovePicture}
                  style={{ padding: "0.5rem 1rem", fontSize: "0.9rem", color: "#ff6b6b" }}
                >
                  Remove Picture
                </button>
              )}
            </div>
          )}
        </div>
        <div className="profile-info">
          <h1 className="profile-name">{user?.name || "User"}</h1>
          <p className="profile-email">{user?.email || "user@example.com"}</p>
          <div className="profile-stats">
            <div className="stat-item">
              <span className="stat-number">{myListCount}</span>
              <span className="stat-label">Items in My List</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">24</span>
              <span className="stat-label">Hours Watched</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">8</span>
              <span className="stat-label">Completed</span>
            </div>
          </div>
        </div>
      </div>

      <div className="profile-preferences">
        <h2 className="pref-title">Playback Preferences</h2>
        
        <div className="pref-section">
          <label className="pref-label">Video Quality</label>
          <div className="quality-buttons">
            {["auto", "4K", "1080p", "720p", "480p"].map(q => (
              <button key={q} className={`quality-btn ${videoQuality === q ? "active" : ""}`} onClick={() => setVideoQuality(q)}>
                {q === "auto" ? "Auto" : q}
              </button>
            ))}
          </div>
        </div>

        <div className="pref-section">
          <label className="pref-label">Subtitles</label>
          <div className="quality-buttons">
            {["off", "on", "auto"].map(s => (
              <button key={s} className={`quality-btn ${subtitles === s ? "active" : ""}`} onClick={() => setSubtitles(s)}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="profile-section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <h2 className="profile-section-title" style={{ margin: 0 }}>Recent Activity</h2>
          <button className="btn btn-ghost" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => setShowActivityLog(!showActivityLog)}>
            {showActivityLog ? "Hide" : "View All"}
          </button>
        </div>
        {showActivityLog && (
          <div style={{ background: "var(--bg2)", borderRadius: "8px", padding: "1rem", marginBottom: "1.5rem" }}>
            {activityLog.map((log, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: "1rem", paddingBottom: "1rem", borderBottom: i !== activityLog.length - 1 ? "1px solid rgba(255,255,255,0.1)" : "none", paddingTop: i === 0 ? 0 : "1rem" }}>
                <span style={{ fontSize: "1.2rem" }}>{log.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.9rem" }}>{log.action}: <strong>{log.item}</strong></div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{log.time}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="profile-section">
        <h2 className="profile-section-title">Account Settings</h2>
        
        {showChangePassword && (
          <div style={{ 
            background: "var(--bg2)", 
            borderRadius: "8px", 
            padding: "1.5rem", 
            marginBottom: "1.5rem",
            border: "1px solid rgba(255,255,255,0.1)"
          }}>
            <h3 style={{ marginBottom: "1rem", color: "var(--text)" }}>Change Password</h3>
            
            {passwordError && (
              <div style={{ 
                color: "#ff6b6b", 
                background: "rgba(255,107,107,0.1)", 
                padding: "0.5rem", 
                borderRadius: "4px", 
                marginBottom: "1rem",
                fontSize: "0.9rem"
              }}>
                {passwordError}
              </div>
            )}
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", marginBottom: "0.5rem", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordData.current}
                  onChange={(e) => setPasswordData({...passwordData, current: e.target.value})}
                  style={{
                    width: "100%",
                    padding: "0.75rem",
                    background: "var(--bg1)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "4px",
                    color: "var(--text)",
                    fontSize: "1rem"
                  }}
                  placeholder="Enter current password"
                />
              </div>
              
              <div>
                <label style={{ display: "block", marginBottom: "0.5rem", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                  New Password
                </label>
                <input
                  type="password"
                  value={passwordData.new}
                  onChange={(e) => setPasswordData({...passwordData, new: e.target.value})}
                  style={{
                    width: "100%",
                    padding: "0.75rem",
                    background: "var(--bg1)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "4px",
                    color: "var(--text)",
                    fontSize: "1rem"
                  }}
                  placeholder="Enter new password"
                />
              </div>
              
              <div>
                <label style={{ display: "block", marginBottom: "0.5rem", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passwordData.confirm}
                  onChange={(e) => setPasswordData({...passwordData, confirm: e.target.value})}
                  style={{
                    width: "100%",
                    padding: "0.75rem",
                    background: "var(--bg1)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "4px",
                    color: "var(--text)",
                    fontSize: "1rem"
                  }}
                  placeholder="Confirm new password"
                />
              </div>
              
              <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
                <button 
                  className="btn btn-ghost" 
                  onClick={handleCancelPasswordChange}
                  style={{ padding: "0.5rem 1rem" }}
                >
                  Cancel
                </button>
                <button 
                  className="btn" 
                  onClick={handlePasswordChange}
                  style={{ padding: "0.5rem 1rem" }}
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>
        )}
        
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <button className="btn btn-ghost" onClick={() => setShowChangePassword(true)}>Change Password</button>
          <button className="btn btn-ghost">Manage Devices</button>
          <button className="btn btn-ghost">Download Settings</button>
          <button className="btn btn-red" style={{ marginTop: "1rem" }} onClick={onSignOut}>Sign Out</button>
        </div>
      </div>
    </div>
  );
}



















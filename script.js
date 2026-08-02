/* ===================================================
   Amber & Static — Music Player logic
=================================================== */

let allTracks = [];
let tracks = [];

// ---------- State ----------
let currentIndex = 0;
let isPlaying = false;
let isShuffle = false;
let repeatMode = 0; // 0 = off, 1 = repeat all, 2 = repeat one
let isSeeking = false;

// ---------- Elements ----------
const audio = document.getElementById('audio');

const vinyl = document.getElementById('vinyl');
const tonearm = document.getElementById('tonearm');
const vinylInitial = document.getElementById('vinylInitial');

const trackTitle = document.getElementById('trackTitle');
const trackArtist = document.getElementById('trackArtist');

const progressTrack = document.getElementById('progressTrack');
const progressFill = document.getElementById('progressFill');
const progressHandle = document.getElementById('progressHandle');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');

const playBtn = document.getElementById('playBtn');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const repeatBtn = document.getElementById('repeatBtn');
const repeatOneDot = document.getElementById('repeatOneDot');

const volumeSlider = document.getElementById('volumeSlider');
const trackList = document.getElementById('trackList');
const trackCount = document.getElementById('trackCount');

// ---------- Helpers ----------
function formatTime(sec){
  if (!isFinite(sec) || isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function pad2(n){ return n.toString().padStart(2, '0'); }

// ---------- Build playlist UI ----------
function renderPlaylist(){
  trackList.innerHTML = '';
  tracks.forEach((t, i) => {
    const li = document.createElement('li');
    li.className = 'track-item' + (i === currentIndex ? ' playing' : '');
    li.tabIndex = 0;
    li.innerHTML = `
      <span class="track-index">${pad2(i + 1)}</span>
      <span class="track-eq"><span></span><span></span><span></span></span>
      <span class="track-meta">
        <p class="track-name">${t.title}</p>
        <p class="track-sub">${t.artist}</p>
      </span>
      <span class="track-length" data-len="${i}">--:--</span>
    `;
    li.addEventListener('click', () => loadTrack(i, true));
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); loadTrack(i, true); }
    });
    trackList.appendChild(li);
  });
  trackCount.textContent = `${pad2(currentIndex + 1)} / ${pad2(tracks.length)}`;
}

function highlightActiveTrack(){
  [...trackList.children].forEach((li, i) => {
    li.classList.toggle('playing', i === currentIndex);
  });
  trackCount.textContent = `${pad2(Math.max(0, currentIndex) + 1)} / ${pad2(tracks.length)}`;
}

// ---------- Core playback ----------
function loadTrack(index, autoplay){
  if (tracks.length === 0) return;
  currentIndex = (index + tracks.length) % tracks.length;
  const t = tracks[currentIndex];
  audio.src = t.src;
  localStorage.setItem('lastTrackSrc', t.src);
  trackTitle.textContent = t.title;
  trackArtist.textContent = t.artist;
  vinylInitial.textContent = t.title.charAt(0).toUpperCase();
  
  const platformLinks = document.getElementById('platformLinks');
  const appleLink = document.getElementById('appleLink');
  const spotifyLink = document.getElementById('spotifyLink');
  const ytMusicLink = document.getElementById('ytMusicLink');
  
  if (platformLinks) {
    platformLinks.style.display = 'flex';
    if (appleLink && t.link) appleLink.href = t.link;
    
    const query = encodeURIComponent(`${t.title} ${t.artist}`);
    if (spotifyLink) spotifyLink.href = `https://open.spotify.com/search/${query}`;
    if (ytMusicLink) ytMusicLink.href = `https://music.youtube.com/search?q=${query}`;
  }

  progressFill.style.width = '0%';
  progressHandle.style.left = '0%';
  currentTimeEl.textContent = "0:00";
  highlightActiveTrack();

  if (autoplay) {
    audio.play().catch(() => {});
  }
}

function setPlayingUI(playing){
  isPlaying = playing;
  playIcon.style.display = playing ? 'none' : 'block';
  pauseIcon.style.display = playing ? 'block' : 'none';
  vinyl.classList.toggle('spinning', playing);
  tonearm.classList.toggle('dropped', playing);
}

function togglePlay(){
  if (!audio.src) loadTrack(currentIndex, false);
  if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
}

function playNext(){
  if (isShuffle) {
    let next = Math.floor(Math.random() * tracks.length);
    if (tracks.length > 1) {
      while (next === currentIndex) next = Math.floor(Math.random() * tracks.length);
    }
    loadTrack(next, true);
  } else {
    loadTrack(currentIndex + 1, true);
  }
}

function playPrev(){
  // if more than 3s into the song, restart it instead of going back
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  loadTrack(currentIndex - 1, true);
}

// ---------- Audio events ----------
audio.addEventListener('play', () => {
  setPlayingUI(true);
  localStorage.setItem('wasPlaying', 'true');
});
audio.addEventListener('pause', () => {
  setPlayingUI(false);
  localStorage.setItem('wasPlaying', 'false');
});

audio.addEventListener('timeupdate', () => {
  if (audio.currentTime > 0) {
    localStorage.setItem('lastTrackTime', audio.currentTime);
  }
});

audio.addEventListener('loadedmetadata', () => {
  durationEl.textContent = formatTime(audio.duration);
  const lenEl = document.querySelector(`[data-len="${currentIndex}"]`);
  if (lenEl) lenEl.textContent = formatTime(audio.duration);
});

audio.addEventListener('timeupdate', () => {
  if (isSeeking) return;
  const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  progressFill.style.width = pct + '%';
  progressHandle.style.left = pct + '%';
  currentTimeEl.textContent = formatTime(audio.currentTime);
});

audio.addEventListener('ended', () => {
  if (repeatMode === 2) {
    audio.currentTime = 0;
    audio.play();
  } else if (repeatMode === 1) {
    playNext();
  } else if (isShuffle) {
    playNext();
  } else if (currentIndex < tracks.length - 1) {
    playNext();
  } else {
    setPlayingUI(false);
  }
});

// ---------- Controls ----------
playBtn.addEventListener('click', togglePlay);
nextBtn.addEventListener('click', () => playNext());
prevBtn.addEventListener('click', () => playPrev());

shuffleBtn.addEventListener('click', () => {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle('active-toggle', isShuffle);
});

repeatBtn.addEventListener('click', () => {
  repeatMode = (repeatMode + 1) % 3;
  repeatBtn.classList.toggle('active-toggle', repeatMode !== 0);
  repeatOneDot.classList.toggle('show', repeatMode === 2);
  repeatBtn.title = repeatMode === 0 ? 'Repeat off' : repeatMode === 1 ? 'Repeat all' : 'Repeat one';
});

volumeSlider.addEventListener('input', () => {
  audio.volume = volumeSlider.value / 100;
});
audio.volume = volumeSlider.value / 100;

// ---------- Seek / scrub ----------
function seekFromEvent(e){
  const rect = progressTrack.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  let pct = (clientX - rect.left) / rect.width;
  pct = Math.min(1, Math.max(0, pct));
  progressFill.style.width = (pct * 100) + '%';
  progressHandle.style.left = (pct * 100) + '%';
  if (audio.duration) {
    audio.currentTime = pct * audio.duration;
    currentTimeEl.textContent = formatTime(audio.currentTime);
  }
}

progressTrack.addEventListener('mousedown', (e) => {
  isSeeking = true;
  seekFromEvent(e);
  const move = (ev) => seekFromEvent(ev);
  const up = () => {
    isSeeking = false;
    window.removeEventListener('mousemove', move);
    window.removeEventListener('mouseup', up);
  };
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
});

progressTrack.addEventListener('touchstart', (e) => {
  isSeeking = true;
  seekFromEvent(e);
}, { passive: true });
progressTrack.addEventListener('touchmove', seekFromEvent, { passive: true });
progressTrack.addEventListener('touchend', () => { isSeeking = false; });

// ---------- Keyboard shortcuts ----------
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  if (e.code === 'ArrowRight') playNext();
  if (e.code === 'ArrowLeft') playPrev();
});

// ---------- Search & Filter Elements ----------
const searchInput = document.getElementById('searchInput');
const filterTabs = document.getElementById('filterTabs');
let currentCategory = 'all';

// ---------- Init ----------
async function fetchCategory(terms, categoryName) {
  const fetchPromises = terms.map(term => 
    fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&limit=200&media=music`)
      .then(res => res.json())
      .catch(() => ({ results: [] }))
  );
  const resultsArr = await Promise.all(fetchPromises);
  const combined = [];
  resultsArr.forEach(data => {
    if (data.results) {
      data.results.forEach(t => {
        if (t.previewUrl) {
          combined.push({
            title: t.trackName || 'Unknown Title',
            artist: t.artistName || 'Unknown Artist',
            src: t.previewUrl,
            link: t.trackViewUrl,
            category: categoryName
          });
        }
      });
    }
  });
  return combined;
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

async function initPlayer() {
  trackTitle.textContent = "Loading 1000+ Songs...";
  try {
    const [hindiTracks, hollywoodTracks, bhojpuriTracks] = await Promise.all([
      fetchCategory(['bollywood', 'hindi hits', 'hindi pop', 'hindi love'], 'hindi'),
      fetchCategory(['pop hits', 'english hits', 'hollywood', 'top 40'], 'hollywood'),
      fetchCategory(['bhojpuri', 'bhojpuri hits', 'bhojpuri dj', 'pawan singh'], 'bhojpuri')
    ]);
    
    allTracks = [...hindiTracks, ...hollywoodTracks, ...bhojpuriTracks];
    
    // Remove duplicates
    const unique = new Map();
    allTracks.forEach(t => unique.set(t.src, t));
    allTracks = Array.from(unique.values());
    
    shuffleArray(allTracks);
    tracks = [...allTracks];
    
    renderPlaylist();
    if (tracks.length > 0) {
      const savedSrc = localStorage.getItem('lastTrackSrc');
      let savedIndex = 0;
      if (savedSrc) {
        const found = tracks.findIndex(t => t.src === savedSrc);
        if (found !== -1) savedIndex = found;
      }
      
      loadTrack(savedIndex, false);
      
      const savedTime = localStorage.getItem('lastTrackTime');
      const wasPlaying = localStorage.getItem('wasPlaying') === 'true';
      if (savedTime && !isNaN(savedTime)) {
        audio.addEventListener('loadedmetadata', function setTime() {
          audio.currentTime = parseFloat(savedTime);
          audio.removeEventListener('loadedmetadata', setTime);
          
          if (wasPlaying) {
            audio.play().catch((err) => {
              console.log('Autoplay prevented by browser:', err);
              // Show a hint or just let the user click play manually
            });
          }
        });
      } else if (wasPlaying) {
        audio.play().catch(e => console.log('Autoplay prevented', e));
      }
      preloadDurations();
    }
  } catch (e) {
    trackTitle.textContent = "Failed to load";
    console.error(e);
  }
}

function applyFilters() {
  const query = searchInput.value.toLowerCase().trim();
  const currentSrc = tracks[currentIndex] ? tracks[currentIndex].src : null;
  
  tracks = allTracks.filter(t => {
    const matchesCategory = currentCategory === 'all' || t.category === currentCategory;
    const matchesSearch = t.title.toLowerCase().includes(query) || t.artist.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });
  
  const newIndex = tracks.findIndex(t => t.src === currentSrc);
  if (newIndex !== -1) {
    currentIndex = newIndex;
  } else {
    currentIndex = -1;
  }
  
  renderPlaylist();
  highlightActiveTrack(); // ensure the highlight updates correctly
  
  if (tracks.length > 0 && !audio.src) {
    currentIndex = 0;
    loadTrack(0, false);
  } else if (tracks.length === 0 && !audio.src) {
    trackTitle.textContent = 'No songs found';
    trackArtist.textContent = '';
    const fullSongLink = document.getElementById('fullSongLink');
    if (fullSongLink) fullSongLink.style.display = 'none';
  }
}

searchInput.addEventListener('input', applyFilters);

filterTabs.addEventListener('click', (e) => {
  if (e.target.classList.contains('filter-btn')) {
    filterTabs.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    currentCategory = e.target.dataset.category;
    applyFilters();
  }
});

function preloadDurations() {
  tracks.forEach((t, i) => {
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.src = t.src;
    probe.addEventListener('loadedmetadata', () => {
      const lenEl = document.querySelector(`[data-len="${i}"]`);
      if (lenEl) lenEl.textContent = formatTime(probe.duration);
    });
  });
}

initPlayer();

// "!" discoveries can open a small illustrated scene, like an event picture in a
// raising game. The catalogue and the seen-record rules are plain functions so
// they can be tested without a browser; createEventScene() wires up the window.

export const SEEN_KEY = 'little-paw-park.event-scenes.v1';
export const ENABLED_KEY = 'little-paw-park.event-scenes.enabled';
// The friend's name at the moment each scene was first seen, so the album keeps
// telling it with that name after the walker picks another friend.
export const NAMES_KEY = 'little-paw-park.event-scenes.names.v1';

const dogs = ['maltipoo', 'bichon', 'corgi', 'jindo', 'bordercollie', 'retriever'];
const cats = ['russianblue', 'cheese', 'tuxedo', 'koreanshorthair', 'angora', 'siamese'];
// Videos are switched off for now: every breed shows its picture. To bring one back,
// add a line such as corgi: './events/corgi.mp4' (the file is still in events/).
const withVideo = {};
const shots = breeds => Object.fromEntries(breeds.map(id => [id, { still: `./events/${id}.webp`, ...(withVideo[id] ? { video: withVideo[id] } : {}) }]));
const each = (breeds, file) => Object.fromEntries(breeds.map(id => [id, { still: `./events/${file(id)}.webp` }]));

// Scene id -> its name, caption and the pictures for each breed. A new scene
// (a pond, a flower bed...) is one more entry here; a new video is one more path.
export const eventScenes = {
  sniff: { title: '젖은 낙엽 냄새', caption: '{subject} 젖은 낙엽 냄새에 푹 빠졌어요.', breeds: shots(dogs) },
  butterfly: { title: '팔랑이는 나비', caption: '{subject} 팔랑이는 나비를 발견했어요.', breeds: shots(cats) },
  // Memory scenes: each is tied to something the walker does, not to a "!" discovery.
  meet: { title: '첫 만남', caption: '{subject} 반갑게 첫인사를 건네요.', breeds: each([...dogs, ...cats], id => `meet-${id}`) },
  fetch: { title: '첫 공놀이', caption: '{subject} 공을 물고 신나게 달려와요.', breeds: each(dogs, id => `play-${id}`) },
  wand: { title: '첫 낚싯대 놀이', caption: '{subject} 깃털을 꼭 붙잡았어요.', breeds: each(cats, id => `play-${id}`) },
  sunset: { title: '노을 나란히', caption: '{subject} 곁에 앉아 함께 노을을 바라봐요.', breeds: { ...each(dogs, () => 'sunset-dog'), ...each(cats, () => 'sunset-cat') } },
  tour: { title: '공원 한 바퀴', caption: '{subject} 공원 곳곳에 발자국을 남겼어요.', breeds: each([...dogs, ...cats], () => 'tour') },
  pal: { title: '단짝', caption: '{subject} 무릎에 턱을 올리고 기대어 쉬어요.', breeds: each([...dogs, ...cats], id => `pal-${id}`) },
  steps: { title: '1000걸음', caption: '{with} 함께 1000걸음을 걸었어요.', breeds: { ...each(dogs, () => 'steps-dog'), ...each(cats, () => 'steps-cat') } },
  shadow: { title: '긴 그림자', caption: '{subject} 노을 길에 긴 그림자를 나란히 드리워요.', breeds: { ...each(dogs, () => 'shadow-dog'), ...each(cats, () => 'shadow-cat') } },
  back: { title: '오랜만이야', caption: '{subject} 오랜만이라며 반갑게 맞아 줘요.', breeds: each([...dogs, ...cats], id => `back-${id}`) },
  all: { title: '모두 모여', caption: '{subject} 친구들과 다 함께 모였어요.', breeds: each([...dogs, ...cats], () => 'all') }
};

export const discoverySceneId = cat => cat ? 'butterfly' : 'sniff';

// 이/가 by the last syllable's final consonant; names not ending in Hangul take 가.
export function subjectParticle(name) {
  const code = String(name).trim().slice(-1).charCodeAt(0) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 ? '이' : '가';
}
// 과/와 by the same rule; names not ending in Hangul take 와.
export const withParticle = name => subjectParticle(name) === '이' ? '과' : '와';

export function eventCaption(sceneId, name) {
  const scene = eventScenes[sceneId];
  return scene ? scene.caption.replace('{subject}', name + subjectParticle(name)).replace('{with}', name + withParticle(name)) : '';
}

export function findScene(breed, sceneId) {
  const scene = eventScenes[sceneId], shot = scene?.breeds[breed];
  return shot ? { breed, sceneId, title: scene.title, ...shot } : null;
}

export const seenKey = (breed, sceneId) => `${breed}:${sceneId}`;

export function parseSeen(text) {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export const hasSeen = (seen, breed, sceneId) => seen[seenKey(breed, sceneId)] === true;
export const markSeen = (seen, breed, sceneId) => ({ ...seen, [seenKey(breed, sceneId)]: true });

// The name a scene was first seen with. Scenes collected before names were kept
// have none, so the caller's fallback is used instead.
export function sceneName(names, breed, sceneId, fallback) {
  const name = names[seenKey(breed, sceneId)];
  return typeof name === 'string' && name.trim() ? name : fallback;
}

// Seen scenes in catalogue order, skipping keys that no longer match a picture.
export function seenScenes(seen) {
  const list = [];
  for (const [sceneId, scene] of Object.entries(eventScenes)) {
    for (const breed of Object.keys(scene.breeds)) if (hasSeen(seen, breed, sceneId)) list.push(findScene(breed, sceneId));
  }
  return list;
}

// Should an automatic scene play? Only once per breed and scene, and only when enabled.
export const shouldAutoPlay = (seen, enabled, breed, sceneId) => enabled && Boolean(findScene(breed, sceneId)) && !hasSeen(seen, breed, sceneId);

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* private mode or full storage: the scene simply shows again later */ }
}

const STILL_WAIT = 1500, PLAY_TIME = 6000, CONTINUE_TIME = 3000, TYPE_STEP = 30;
// A tap already on its way when the scene appears must not close it straight away.
export const BACKDROP_GUARD = 900;
export const backdropCloses = (openedAt, now) => now - openedAt >= BACKDROP_GUARD;

export function createEventScene({ reducedMotion, breedName, getName, canOpen }) {
  const $ = id => document.getElementById(id);
  const root = $('event-scene'), panel = $('event-scene-panel'), frame = $('event-scene-frame');
  const still = $('event-scene-still'), caption = $('event-scene-caption'), spoken = $('event-scene-spoken');
  const skip = $('event-scene-skip'), proceed = $('event-scene-continue'), replayButton = $('event-replay');
  const toggle = $('event-scene-toggle'), album = $('photo-album'), albumButton = $('open-album');
  const home = root.parentElement;
  const images = new Map(), videos = new Map();
  let seen = parseSeen(readStorage(SEEN_KEY));
  let names = parseSeen(readStorage(NAMES_KEY));
  let enabled = readStorage(ENABLED_KEY) !== '0';
  let phase = 'idle', returnFocus = null, video = null, fromAlbum = false, replayInfo = null;
  let typeTimer = 0, playTimer = 0, closeTimer = 0, openedAt = 0;

  toggle.checked = enabled;
  toggle.addEventListener('change', () => {
    enabled = toggle.checked;
    writeStorage(ENABLED_KEY, enabled ? '1' : '0');
    if (!enabled) setReplay(null);
  });

  function loadStill(url) {
    if (!images.has(url)) {
      const image = new Image();
      images.set(url, new Promise(resolve => {
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
      }));
      image.src = url;
    }
    return images.get(url);
  }

  // Start fetching the picture (and video) the moment a "!" appears.
  function prepare(breed, sceneId) {
    const shot = findScene(breed, sceneId);
    if (!shot || !enabled) return;
    loadStill(shot.still);
    if (shot.video && !reducedMotion && !videos.has(shot.video)) {
      const element = document.createElement('video');
      element.className = 'event-scene-video';
      element.muted = true;
      element.playsInline = true;
      element.preload = 'auto';
      element.setAttribute('aria-hidden', 'true');
      element.src = shot.video;
      videos.set(shot.video, element);
    }
  }

  const stillReady = url => Promise.race([loadStill(url), new Promise(resolve => setTimeout(resolve, STILL_WAIT, false))]);

  function finishPlayback() {
    if (phase !== 'open' || !proceed.hidden) return;
    proceed.hidden = false;
    proceed.classList.remove('is-counting');
    void proceed.offsetWidth;
    proceed.classList.add('is-counting');
    closeTimer = setTimeout(close, CONTINUE_TIME);
  }

  function typeCaption(text) {
    const letters = Array.from(text);
    if (reducedMotion) { caption.textContent = text; return; }
    let shown = 0;
    caption.textContent = '';
    typeTimer = setInterval(() => {
      caption.textContent = letters.slice(0, ++shown).join('');
      if (shown >= letters.length) clearInterval(typeTimer);
    }, TYPE_STEP);
  }

  function show(shot, name) {
    phase = 'open';
    openedAt = performance.now();
    returnFocus = document.activeElement;
    fromAlbum = album.open;
    (fromAlbum ? album : home).append(root);
    const text = eventCaption(shot.sceneId, name);
    $('event-scene-title').textContent = `${breedName(shot.breed)} · ${shot.title}`;
    still.src = shot.still;
    still.alt = text;
    still.classList.toggle('is-drifting', !reducedMotion && !shot.video);
    spoken.textContent = '';
    proceed.hidden = true;
    proceed.classList.remove('is-counting');
    root.hidden = false;
    root.classList.toggle('is-still', reducedMotion);
    void root.offsetWidth;
    root.classList.add('is-open');
    panel.focus({ preventScroll: true });
    typeCaption(text);
    // Announce the whole sentence once while the letters appear one by one.
    setTimeout(() => { if (phase === 'open') spoken.textContent = text; }, 60);
    video = shot.video && !reducedMotion ? videos.get(shot.video) : null;
    if (video) {
      video.poster = shot.still;
      video.currentTime = 0;
      // A video that cannot play falls back to the slowly drifting picture.
      const fallback = () => {
        if (phase !== 'open' || !video) return;
        video.onended = video.onerror = null;
        video.remove();
        video = null;
        still.classList.add('is-drifting');
        playTimer = setTimeout(finishPlayback, PLAY_TIME);
      };
      video.onended = finishPlayback;
      video.onerror = fallback;
      frame.append(video);
      video.play().catch(fallback);
    } else {
      playTimer = setTimeout(finishPlayback, PLAY_TIME);
    }
  }

  function close() {
    if (phase !== 'open') return;
    phase = 'closing';
    clearInterval(typeTimer);
    clearTimeout(playTimer);
    clearTimeout(closeTimer);
    video?.pause();
    const done = () => {
      root.hidden = true;
      root.classList.remove('is-open', 'is-closing');
      still.classList.remove('is-drifting');
      still.removeAttribute('src');
      if (video) { video.onended = video.onerror = null; video.remove(); video = null; }
      caption.textContent = '';
      spoken.textContent = '';
      home.append(root);
      phase = 'idle';
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    };
    if (reducedMotion || !panel.animate) { done(); return; }
    // The backdrop clears by its transition; the panel leaves through the animation below.
    root.classList.add('is-closing');
    // Fly toward the album button when it is on screen; otherwise just shrink away.
    let end = 'scale(.6)';
    const target = albumButton.getBoundingClientRect(), from = panel.getBoundingClientRect();
    if (!fromAlbum && target.width > 0 && target.bottom > 0 && target.top < innerHeight && getComputedStyle(albumButton).visibility !== 'hidden') {
      const dx = target.left + target.width / 2 - (from.left + from.width / 2), dy = target.top + target.height / 2 - (from.top + from.height / 2);
      end = `translate(${dx}px, ${dy}px) scale(.08)`;
    }
    panel.animate([{ transform: 'none', opacity: 1 }, { transform: end, opacity: 0 }], { duration: 350, easing: 'cubic-bezier(.4, 0, .7, .2)', fill: 'forwards' })
      .finished.catch(() => {}).then(() => { panel.getAnimations().forEach(animation => animation.cancel()); done(); });
  }

  // Waits for the picture (up to 1.5 s) and opens the window. Resolves to
  // whether it opened. ok() is asked again after the wait.
  async function open(breed, sceneId, ok = () => true, name = getName) {
    const shot = findScene(breed, sceneId);
    if (!shot || phase !== 'idle') return false;
    phase = 'loading';
    setReplay(null);
    prepare(breed, sceneId);
    const ready = await stillReady(shot.still);
    if (phase !== 'loading') return false;
    if (!ready || !ok()) { phase = 'idle'; return false; }
    show(shot, name());
    return true;
  }

  // ongoing() says whether the discovery that asked is still going after the wait.
  // can() replaces the usual canOpen for scenes that belong to a bench or a game.
  async function autoPlay(breed, sceneId, ongoing = () => true, can = canOpen) {
    if (!shouldAutoPlay(seen, enabled, breed, sceneId) || !can()) return false;
    const opened = await open(breed, sceneId, () => enabled && can() && ongoing());
    if (opened) {
      seen = markSeen(seen, breed, sceneId);
      writeStorage(SEEN_KEY, JSON.stringify(seen));
      names = { ...names, [seenKey(breed, sceneId)]: getName() };
      writeStorage(NAMES_KEY, JSON.stringify(names));
    }
    return opened;
  }

  // The small "watch again" pill shown during a repeat discovery.
  function setReplay(info) {
    const visible = Boolean(info) && enabled && phase === 'idle' && hasSeen(seen, info.breed, info.sceneId);
    replayInfo = visible ? info : null;
    if (replayButton.hidden === visible) replayButton.hidden = !visible;
  }
  replayButton.addEventListener('click', () => {
    const info = replayInfo;
    if (info && canOpen()) open(info.breed, info.sceneId, canOpen);
  });

  skip.addEventListener('click', close);
  proceed.addEventListener('click', close);
  root.addEventListener('click', event => { if (!panel.contains(event.target) && backdropCloses(openedAt, performance.now())) close(); });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') {
      const stops = [skip, proceed].filter(button => !button.hidden);
      const index = stops.indexOf(document.activeElement);
      event.preventDefault();
      const next = event.shiftKey ? (index <= 0 ? stops.length - 1 : index - 1) : (index + 1) % stops.length;
      stops[next].focus();
    }
  });
  // While a scene plays over the album, Esc closes the scene, not the album.
  album.addEventListener('cancel', event => { if (phase !== 'idle') event.preventDefault(); });

  // "추억 장면" in the album: cards for every scene seen so far.
  function renderMemories() {
    const grid = $('album-memories-grid'), list = seenScenes(seen);
    grid.replaceChildren();
    $('album-memories-note').textContent = list.length ? `모은 장면 ${list.length}개` : '산책하다 만나는 특별한 순간이 여기에 모여요.';
    for (const shot of list) {
      const card = document.createElement('button'), image = document.createElement('img'), label = document.createElement('strong'), name = document.createElement('small');
      card.type = 'button';
      card.className = 'photo-card memory-card';
      card.setAttribute('aria-haspopup', 'dialog');
      image.src = shot.still;
      image.loading = 'lazy';
      image.alt = '';
      label.textContent = breedName(shot.breed);
      name.textContent = shot.title;
      card.append(image, label, name);
      // An older scene without a saved name is told with the breed, not with today's friend.
      card.addEventListener('click', () => open(shot.breed, shot.sceneId, undefined, () => sceneName(names, shot.breed, shot.sceneId, breedName(shot.breed))));
      grid.append(card);
    }
  }
  new MutationObserver(() => { if (album.open) renderMemories(); }).observe(album, { attributes: true, attributeFilter: ['open'] });

  return {
    prepare,
    autoPlay,
    setReplay,
    play: (breed, sceneId) => open(breed, sceneId),
    seen: (breed, sceneId) => hasSeen(seen, breed, sceneId),
    count: sceneId => Object.keys(eventScenes[sceneId]?.breeds ?? {}).filter(breed => hasSeen(seen, breed, sceneId)).length,
    busy: () => phase !== 'idle',
    open: () => phase === 'open' || phase === 'closing'
  };
}

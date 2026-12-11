const byId = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

async function withPhotos(mode, action) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('little-paw-park.photos', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('photos', mode);
      const result = action(transaction.objectStore('photos'));
      transaction.oncomplete = () => resolve(result.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const savePhoto = photo => withPhotos('readwrite', store => store.add(photo));
export async function saveCanvasPhoto(source, photo) {
  // Copy immediately after the WebGL render, before its drawing buffer is cleared.
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1800 / Math.max(source.width, source.height));
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d');
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  // The downloaded print carries the same name and place as its album entry.
  const font = Math.max(12, Math.round(Math.min(canvas.width, canvas.height) * .028));
  const caption = photo.name + ' · ' + photo.place;
  context.font = '500 ' + font + 'px "Malgun Gothic", sans-serif';
  context.fillStyle = '#faf9f0eb';
  context.fillRect(font, canvas.height - font * 3.3, context.measureText(caption).width + font * 1.6, font * 2.2);
  context.fillStyle = '#43553d';
  context.textBaseline = 'middle';
  context.fillText(caption, font * 1.8, canvas.height - font * 2.2);
  photo.image = await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('capture')), 'image/jpeg', .9));
  await savePhoto(photo);
}

const friendKey = photo => JSON.stringify([photo.name, photo.species, photo.style]);

export function setupPhotoAlbum() {
  const dialog = byId('photo-album'), filter = byId('album-friend');
  const grid = byId('album-grid'), list = byId('album-list'), detail = byId('album-detail');
  let photos = [], revision = 0, selectedCard, shown;
  const urls = new Map();
  // Inside a Claude artifact a plain download link does nothing: the viewer only
  // saves a file the page hands over through its downloads capability. Elsewhere
  // (the local park) window.claude is absent and the link works as it is.
  const saver = window.claude?.use?.('downloads');
  if (saver) byId('photo-download').addEventListener('click', async event => {
    event.preventDefault();
    const photo = shown, link = event.currentTarget;
    try {
      const downloads = await saver;
      if (!downloads) throw new Error('unavailable');
      await downloads.save({ filename: link.download, data: photo.image });
    } catch (error) {
      if (error?.code !== 'declined' && shown === photo) byId('album-caption').textContent = error?.code === 'rate_limited' ? '잠시 뒤에 다시 눌러 주세요.' : '이 화면에서는 사진을 기기에 저장할 수 없어요.';
    }
  });
  function release() {
    grid.replaceChildren();
    byId('album-image').removeAttribute('src');
    byId('photo-download').removeAttribute('href');
    urls.forEach(url => URL.revokeObjectURL(url));
    urls.clear();
    photos = [];
    selectedCard = null;
  }
  function showDetail(photo, url, card) {
    selectedCard = card;
    shown = photo;
    byId('album-image').src = url;
    byId('album-image').alt = photo.name + ' · ' + photo.pose;
    byId('album-caption').textContent = [photo.name, photo.breed, photo.place, photo.pose, dateFormat.format(photo.taken)].join(' · ');
    const download = byId('photo-download');
    download.href = url;
    download.download = '발맞춤-' + photo.name + '-' + photo.taken + '.jpg';
    list.hidden = true;
    detail.hidden = false;
    byId('back-to-album').focus();
  }
  function render() {
    grid.replaceChildren();
    const matching = photos.filter(photo => !filter.value || friendKey(photo) === filter.value);
    byId('album-count').textContent = matching.length ? '사진 ' + matching.length + '장' : '산책 중에 찍은 첫 사진을 여기에 담아 보세요.';
    for (const photo of matching) {
      if (!urls.has(photo.id)) urls.set(photo.id, URL.createObjectURL(photo.image));
      const url = urls.get(photo.id);
      const card = document.createElement('button'), image = document.createElement('img'), label = document.createElement('strong'), place = document.createElement('small');
      card.className = 'photo-card';
      image.src = url;
      image.loading = 'lazy';
      image.alt = photo.pose;
      label.textContent = photo.name;
      place.textContent = photo.place;
      card.append(image, label, place);
      card.onclick = () => showDetail(photo, url, card);
      grid.append(card);
    }
  }
  filter.onchange = render;
  byId('close-album').onclick = () => dialog.close();
  byId('back-to-album').onclick = () => {
    detail.hidden = true;
    list.hidden = false;
    selectedCard?.focus();
  };
  dialog.addEventListener('close', () => { revision++; release(); });
  return async function openAlbum() {
    const current = ++revision;
    list.hidden = false;
    detail.hidden = true;
    byId('album-filter').hidden = true;
    filter.replaceChildren(new Option('모든 친구', ''));
    byId('album-count').textContent = '사진을 펼치는 중이에요.';
    dialog.showModal();
    try {
      const rows = await withPhotos('readonly', store => store.getAll());
      if (current !== revision || !dialog.open) return;
      photos = rows.reverse();
      const friends = new Map(photos.map(photo => [friendKey(photo), photo.name + ' · ' + photo.breed]));
      friends.forEach((label, key) => filter.add(new Option(label, key)));
      byId('album-filter').hidden = friends.size < 2;
      render();
    } catch {
      if (current === revision) byId('album-count').textContent = '사진첩을 열 수 없어요. 브라우저의 사이트 저장 공간을 확인해 주세요.';
    }
  };
}

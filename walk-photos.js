import * as THREE from './vendor/three.module.min.js';
import { benchPoint, terrainHeight } from './park-data.js?v=20261223-garden';
import { saveCanvasPhoto, setupPhotoAlbum } from './photo-album.js';

const el = id => document.getElementById(id);
const poseNames = { wave: '나란히 찰칵', gaze: '눈 맞추기', hug: '옆에서 꼭 안기' };
const v = (x, y, z) => new THREE.Vector3(x, y, z);

function chooseSpot(origin, yaw, canStand, distances = [1.5, 1.25, 1], forward = 0) {
  for (const radius of distances) {
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const angle = yaw + turn * Math.PI / 4;
      const x = origin.x + Math.cos(angle) * radius + Math.sin(angle) * forward;
      const z = origin.z - Math.sin(angle) * radius + Math.cos(angle) * forward;
      if (canStand(x, z)) return { angle, position: v(x, terrainHeight(x, z), z) };
    }
  }
  return null;
}

export function setupWalkPhotos({ renderer, scene, person, getPet, state, getYaw, canStand,
  prepare, restore, labels, poseArms, clearInput }) {
  const studio = el('photo-studio'), album = el('photo-album'), openAlbum = setupPhotoAlbum();
  const buttons = [...studio.querySelectorAll('[data-pose]')];
  const companionPose = studio.querySelector('[data-pose="hug"]');
  const shutter = el('photo-shutter');
  let shutterTimer;
  function clearShutter() {
    clearTimeout(shutterTimer);
    shutter.classList.remove('is-firing');
  }
  const camera = new THREE.PerspectiveCamera(37, 1, .1, 160);
  const hiddenProps = new Set();
  // Static scenery groups include benches, tables, lamps and plantings.
  // Inspect only nearby groups and restore their previous visibility on exit.
  const scenery = scene.children.filter(object => object.isGroup && object !== person.group && object !== getPet().group);
  let shot = null, dragX = null;
  const lookUp = v();
  const busy = value => {
    buttons.forEach(button => { button.disabled = value; });
    el('see-photos').disabled = value;
  };

  el('open-album').onclick = () => { clearInput(); openAlbum(); };
  el('see-photos').onclick = openAlbum;
  el('leave-photo').onclick = () => studio.close();
  el('take-photo').onclick = () => {
    const seat = prepare();
    const origin = person.group.position, pet = getPet(), preferred = getYaw();
    const spot = seat ? { angle: seat.bench.rotation, position: v().copy(seat.pet) } : chooseSpot(origin, preferred, canStand);
    // A narrow corner can have only one safe standing point for the companion.
    const position = spot?.position ?? pet.group.position.clone();
    const angle = spot?.angle ?? Math.atan2(origin.z - position.z, position.x - origin.x);
    const supportsHug = !seat || seat.sharedBench;
    const cat = state.pet === 'cat';
    companionPose.dataset.pose = supportsHug ? 'hug' : 'gaze';
    companionPose.textContent = poseNames[companionPose.dataset.pose];
    let hugSpot = null;
    if (supportsHug) {
      const spacing = pet.style.short ? .68 : .83 + ((pet.style.size ?? 1) - 1) * .55;
      hugSpot = seat
        ? { angle, position: v().copy(benchPoint(seat.bench, -.85 + spacing, .16, .92)) }
        : chooseSpot(origin, angle, canStand, [spacing, spacing - .06], cat ? .30 : .42);
    }
    if (!seat) origin.y = terrainHeight(origin.x, origin.z);
    shot = {
      position, angle, hugSpot, seat,
      orbit: 0, pose: null, started: 0, pending: false, saving: false,
      personYaw: person.group.rotation.y, petYaw: pet.group.rotation.y, petPosition: pet.group.position.clone()
    };
    // A seat keeps its own furniture in the picture: the bench, or the garden's table and pergola.
    shot.props = scenery.filter(object => object.visible && (!seat || object.userData.bench !== seat.bench && !(seat.bench.garden && object.userData.seatScenery && !(object.userData.gardenTable && Math.abs(object.position.z - seat.bench.z) > 3))) && object.position.distanceTo(origin) < 16);
    clearInput();
    busy(false);
    el('photo-status').textContent = '포즈를 고르면 사진을 찍어요.';
    studio.showModal();
  };
  studio.addEventListener('close', () => {
    clearShutter();
    if (!shot) return;
    person.group.rotation.y = shot.personYaw;
    person.root.rotation.x = 0;
    person.head.rotation.y = 0;
    person.head.rotation.x = 0;
    person.root.rotation.z = 0;
    person.root.position.y = 0;
    const pet = getPet();
    pet.group.position.copy(shot.petPosition);
    pet.group.rotation.y = shot.petYaw;
    pet.root.rotation.set(0, 0, 0);
    pet.head.rotation.x = 0;
    hiddenProps.forEach(object => { object.visible = true; });
    hiddenProps.clear();
    shot = null;
    dragX = null;
    restore();
  });
  const adjust = amount => {
    if (shot && !shot.pending && !shot.saving) shot.orbit = THREE.MathUtils.clamp(shot.orbit + amount, -.72, .72);
  };
  el('angle-left').onclick = () => adjust(-.18);
  el('angle-right').onclick = () => adjust(.18);
  const pad = el('photo-orbit');
  pad.onpointerdown = event => { dragX = event.clientX; pad.setPointerCapture(event.pointerId); };
  pad.onpointermove = event => {
    if (dragX === null || !pad.hasPointerCapture(event.pointerId)) return;
    adjust((dragX - event.clientX) * .005);
    dragX = event.clientX;
  };
  pad.onlostpointercapture = () => { dragX = null; };
  buttons.forEach(button => {
    button.onclick = () => {
      if (!shot || shot.pending || shot.saving) return;
      if (button.dataset.pose === 'hug' && !shot.hugSpot) {
        el('photo-status').textContent = '나란히 앉을 자리가 좁아요. 한 걸음 옮겨서 찍어 주세요.';
        return;
      }
      shot.pose = button.dataset.pose;
      shot.started = performance.now();
      shot.pending = true;
      busy(true);
      el('photo-status').textContent = '잠깐, 포즈를 잡고 있어요.';
    };
  });

  async function capture(session) {
    session.pending = false;
    session.saving = true;
    const photo = { name: state.name, species: state.pet, style: state.style, breed: getPet().style.name,
      pose: poseNames[session.pose], place: session.seat?.sharedBench ? session.seat.bench.name : el('location').textContent, taken: Date.now() };
    try {
      shutter.classList.add('is-firing');
      shutterTimer = setTimeout(clearShutter, 320);
      await saveCanvasPhoto(renderer.domElement, photo);
      if (shot === session) {
        el('photo-status').textContent = '방금 찍은 한 장을 사진첩에 담았어요.';
      }
    } catch {
      if (shot === session) el('photo-status').textContent = '사진을 저장하지 못했어요. 저장 공간을 확인하고 다시 찍어 주세요.';
    } finally {
      session.saving = false;
      if (shot === session) busy(false);
    }
  }

  function render(now, dt) {
    if (!shot || !studio.open) return false;
    const pet = getPet(), origin = person.group.position;
    const progress = THREE.MathUtils.smoothstep((now - shot.started) / 650, 0, 1);
    const turn = shot.pose === 'gaze' ? progress : 0;
    const hug = shot.pose === 'hug' ? progress : 0;
    const seat = shot.seat;
    const angle = hug ? shot.hugSpot.angle : shot.angle;
    const cat = state.pet === 'cat';
    person.group.rotation.y = seat ? seat.personYaw : angle + turn * Math.PI * .48 + hug * (cat ? .33 : .55);
    person.head.rotation.y = seat?.sharedBench ? turn * .85 + hug * .15 : 0;
    // On a seat of their own (a stump, the garden table, a cafe chair) the two turn to each other where they sit.
    const apart = seat && !seat.sharedBench ? turn : 0;
    const toPet = Math.atan2(shot.position.x - origin.x, shot.position.z - origin.z);
    if (apart) person.head.rotation.y = apart * THREE.MathUtils.clamp(Math.atan2(Math.sin(toPet - seat.personYaw), Math.cos(toPet - seat.personYaw)), -.95, .95);
    person.head.rotation.x = apart * .2;
    const leanForward = turn * .16 + hug * (cat ? .08 : .12), leanSide = -hug * (pet.style.short ? (seat ? .18 : .11) : .045);
    // Seated, the skinned walker leans from the chest: tilting the whole body would push the thighs through the seat.
    const chestOnly = Boolean(seat && person.rigged);
    person.root.rotation.x = chestOnly ? 0 : leanForward;
    person.root.rotation.z = chestOnly ? 0 : leanSide;
    if (chestOnly) person.tilt(leanForward * 1.6, leanSide * 1.6);
    const down = seat ? 0 : turn * .37 + hug * (cat ? .65 : .60);
    // The skinned walker squats on both feet: its short legs cannot fold into the kneel the code-built one does.
    person.root.position.y = person.rigged ? 0 : -down;
    if (person.rigged) person.squat(down);
    person.legs.forEach((leg, i) => {
      leg.rotation.x = seat ? -Math.PI/2 : person.rigged ? 0 : turn * (i === 0 ? -1.38 : -.32) - hug * (i === 0 ? 1.5 : 1.13);
      person.knees[i].rotation.x = seat ? Math.PI/2 : person.rigged ? 0 : turn * (i === 0 ? 1.98 : 1.86) + hug * (i === 0 ? 2.60 : 2.74);
    });
    pet.group.position.copy(shot.position);
    if (hug) {
      pet.group.position.lerp(shot.hugSpot.position, hug);
      if (!seat) pet.group.position.y = terrainHeight(pet.group.position.x, pet.group.position.z);
    }
    pet.group.rotation.y = angle - turn * Math.PI * .5;
    if (seat && !seat.sharedBench) {
      const facing = toPet + Math.PI, swing = Math.atan2(Math.sin(facing - seat.petYaw), Math.cos(facing - seat.petYaw));
      pet.group.rotation.y = seat.petYaw + swing * apart * .8;
    }
    pet.root.position.y = 0;
    pet.root.rotation.x = -.08;
    pet.tail.rotation.z = Math.sin(now * .005) * .15;
    pet.head.rotation.set(-turn * (apart ? .38 : .2), 0, 0);
    pet.head.position.set(0, 1, .5);
    pet.nibble.visible = false;
    pet.body.scale.y = .45;
    pet.body.scale.z = .55;
    pet.legs.forEach((leg, i) => { leg.rotation.x = i % 2 ? 0 : -1.15; });
    if (pet.rigged) pet.animate(dt, { seated: true, stride: 0, speed: 0,
      reach: apart ? lookUp.set(origin.x, origin.y + 1.5, origin.z) : null, reachBlend: apart * .5 });
    const wrists = {};
    person.face?.(hug && progress === 1 ? 'laugh' : 'happy');
    const wave = person.metrics.wave;
    if (shot.pose === 'wave') wrists[-1] = v(wave[0], wave[1] + wave[2] * progress, wave[3]);
    if (hug) {
      // One arm passes behind the shoulders. The other rests against the near side of the chest.
      const aroundShoulder = cat ? v(.29,.81,.16) : v(.26,.68,.19);
      const nearChest = cat ? v(-.25,.70,.61) : v(-.23,.57,.60);
      wrists[1] = person.root.worldToLocal(pet.group.localToWorld(aroundShoulder));
      wrists[-1] = person.root.worldToLocal(pet.group.localToWorld(nearChest));
    }
    poseArms(false, Boolean(seat) || turn > .5, now / 1000, progress === 1 && shot.pending ? 1 : dt, wrists, Boolean(seat));

    const center = origin.clone().lerp(pet.group.position, .5);
    center.y += 1.23 - .22 * hug;
    if (seat) center.y = origin.y + 1.20;
    if(seat?.bench.sculpture)center.set(seat.bench.x,seat.bench.y+1.35,seat.bench.z);
    // View taller companions from the person's side so both faces remain visible.
    const orbit = !pet.style.short && hug ? THREE.MathUtils.lerp(shot.orbit, shot.orbit * .60 - .19, hug) : shot.orbit;
    const yaw = angle + orbit, direction = v(Math.sin(yaw), .22, Math.cos(yaw)).normalize();
    const aspect = innerWidth / innerHeight;
    const width = seat?.bench.sculpture ? 7.9 : seat ? Math.max(4.8, origin.distanceTo(pet.group.position) + 2) : 3.8 - .9 * hug;
    const height = Math.max(4.9 - hug, width / aspect);
    let distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(37 / 2)));
    camera.fov = 37;
    // A stump faces the stage: on a tall screen the camera would back through the stage wall, so it stops short and widens instead.
    // The garden seat is the same under its pergola: from further back the roof and lights hang across the faces.
    if (seat) {
      const room = Math.min(seat.maxDistance || Infinity, seat.backdropZ && direction.z > .05 ? (seat.backdropZ - center.z) / direction.z : Infinity);
      if (room < distance) {
        distance = room;
        camera.fov = Math.min(64, THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * distance))));
      }
    }
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.lookAt(center);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    labels.forEach(label => { label.visible = false; });
    shot.props.forEach(object => {
      const dx = object.position.x - center.x, dz = object.position.z - center.z;
      const ahead = dx * direction.x + dz * direction.z;
      const blocks = ahead > .1 && ahead < distance + 2 && Math.abs(dx * direction.z - dz * direction.x) < 3.5;
      if (blocks) { object.visible = false; hiddenProps.add(object); }
      else if (hiddenProps.delete(object)) object.visible = true;
    });
    renderer.render(scene, camera);
    if (shot.pending && progress === 1) capture(shot);
    return true;
  }
  return { render, openAlbum, active: () => studio.open || album.open };
}

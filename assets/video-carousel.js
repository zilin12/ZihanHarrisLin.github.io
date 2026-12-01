const canEmbedVideo = (location.protocol === "https:" || location.protocol === "http:") && window.origin !== "null";

document.querySelectorAll("[data-video-carousel]").forEach(carousel => {
  const scene = carousel.querySelector(".video-carousel-scene");
  const track = scene.querySelector(".video-carousel-track");
  const clips = [...track.querySelectorAll(".video-carousel-slide")];
  if (!clips.length) return;

  const controls = carousel.querySelector(".video-carousel-controls");
  const picker = controls.querySelector(".video-carousel-picker");
  const rotation = controls.querySelector(".video-carousel-rotation");
  const position = carousel.querySelector("[data-video-position]");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const faces = [...clips];
  let turn = 0;
  let current = -1;
  let player = null;
  let drag = null;
  let timer;
  let inView = false;
  let paused = motion.matches;
  let lastWheel = -Infinity;

  // Fill the ring with alternate stills when there are only a few clips.
  const repeats = clips.length === 1 ? 1 : Math.ceil(7 / clips.length);
  for (let repeat = 1; repeat < repeats; repeat++) {
    clips.forEach(clip => {
      const face = clip.cloneNode(true);
      const image = face.querySelector("img");
      image.src = image.src.replace(/\/mqdefault\.jpg$/, `/hq${1 + (repeat - 1) % 3}.jpg`);
      faces.push(face);
      track.append(face);
    });
  }

  const angle = 360 / faces.length;
  const wrap = (index, count) => ((index % count) + count) % count;
  const rotate = degrees => track.style.setProperty("--rotation", `${degrees}deg`);
  const playButtons = faces.map((face, index) => {
    face.style.setProperty("--card-angle", `${index * angle}deg`);
    const play = face.querySelector(".video-carousel-play");
    play.addEventListener("click", () => {
      const offset = wrap(index - current, faces.length);
      if (offset) {
        settle(turn + (offset > faces.length / 2 ? offset - faces.length : offset));
      } else if (canEmbedVideo && !player) {
        const template = face.querySelector("template[data-youtube-embed]");
        player = template.content.firstElementChild.cloneNode(true);
        const url = new URL(player.src);
        url.searchParams.set("autoplay", "1");
        player.src = url.href;
        template.after(player);
        player.focus({ preventScroll: true });
        play.hidden = true;
        schedule();
      }
    });
    return play;
  });

  const choices = clips.map((clip, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-controls", track.id);
    button.append(clip.querySelector("img").cloneNode(), `Clip ${index + 1}`);
    button.addEventListener("click", () => {
      const ahead = wrap(index - current, clips.length);
      settle(turn + (ahead > clips.length / 2 ? ahead - clips.length : ahead));
    });
    picker.append(button);
    return button;
  });

  function schedule() {
    clearTimeout(timer);
    if (paused || !inView || document.hidden || player || drag) return;
    timer = setTimeout(() => {
      // Leave a focused link or play button in place until focus moves away.
      if (track.querySelector(":focus-visible")) return;
      settle(turn + 1, true);
    }, 5000);
  }

  function settle(nextTurn, automatic = false) {
    if (current !== -1) scene.dataset.gallery = "animated";
    turn = nextTurn;
    rotate(-turn * angle);
    const index = wrap(turn, faces.length);
    if (index !== current) {
      if (track.contains(document.activeElement)) scene.focus({ preventScroll: true });
      player?.remove();
      player = null;
      current = index;
      faces.forEach((face, i) => {
        const offset = wrap(i - current, faces.length);
        const active = offset === 0;
        face.toggleAttribute("data-active", active);
        face.inert = !active && offset !== 1 && offset !== faces.length - 1;
        const play = playButtons[i];
        play.hidden = face.inert || (active && !canEmbedVideo);
        play.tabIndex = active ? 0 : -1;
        play.setAttribute("aria-label", `${active ? "Play" : "Show"} soccer clip ${i % clips.length + 1}`);
      });
      const clip = current % clips.length;
      choices.forEach((button, i) => button.setAttribute("aria-current", String(i === clip)));
      if (clips.length > 1) {
        position.setAttribute("aria-live", automatic ? "off" : "polite");
        position.textContent = `Clip ${clip + 1} of ${clips.length}`;
      }
    }
    schedule();
  }

  settle(0);
  if (clips.length === 1) return;

  track.style.setProperty("--radius-ratio", .53 / Math.tan(Math.PI / faces.length));
  scene.dataset.gallery = "";
  scene.tabIndex = 0;
  scene.setAttribute("aria-describedby", "soccer-gallery-instructions");
  controls.hidden = false;

  function updateRotationControl() {
    rotation.textContent = paused ? "Resume rotation" : "Pause rotation";
    schedule();
  }

  rotation.addEventListener("click", () => {
    paused = !paused;
    updateRotationControl();
  });
  motion.addEventListener("change", () => {
    if (motion.matches) {
      paused = true;
      updateRotationControl();
    }
  });
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }, { threshold: .25 }).observe(scene);
  document.addEventListener("visibilitychange", schedule);
  track.addEventListener("focusout", schedule);
  updateRotationControl();

  carousel.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    settle(turn + (event.key === "ArrowRight" ? 1 : -1));
  });

  scene.addEventListener("wheel", event => {
    const delta = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX;
    if (event.ctrlKey || !delta || Math.abs(delta) < Math.abs(event.deltaY)) return;
    event.preventDefault();
    const start = event.timeStamp - lastWheel > 180;
    lastWheel = event.timeStamp;
    if (start) settle(turn + Math.sign(delta));
  }, { passive: false });

  scene.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
    schedule();
  });

  scene.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy)) return;
      drag.active = true;
      scene.setPointerCapture(event.pointerId);
      scene.dataset.dragging = "";
    }
    if (!motion.matches) {
      const fraction = Math.max(-1, Math.min(1, dx / (scene.clientWidth * .32)));
      rotate((fraction - turn) * angle);
    }
  });

  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const active = drag.active;
    drag = null;
    delete scene.dataset.dragging;
    const threshold = Math.min(90, Math.max(42, scene.clientWidth * .14));
    const steps = active && event.type === "pointerup" && Math.abs(dx) >= threshold ? -Math.sign(dx) : 0;
    settle(turn + steps);
  }

  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  scene.addEventListener("lostpointercapture", event => {
    if (event.target === scene) finishDrag(event);
  });
});

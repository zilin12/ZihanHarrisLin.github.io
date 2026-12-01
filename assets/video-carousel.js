const canEmbedVideo = (location.protocol === "https:" || location.protocol === "http:") && window.origin !== "null";

document.querySelectorAll("[data-video-carousel]").forEach(carousel => {
  const scene = carousel.querySelector(".video-carousel-scene");
  const track = scene.querySelector(".video-carousel-track");
  const slides = [...track.querySelectorAll(".video-carousel-slide")];
  if (!slides.length) return;

  let player = null;
  slides.forEach(slide => {
    if (!canEmbedVideo) return;
    const play = slide.querySelector(".video-carousel-play");
    const template = slide.querySelector("template[data-youtube-embed]");
    play.hidden = false;
    play.addEventListener("click", () => {
      player = template.content.firstElementChild.cloneNode(true);
      const url = new URL(player.src);
      url.searchParams.set("autoplay", "1");
      player.src = url.href;
      template.after(player);
      player.focus({ preventScroll: true });
      play.hidden = true;
    });
  });
  if (slides.length === 1) return;

  const controls = carousel.querySelector(".video-carousel-controls");
  const picker = controls.querySelector(".video-carousel-picker");
  const position = carousel.querySelector("[data-video-position]");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const angle = 360 / slides.length;
  let turn = 0;
  let current = -1;
  let drag = null;

  const wrap = index => ((index % slides.length) + slides.length) % slides.length;
  const rotate = degrees => track.style.setProperty("--rotation", `${degrees}deg`);
  const buttons = slides.map((slide, index) => {
    slide.style.setProperty("--card-angle", `${index * angle}deg`);
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-controls", track.id);
    button.append(slide.querySelector("img").cloneNode(), `Clip ${index + 1}`);
    button.addEventListener("click", () => {
      const ahead = wrap(index - current);
      settle(turn + (ahead > slides.length / 2 ? ahead - slides.length : ahead));
    });
    picker.append(button);
    return button;
  });

  function settle(nextTurn) {
    if (current !== -1) scene.dataset.gallery = "animated";
    turn = nextTurn;
    rotate(-turn * angle);
    const index = wrap(turn);
    if (index === current) return;

    if (scene.contains(document.activeElement)) scene.focus({ preventScroll: true });
    if (player) {
      // Remove the iframe when its card rotates away so playback stops.
      player.remove();
      player = null;
      slides[current].querySelector(".video-carousel-play").hidden = false;
    }
    slides.forEach((slide, i) => {
      slide.inert = i !== index;
      buttons[i].setAttribute("aria-current", String(i === index));
    });
    current = index;
    position.textContent = `Clip ${index + 1} of ${slides.length}`;
  }

  track.style.setProperty("--radius-ratio", Math.max(.5, .55 / Math.tan(Math.PI / slides.length)));
  scene.dataset.gallery = "";
  scene.tabIndex = 0;
  scene.setAttribute("aria-describedby", "soccer-gallery-instructions");
  controls.hidden = false;
  settle(0);

  carousel.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    settle(turn + (event.key === "ArrowRight" ? 1 : -1));
  });

  scene.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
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
      const fraction = Math.max(-1, Math.min(1, dx / (scene.clientWidth * .7)));
      rotate((fraction - turn) * angle);
    }
  });

  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const active = drag.active;
    drag = null;
    delete scene.dataset.dragging;
    if (!active) return;
    const threshold = Math.min(90, Math.max(42, scene.clientWidth * .14));
    const steps = event.type === "pointerup" && Math.abs(dx) >= threshold ? -Math.sign(dx) : 0;
    settle(turn + steps);
  }

  scene.addEventListener("pointerup", finishDrag);
  scene.addEventListener("pointercancel", finishDrag);
  scene.addEventListener("lostpointercapture", event => {
    if (event.target === scene) finishDrag(event);
  });
});

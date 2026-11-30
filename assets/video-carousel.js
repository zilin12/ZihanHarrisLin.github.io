const canEmbedVideo = (location.protocol === "https:" || location.protocol === "http:") && window.origin !== "null";

document.querySelectorAll("[data-video-carousel]").forEach(carousel => {
  const track = carousel.querySelector(".video-carousel-track");
  const slides = [...track.querySelectorAll(".video-carousel-slide")];
  if (!slides.length) return;

  const controls = carousel.querySelector(".video-carousel-controls");
  const previous = controls.querySelector("[data-previous-video]");
  const next = controls.querySelector("[data-next-video]");
  const position = controls.querySelector("[data-video-position]");
  let current = -1;
  let player = null;
  let scrollFrame = null;

  // Local files and opaque previews keep the YouTube link without loading the player.
  if (canEmbedVideo) track.setAttribute("data-embedded", "");

  function select(index) {
    if (index === current) return;
    current = index;
    previous.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === slides.length - 1));
    position.textContent = `${index + 1} / ${slides.length}`;

    // Unmount the outgoing iframe so offscreen videos stop playing.
    player?.remove();
    player = null;
    if (canEmbedVideo) {
      const template = slides[index].querySelector("template[data-youtube-embed]");
      player = template.content.firstElementChild.cloneNode(true);
      template.after(player);
    }
  }

  function navigate(index) {
    if (index < 0 || index >= slides.length) return;
    track.scrollTo({ left: slides[index].offsetLeft, behavior: "instant" });
    select(index);
  }

  select(0);
  if (slides.length === 1) return;

  controls.hidden = false;
  track.tabIndex = 0;
  previous.addEventListener("click", () => navigate(current - 1));
  next.addEventListener("click", () => navigate(current + 1));
  track.addEventListener("keydown", event => {
    if (event.target !== track || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    navigate(current + (event.key === "ArrowRight" ? 1 : -1));
  });
  track.addEventListener("scroll", () => {
    if (scrollFrame !== null) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = null;
      const nearest = slides.reduce((best, slide, index) =>
        Math.abs(slide.offsetLeft - track.scrollLeft) < Math.abs(slides[best].offsetLeft - track.scrollLeft)
          ? index
          : best, 0);
      select(nearest);
    });
  }, { passive: true });
});

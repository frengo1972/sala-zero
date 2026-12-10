(() => {
  const button = document.querySelector("#preview-motion");
  const previews = [...document.querySelectorAll("img[data-preview]")];
  if (!button || !previews.length || !("IntersectionObserver" in window)) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();
  const stills = new Map(previews.map(img => [img, img.getAttribute("src")]));
  let enabled = !motion.matches;

  function update(img) {
    const next = enabled && !document.hidden && visible.has(img) && img.dataset.preview
      ? img.dataset.preview
      : stills.get(img);
    if (img.getAttribute("src") !== next) img.src = next;
  }

  function render() {
    button.setAttribute("aria-pressed", String(enabled));
    previews.forEach(update);
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= 0.25) visible.add(target);
      else visible.delete(target);
      update(target);
    }
  }, { threshold: 0.25 });

  previews.forEach(img => {
    observer.observe(img);
    img.addEventListener("error", () => {
      if (img.getAttribute("src") !== img.dataset.preview) return;
      delete img.dataset.preview;
      update(img);
    });
  });
  document.addEventListener("visibilitychange", render);
  button.addEventListener("click", () => {
    enabled = !enabled;
    render();
  });
  motion.addEventListener("change", () => {
    enabled = !motion.matches;
    render();
  });

  button.hidden = false;
  render();
})();

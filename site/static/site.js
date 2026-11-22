// Video log behaviour: search on the home page, and the format switcher on
// video pages. Plain JavaScript, no dependencies; the site works without it.

document.addEventListener('DOMContentLoaded', () => {
  // Search: filter entries as you type, matching titles, summaries and tags.
  const search = document.getElementById('search');
  if (search) {
    const entries = [...document.querySelectorAll('.entry')];
    const none = document.querySelector('.no-results');
    const apply = () => {
      const words = search.value.toLowerCase().replace(/#/g, '').split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const e of entries) {
        const text = e.dataset.search || '';
        const match = words.every((w) => text.includes(w));
        e.hidden = !match;
        if (match) shown++;
      }
      if (none) none.hidden = shown > 0;
    };
    search.addEventListener('input', apply);
    // Allow links such as index.html?q=simulation.
    const q = new URLSearchParams(location.search).get('q');
    if (q) {
      search.value = q;
      apply();
    }
  }

  // Format switcher: swap the video source, keeping the playback position.
  const video = document.querySelector('.player video');
  const buttons = [...document.querySelectorAll('.formats button')];
  if (video && buttons.length) {
    const choose = (button, keepTime) => {
      const time = keepTime ? video.currentTime : 0;
      const playing = !video.paused;
      video.poster = button.dataset.poster;
      video.width = Number(button.dataset.width);
      video.height = Number(button.dataset.height);
      video.querySelector('source').src = button.dataset.src;
      video.load();
      if (time > 0) video.currentTime = time;
      if (playing) video.play();
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
    };
    for (const b of buttons) b.addEventListener('click', () => choose(b, true));
    // On a portrait screen, start with the vertical version if there is one.
    if (window.matchMedia('(orientation: portrait)').matches) {
      const vertical = buttons.find((b) => b.textContent.trim() === 'vertical');
      if (vertical) choose(vertical, false);
    }
  }
});

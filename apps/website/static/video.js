for (const player of document.querySelectorAll('[data-video-player]')) {
  player.querySelector('.video-poster')?.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = player.dataset.videoUrl;
    iframe.title = 'Moneta demo video';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.allowFullscreen = true;
    player.replaceChildren(iframe);
    player.dataset.loaded = '';
  }, { once: true });
}

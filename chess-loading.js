(() => {
  const options = ['medical-pulse', 'knowledge-journey', 'question-cards'];
  const visual = document.querySelector('#gameLoading .chess-loading-visual');
  if (!visual) return;

  window.selectChessLoadingAnimation = function selectChessLoadingAnimation() {
    const requested = new URLSearchParams(window.location.search).get('loadingAnimation');
    const selected = options.includes(requested)
      ? requested
      : options[Math.floor(Math.random() * options.length)];
    visual.classList.toggle('is-knowledge-journey', selected === 'knowledge-journey');
    visual.classList.toggle('is-question-cards', selected === 'question-cards');
    visual.dataset.animation = selected;
    return selected;
  };

  // Select before the initial game-page loading overlay is painted.
  window.selectChessLoadingAnimation();
})();

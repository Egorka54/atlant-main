class Burger {
  selectors = {
    burgerButton: '[data-js-burger-button]',
    closeAction: '[data-js-overlay-exit]',
    navigationLinks: '[data-js-overlay-link]',
    overlay: '[data-js-header-overlay]',
  }

  stateClasses = {
    visuallyHidden: 'visually-hidden',
  }

  constructor() {
    this.burgerButton = document.querySelector(this.selectors.burgerButton);
    this.overlay = document.querySelector(this.selectors.overlay);

    if (!this.burgerButton || !this.overlay) {
      return;
    }

    this.closeAction = document.querySelector(this.selectors.closeAction);
    this.navigationLinks = [...document.querySelectorAll(this.selectors.navigationLinks)];
    this.bindEvents();
  }

  bindEvents() {
    this.burgerButton.addEventListener('click', () => {
      this.toggle();
    });

    this.closeAction?.addEventListener('click', () => {
      this.close();
    });

    this.navigationLinks.forEach((link) => {
      link.addEventListener('click', () => {
        this.close();
      });
    });
  }

  toggle(forceState) {
    const shouldOpen = typeof forceState === 'boolean'
      ? forceState
      : this.overlay.classList.contains(this.stateClasses.visuallyHidden);

    this.overlay.classList.toggle(this.stateClasses.visuallyHidden, !shouldOpen);
    document.documentElement.classList.toggle('is-lock', shouldOpen);
  }

  close() {
    this.toggle(false);
  }
}

export default Burger;

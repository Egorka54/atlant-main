class TeamCards {
  selectors = {
    buttons: '[data-js-team-button]',
    cards: '[data-js-team-card]',
  }

  stateClasses = {
    active: 'is-active',
  }

  constructor() {
    this.cards = [...document.querySelectorAll(this.selectors.cards)];

    if (!this.cards.length) {
      return;
    }

    this.bindEvents();
  }

  bindEvents() {
    this.cards.forEach((card) => {
      const button = card.querySelector(this.selectors.buttons);

      button?.addEventListener('click', () => {
        const isActive = card.classList.contains(this.stateClasses.active);

        this.cards.forEach((item) => {
          item.classList.remove(this.stateClasses.active);
          item.querySelector(this.selectors.buttons)?.setAttribute('aria-expanded', 'false');
        });

        if (!isActive) {
          card.classList.add(this.stateClasses.active);
          button.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }
}

export default TeamCards;

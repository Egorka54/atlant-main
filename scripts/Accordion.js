class Accordion {
  selectors = {
    accordions: '[data-js-accordion]',
    buttons: '[data-js-accordion-button]',
    items: '[data-js-accordion-item]',
  }

  stateClasses = {
    active: 'is-active',
  }

  constructor() {
    this.accordions = [...document.querySelectorAll(this.selectors.accordions)];

    if (!this.accordions.length) {
      return;
    }

    this.bindEvents();
  }

  bindEvents() {
    this.accordions.forEach((accordion) => {
      const items = [...accordion.querySelectorAll(this.selectors.items)];

      items.forEach((item) => {
        const button = item.querySelector(this.selectors.buttons);

        button?.addEventListener('click', () => {
          const isActive = item.classList.contains(this.stateClasses.active);

          items.forEach((accordionItem) => {
            accordionItem.classList.remove(this.stateClasses.active);
            accordionItem.querySelector(this.selectors.buttons)?.setAttribute('aria-expanded', 'false');
          });

          if (!isActive) {
            item.classList.add(this.stateClasses.active);
            button.setAttribute('aria-expanded', 'true');
          }
        });
      });
    });
  }
}

export default Accordion;

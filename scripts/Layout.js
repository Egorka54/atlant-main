class Layout {
  selectors = {
    slots: '[data-js-layout]',
    navLinks: '[data-js-nav-link]',
  }

  async render() {
    const slots = [...document.querySelectorAll(this.selectors.slots)];

    await Promise.all(slots.map((slot) => this.renderSlot(slot)));
    this.markCurrentPage();
  }

  async renderSlot(slot) {
    const templateName = slot.dataset.jsLayout;
    const response = await fetch(`./partials/${templateName}.html`);
    const html = await response.text();

    slot.outerHTML = html;
  }

  markCurrentPage() {
    const currentPage = document.body.dataset.page;

    document.querySelectorAll(this.selectors.navLinks).forEach((link) => {
      const isCurrent = link.dataset.jsNavLink === currentPage;

      link.classList.toggle('is-active', isCurrent);
      link.setAttribute('aria-current', isCurrent ? 'page' : 'false');
    });
  }
}

export default Layout;

import Storage from './Storage.js';

class SiteShell {
  selectors = {
    adminLinks: '[data-js-admin-link]',
    authGuest: '[data-js-auth-guest]',
    authUser: '[data-js-auth-user]',
    cartCounts: '[data-js-cart-count]',
    logoutButtons: '[data-js-logout-button]',
    newsletterForms: '[data-js-newsletter-form]',
    userNames: '[data-js-user-name]',
    userRoles: '[data-js-user-role]',
  }

  stateClasses = {
    visuallyHidden: 'visually-hidden',
  }

  constructor() {
    this.bindEvents();
    this.render();
  }

  bindEvents() {
    document.querySelectorAll(this.selectors.logoutButtons).forEach((button) => {
      button.addEventListener('click', () => {
        Storage.clearCurrentUser();
        window.dispatchEvent(new CustomEvent('auth:changed'));
        this.showToast('Вы вышли из аккаунта', 'success');
      });
    });

    document.querySelectorAll(this.selectors.newsletterForms).forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        form.reset();
        this.showToast('Подписка оформлена. Будем присылать только важные обновления.', 'success');
      });
    });

    window.addEventListener('auth:changed', () => {
      this.render();
    });

    window.addEventListener('cart:changed', () => {
      this.renderCartCount();
    });
  }

  render() {
    const currentUser = Storage.getCurrentUser();
    const isAuthorized = Boolean(currentUser);

    document.querySelectorAll(this.selectors.authGuest).forEach((element) => {
      element.classList.toggle(this.stateClasses.visuallyHidden, isAuthorized);
    });

    document.querySelectorAll(this.selectors.authUser).forEach((element) => {
      element.classList.toggle(this.stateClasses.visuallyHidden, !isAuthorized);
    });

    document.querySelectorAll(this.selectors.userNames).forEach((element) => {
      element.textContent = currentUser?.fullName || '';
    });

    document.querySelectorAll(this.selectors.userRoles).forEach((element) => {
      const roleName = currentUser?.role === 'admin' ? 'Администратор' : 'Клиент';

      element.textContent = currentUser ? roleName : '';
    });

    document.querySelectorAll(this.selectors.adminLinks).forEach((element) => {
      element.classList.toggle(this.stateClasses.visuallyHidden, currentUser?.role !== 'admin');
    });

    this.renderCartCount();
  }

  renderCartCount() {
    const cartCount = Storage.getCart().length;

    document.querySelectorAll(this.selectors.cartCounts).forEach((element) => {
      element.textContent = cartCount;
    });
  }

  showToast(text, type = 'success') {
    window.dispatchEvent(new CustomEvent('app:toast', {
      detail: {
        text,
        type,
      },
    }));
  }
}

export default SiteShell;

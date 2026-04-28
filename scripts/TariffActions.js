import Storage from './Storage.js';

class TariffActions {
  selectors = {
    buttons: '[data-js-buy-button]',
  }

  constructor() {
    this.buttons = [...document.querySelectorAll(this.selectors.buttons)];

    if (!this.buttons.length) {
      return;
    }

    this.bindEvents();
  }

  bindEvents() {
    this.buttons.forEach((button) => {
      button.addEventListener('click', () => {
        this.handlePurchase(button);
      });
    });
  }

  handlePurchase(button) {
    const currentUser = Storage.getCurrentUser();

    if (!currentUser) {
      window.dispatchEvent(new CustomEvent('app:toast', {
        detail: {
          text: 'Чтобы добавить абонемент в корзину, войдите в аккаунт.',
          type: 'warning',
        },
      }));
      window.dispatchEvent(new CustomEvent('auth:open', {
        detail: {
          mode: 'register',
        },
      }));

      return;
    }

    Storage.addToCart({
      id: button.dataset.tariffId,
      title: button.dataset.tariffTitle,
      price: Number(button.dataset.tariffPrice),
    });
    window.dispatchEvent(new CustomEvent('cart:changed'));
    window.dispatchEvent(new CustomEvent('app:toast', {
      detail: {
        text: `Абонемент «${button.dataset.tariffTitle}» добавлен в корзину.`,
        type: 'success',
      },
    }));
  }
}

export default TariffActions;

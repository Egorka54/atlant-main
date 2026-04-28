import Api from './Api.js';
import Storage from './Storage.js';

class CartPage {
  selectors = {
    checkoutButton: '[data-js-cart-checkout]',
    clearButton: '[data-js-cart-clear]',
    list: '[data-js-cart-list]',
    page: '[data-js-cart-page]',
    status: '[data-js-cart-status]',
    summaryTotal: '[data-js-cart-total]',
  }

  constructor() {
    this.page = document.querySelector(this.selectors.page);

    if (!this.page) {
      return;
    }

    this.list = this.page.querySelector(this.selectors.list);
    this.summaryTotal = this.page.querySelector(this.selectors.summaryTotal);
    this.status = this.page.querySelector(this.selectors.status);
    this.checkoutButton = this.page.querySelector(this.selectors.checkoutButton);
    this.clearButton = this.page.querySelector(this.selectors.clearButton);
    this.bindEvents();
    this.render();
  }

  bindEvents() {
    this.list.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-js-cart-remove]');

      if (!removeButton) {
        return;
      }

      Storage.removeFromCart(Number(removeButton.dataset.jsCartRemove));
      window.dispatchEvent(new CustomEvent('cart:changed'));
      this.render();
    });

    this.clearButton?.addEventListener('click', () => {
      Storage.clearCart();
      window.dispatchEvent(new CustomEvent('cart:changed'));
      this.render();
    });

    this.checkoutButton?.addEventListener('click', () => {
      this.checkout();
    });

    window.addEventListener('auth:changed', () => {
      this.render();
    });

    window.addEventListener('cart:changed', () => {
      this.render();
    });
  }

  render() {
    const cart = Storage.getCart();
    const currentUser = Storage.getCurrentUser();
    const total = cart.reduce((sum, item) => sum + Number(item.price), 0);

    this.summaryTotal.textContent = `${total.toLocaleString('ru-RU')} ₽`;

    if (!cart.length) {
      this.list.innerHTML = `
        <article class="cart-page__empty">
          <h3>Корзина пока пуста</h3>
          <p>Добавьте подходящий абонемент на главной странице или в разделе с тарифами.</p>
        </article>
      `;
      this.status.textContent = 'Вы можете собрать заказ из нескольких абонементов или очистить корзину в любой момент.';

      return;
    }

    this.list.innerHTML = cart.map((item, index) => {
      return `
        <article class="cart-page__item">
          <div>
            <h3>${item.title}</h3>
            <p>Доступ к клубу и сервисам по выбранному тарифу.</p>
          </div>
          <div class="cart-page__item-actions">
            <strong>${Number(item.price).toLocaleString('ru-RU')} ₽</strong>
            <button type="button" data-js-cart-remove="${index}">Удалить</button>
          </div>
        </article>
      `;
    }).join('');

    this.status.textContent = currentUser
      ? `Заказ будет оформлен на ${currentUser.fullName}. Телефон подставится автоматически из профиля.`
      : 'Для оформления заказа необходимо войти в аккаунт.';
  }

  async checkout() {
    const currentUser = Storage.getCurrentUser();
    const cart = Storage.getCart();

    if (!cart.length) {
      window.dispatchEvent(new CustomEvent('app:toast', {
        detail: {
          text: 'Сначала добавьте абонементы в корзину.',
          type: 'warning',
        },
      }));

      return;
    }

    if (!currentUser) {
      window.dispatchEvent(new CustomEvent('auth:open', {
        detail: {
          mode: 'login',
        },
      }));

      return;
    }

    try {
      const response = await Api.post('/api/orders', {
        requesterId: currentUser.id,
        items: cart,
      });

      Storage.clearCart();
      Storage.setCurrentUser(response.user);
      window.dispatchEvent(new CustomEvent('auth:changed'));
      window.dispatchEvent(new CustomEvent('cart:changed'));
      window.dispatchEvent(new CustomEvent('app:toast', {
        detail: {
          text: `Заказ оформлен. Итоговая сумма: ${response.order.total.toLocaleString('ru-RU')} ₽.`,
          type: 'success',
        },
      }));
      this.render();
    } catch (error) {
      window.dispatchEvent(new CustomEvent('app:toast', {
        detail: {
          text: error.message,
          type: 'error',
        },
      }));
    }
  }
}

export default CartPage;

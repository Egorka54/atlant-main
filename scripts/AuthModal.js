import Api from './Api.js';
import Storage from './Storage.js';

class AuthModal {
  selectors = {
    closeButtons: '[data-js-auth-close]',
    loginForm: '[data-js-auth-form="login"]',
    modal: '[data-js-auth-modal]',
    openButtons: '[data-js-auth-open]',
    registerForm: '[data-js-auth-form="register"]',
    status: '[data-js-auth-status]',
    tabButtons: '[data-js-auth-tab]',
  }

  stateClasses = {
    active: 'is-active',
    visuallyHidden: 'visually-hidden',
  }

  constructor() {
    this.modal = document.querySelector(this.selectors.modal);

    if (!this.modal) {
      return;
    }

    this.status = this.modal.querySelector(this.selectors.status);
    this.loginForm = this.modal.querySelector(this.selectors.loginForm);
    this.registerForm = this.modal.querySelector(this.selectors.registerForm);
    this.bindEvents();
  }

  bindEvents() {
    document.querySelectorAll(this.selectors.openButtons).forEach((button) => {
      button.addEventListener('click', () => {
        this.open(button.dataset.jsAuthOpen);
      });
    });

    document.querySelectorAll(this.selectors.closeButtons).forEach((button) => {
      button.addEventListener('click', () => {
        this.close();
      });
    });

    document.querySelectorAll(this.selectors.tabButtons).forEach((button) => {
      button.addEventListener('click', () => {
        this.switchTab(button.dataset.jsAuthTab);
      });
    });

    this.loginForm?.addEventListener('submit', (event) => {
      this.handleLogin(event);
    });

    this.registerForm?.addEventListener('submit', (event) => {
      this.handleRegister(event);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.isOpened()) {
        this.close();
      }
    });

    window.addEventListener('auth:open', (event) => {
      this.open(event.detail.mode);
    });
  }

  open(mode = 'login') {
    this.modal.classList.remove(this.stateClasses.visuallyHidden);
    document.documentElement.classList.add('is-lock');
    this.switchTab(mode);
    this.clearStatus();
  }

  close() {
    this.modal.classList.add(this.stateClasses.visuallyHidden);
    document.documentElement.classList.remove('is-lock');
    this.clearStatus();
  }

  switchTab(mode) {
    const isLogin = mode === 'login';

    this.loginForm.classList.toggle(this.stateClasses.visuallyHidden, !isLogin);
    this.registerForm.classList.toggle(this.stateClasses.visuallyHidden, isLogin);

    document.querySelectorAll(this.selectors.tabButtons).forEach((button) => {
      button.classList.toggle(this.stateClasses.active, button.dataset.jsAuthTab === mode);
    });
  }

  async handleLogin(event) {
    event.preventDefault();

    const formData = new FormData(event.target);

    try {
      const response = await Api.post('/api/auth/login', {
        email: formData.get('email'),
        password: formData.get('password'),
      });

      Storage.setCurrentUser(response.user);
      window.dispatchEvent(new CustomEvent('auth:changed', {
        detail: response.user,
      }));
      window.dispatchEvent(new CustomEvent('app:toast', {
        detail: {
          text: `С возвращением, ${response.user.fullName}!`,
          type: 'success',
        },
      }));
      event.target.reset();
      this.close();
    } catch (error) {
      this.setStatus(error.message, 'error');
    }
  }

  async handleRegister(event) {
    event.preventDefault();

    const formData = new FormData(event.target);

    try {
      const response = await Api.post('/api/auth/register', {
        fullName: formData.get('fullName'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        telegram: formData.get('telegram'),
        password: formData.get('password'),
      });

      Storage.setCurrentUser(response.user);
      window.dispatchEvent(new CustomEvent('auth:changed', {
        detail: response.user,
      }));
      window.dispatchEvent(new CustomEvent('app:toast', {
        detail: {
          text: 'Аккаунт создан. Теперь можно добавлять абонементы в корзину.',
          type: 'success',
        },
      }));
      event.target.reset();
      this.close();
    } catch (error) {
      this.setStatus(error.message, 'error');
    }
  }

  setStatus(text, type = 'error') {
    this.status.textContent = text;
    this.status.dataset.type = type;
  }

  clearStatus() {
    this.status.textContent = '';
    this.status.dataset.type = '';
  }

  isOpened() {
    return !this.modal.classList.contains(this.stateClasses.visuallyHidden);
  }
}

export default AuthModal;

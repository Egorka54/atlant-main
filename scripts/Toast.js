class Toast {
  selectors = {
    toast: '[data-js-toast]',
    title: '[data-js-toast-title]',
    text: '[data-js-toast-text]',
  }

  stateClasses = {
    active: 'is-active',
  }

  constructor() {
    this.toast = document.querySelector(this.selectors.toast);

    if (!this.toast) {
      return;
    }

    this.title = this.toast.querySelector(this.selectors.title);
    this.text = this.toast.querySelector(this.selectors.text);
    this.timerId = null;
    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('app:toast', (event) => {
      const { detail } = event;

      this.show(detail);
    });
  }

  show({ title = 'Atlant Gym', text = '', type = 'success' }) {
    clearTimeout(this.timerId);
    this.toast.dataset.type = type;
    this.title.textContent = title;
    this.text.textContent = text;
    this.toast.classList.add(this.stateClasses.active);

    this.timerId = window.setTimeout(() => {
      this.toast.classList.remove(this.stateClasses.active);
    }, 2800);
  }
}

export default Toast;

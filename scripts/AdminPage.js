import Api from './Api.js';
import Storage from './Storage.js';

class AdminPage {
  selectors = {
    content: '[data-js-admin-content]',
    dateInput: '[data-js-admin-news-date]',
    dateMessage: '[data-js-admin-news-date-message]',
    guard: '[data-js-admin-guard]',
    newsForm: '[data-js-admin-news-form]',
    newsList: '[data-js-admin-news-list]',
    page: '[data-js-admin-page]',
    uploadDropzone: '[data-js-admin-upload-dropzone]',
    uploadImage: '[data-js-admin-upload-image]',
    uploadInput: '[data-js-admin-upload-input]',
    uploadName: '[data-js-admin-upload-name]',
    uploadPlaceholder: '[data-js-admin-upload-placeholder]',
    uploadPreview: '[data-js-admin-upload-preview]',
    uploadRemove: '[data-js-admin-upload-remove]',
    uploadTrigger: '[data-js-admin-upload-trigger]',
    userForm: '[data-js-admin-user-form]',
    usersList: '[data-js-admin-users]',
  }

  stateClasses = {
    dragover: 'is-dragover',
    visuallyHidden: 'visually-hidden',
  }

  allowedImageTypes = [
    'image/png',
    'image/jpeg',
    'image/webp',
  ]

  maxImageSize = 5 * 1024 * 1024

  constructor() {
    this.page = document.querySelector(this.selectors.page);

    if (!this.page) {
      return;
    }

    this.guard = this.page.querySelector(this.selectors.guard);
    this.content = this.page.querySelector(this.selectors.content);
    this.usersList = this.page.querySelector(this.selectors.usersList);
    this.userForm = this.page.querySelector(this.selectors.userForm);
    this.newsForm = this.page.querySelector(this.selectors.newsForm);
    this.newsList = this.page.querySelector(this.selectors.newsList);
    this.dateInput = this.page.querySelector(this.selectors.dateInput);
    this.dateMessage = this.page.querySelector(this.selectors.dateMessage);
    this.uploadInput = this.page.querySelector(this.selectors.uploadInput);
    this.uploadDropzone = this.page.querySelector(this.selectors.uploadDropzone);
    this.uploadPlaceholder = this.page.querySelector(this.selectors.uploadPlaceholder);
    this.uploadPreview = this.page.querySelector(this.selectors.uploadPreview);
    this.uploadImage = this.page.querySelector(this.selectors.uploadImage);
    this.uploadName = this.page.querySelector(this.selectors.uploadName);
    this.uploadTrigger = this.page.querySelector(this.selectors.uploadTrigger);
    this.uploadRemove = this.page.querySelector(this.selectors.uploadRemove);
    this.currentUser = Storage.getCurrentUser();
    this.selectedImageFile = null;
    this.dragCounter = 0;
    this.bindEvents();
    this.setDefaultNewsDate();
    this.renderUploadState();
    this.initialize();
  }

  bindEvents() {
    this.userForm?.addEventListener('submit', (event) => {
      this.handleUserCreate(event);
    });

    this.newsForm?.addEventListener('submit', (event) => {
      this.handleNewsCreate(event);
    });

    this.usersList?.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-js-admin-remove]');

      if (!removeButton) {
        return;
      }

      this.handleUserDelete(removeButton.dataset.jsAdminRemove);
    });

    this.uploadTrigger?.addEventListener('click', () => {
      this.uploadInput?.click();
    });

    this.uploadRemove?.addEventListener('click', (event) => {
      event.preventDefault();
      this.clearSelectedImage();
    });

    this.uploadInput?.addEventListener('change', (event) => {
      this.handleFileSelection(event.target.files);
    });

    this.uploadDropzone?.addEventListener('click', () => {
      this.uploadInput?.click();
    });

    this.uploadDropzone?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.uploadInput?.click();
      }
    });

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
      this.uploadDropzone?.addEventListener(eventName, (event) => {
        event.preventDefault();
      });
    });

    this.uploadDropzone?.addEventListener('dragenter', () => {
      this.dragCounter += 1;
      this.uploadDropzone.classList.add(this.stateClasses.dragover);
    });

    this.uploadDropzone?.addEventListener('dragleave', () => {
      this.dragCounter = Math.max(0, this.dragCounter - 1);

      if (!this.dragCounter) {
        this.uploadDropzone.classList.remove(this.stateClasses.dragover);
      }
    });

    this.uploadDropzone?.addEventListener('drop', (event) => {
      this.dragCounter = 0;
      this.uploadDropzone.classList.remove(this.stateClasses.dragover);
      this.handleFileSelection(event.dataTransfer?.files);
    });

    this.dateInput?.addEventListener('change', () => {
      this.validateNewsDate();
    });

    this.dateInput?.addEventListener('blur', () => {
      this.validateNewsDate();
    });

    window.addEventListener('auth:changed', () => {
      this.currentUser = Storage.getCurrentUser();
      this.initialize();
    });
  }

  async initialize() {
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      this.guard.classList.remove(this.stateClasses.visuallyHidden);
      this.content.classList.add(this.stateClasses.visuallyHidden);

      return;
    }

    this.guard.classList.add(this.stateClasses.visuallyHidden);
    this.content.classList.remove(this.stateClasses.visuallyHidden);
    await this.loadUsers();
    await this.loadNews();
  }

  async loadUsers() {
    const response = await Api.get(`/api/users?requesterId=${this.currentUser.id}`);

    this.users = response.users;
    this.renderUsers();
  }

  async loadNews() {
    const response = await Api.get('/api/news');

    this.news = response.news;
    this.renderNews();
  }

  renderUsers() {
    this.usersList.innerHTML = this.users.map((user) => {
      const deleteButton = user.role === 'admin'
        ? '<span class="admin-page__muted">Системный доступ</span>'
        : `<button type="button" data-js-admin-remove="${user.id}">Удалить</button>`;

      return `
        <article class="admin-page__user-card">
          <div>
            <h3>${user.fullName}</h3>
            <p>${user.email}</p>
            <p>${user.phone}</p>
          </div>
          <div class="admin-page__user-meta">
            <span>${user.role === 'admin' ? 'Администратор' : 'Пользователь'}</span>
            ${deleteButton}
          </div>
        </article>
      `;
    }).join('');
  }

  renderNews() {
    this.newsList.innerHTML = this.news.slice(0, 4).map((item) => {
      return `
        <article class="admin-page__news-card">
          <div>
            <h3>${item.title}</h3>
            <p>${item.description}</p>
          </div>
          <span>${item.date}</span>
        </article>
      `;
    }).join('');
  }

  async handleUserCreate(event) {
    event.preventDefault();
    const formData = new FormData(event.target);

    try {
      await Api.post('/api/users', {
        requesterId: this.currentUser.id,
        fullName: formData.get('fullName'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        telegram: formData.get('telegram'),
        password: formData.get('password'),
        role: formData.get('role'),
      });

      event.target.reset();
      await this.loadUsers();
      this.showToast('Пользователь добавлен', 'success');
    } catch (error) {
      this.showToast(error.message, 'error');
    }
  }

  async handleNewsCreate(event) {
    event.preventDefault();

    if (!this.validateNewsDate({ reportValidity: true })) {
      this.showToast('Укажите корректную дату публикации новости.', 'error');

      return;
    }

    const formData = new FormData(event.target);

    try {
      await Api.post('/api/news', {
        requesterId: this.currentUser.id,
        title: formData.get('title'),
        description: formData.get('description'),
        category: formData.get('category'),
        date: formData.get('date'),
        imageFile: this.selectedImageFile,
      });

      event.target.reset();
      this.clearSelectedImage();
      this.setDefaultNewsDate();
      this.setDateMessage('');
      await this.loadNews();
      this.showToast('Новость опубликована', 'success');
    } catch (error) {
      this.showToast(error.message, 'error');
    }
  }

  async handleUserDelete(userId) {
    const confirmed = window.confirm('Удалить пользователя из локальной базы проекта?');

    if (!confirmed) {
      return;
    }

    try {
      await Api.delete(`/api/users/${userId}?requesterId=${this.currentUser.id}`);
      await this.loadUsers();
      this.showToast('Пользователь удалён', 'success');
    } catch (error) {
      this.showToast(error.message, 'error');
    }
  }

  async handleFileSelection(fileList) {
    const file = fileList?.[0];

    if (!file) {
      return;
    }

    const validationError = this.validateImageFile(file);

    if (validationError) {
      this.clearSelectedImage();
      this.showToast(validationError, 'error');

      return;
    }

    const dataUrl = await this.readFileAsDataUrl(file);

    this.selectedImageFile = {
      name: file.name,
      type: file.type,
      dataUrl,
    };
    this.renderUploadState();
  }

  validateImageFile(file) {
    if (!this.allowedImageTypes.includes(file.type)) {
      return 'Для загрузки доступны только PNG, JPG и WEBP изображения.';
    }

    if (file.size > this.maxImageSize) {
      return 'Размер изображения не должен превышать 5 МБ.';
    }

    return '';
  }

  readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        resolve(reader.result);
      };

      reader.onerror = () => {
        reject(new Error('Не удалось прочитать выбранный файл.'));
      };

      reader.readAsDataURL(file);
    });
  }

  renderUploadState() {
    const hasImage = Boolean(this.selectedImageFile);

    this.uploadPlaceholder?.classList.toggle(this.stateClasses.visuallyHidden, hasImage);
    this.uploadPreview?.classList.toggle(this.stateClasses.visuallyHidden, !hasImage);
    this.uploadRemove?.classList.toggle(this.stateClasses.visuallyHidden, !hasImage);

    if (!hasImage) {
      if (this.uploadImage) {
        this.uploadImage.src = '';
      }

      if (this.uploadName) {
        this.uploadName.textContent = '';
      }

      return;
    }

    this.uploadImage.src = this.selectedImageFile.dataUrl;
    this.uploadName.textContent = this.selectedImageFile.name;
  }

  clearSelectedImage() {
    this.selectedImageFile = null;

    if (this.uploadInput) {
      this.uploadInput.value = '';
    }

    this.renderUploadState();
  }

  setDefaultNewsDate() {
    if (!this.dateInput || this.dateInput.value) {
      return;
    }

    this.dateInput.value = new Date().toISOString().slice(0, 10);
  }

  validateNewsDate({ reportValidity = false } = {}) {
    if (!this.dateInput) {
      return true;
    }

    const dateValue = this.dateInput.value.trim();
    let message = '';

    if (!dateValue) {
      message = 'Выберите дату публикации новости.';
    } else if (!this.isValidDateValue(dateValue)) {
      message = 'Укажите корректную дату в формате календаря.';
    }

    this.dateInput.setCustomValidity(message);
    this.setDateMessage(message);

    if (reportValidity && message) {
      this.dateInput.reportValidity();
    }

    return !message;
  }

  isValidDateValue(value) {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!match) {
      return false;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year
      && date.getUTCMonth() === month - 1
      && date.getUTCDate() === day;
  }

  setDateMessage(message) {
    if (!this.dateMessage) {
      return;
    }

    this.dateMessage.textContent = message;
    this.dateMessage.classList.toggle(this.stateClasses.visuallyHidden, !message);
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

export default AdminPage;

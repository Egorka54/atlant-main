import Api from './Api.js';

class NewsFeed {
  fallbackImage = '/images/Home.png'

  selectors = {
    list: '[data-js-news-list]',
    image: '[data-js-news-image]',
  }

  constructor() {
    this.list = document.querySelector(this.selectors.list);

    if (!this.list) {
      return;
    }

    this.load();
  }

  async load() {
    try {
      const response = await Api.get('/api/news');

      this.render(response.news);
    } catch (error) {
      this.list.innerHTML = `<p class="company-news__fallback">${error.message}</p>`;
    }
  }

  render(news) {
    this.list.innerHTML = news.map((item) => {
      return `
        <article class="company-news__card">
          <div class="company-news__image">
            <img src="${item.image}" alt="${item.title}" data-js-news-image>
          </div>
          <div class="company-news__card-body">
            <div class="company-news__meta">
              <span>${item.category}</span>
              <span>${item.date}</span>
            </div>
            <h3>${item.title}</h3>
            <p>${item.description}</p>
          </div>
        </article>
      `;
    }).join('');

    this.bindImageFallbacks();
  }

  bindImageFallbacks() {
    const images = this.list.querySelectorAll(this.selectors.image);

    images.forEach((image) => {
      image.addEventListener('error', () => {
        if (image.dataset.fallbackApplied === 'true') {
          return;
        }

        image.dataset.fallbackApplied = 'true';
        image.src = this.fallbackImage;
      });
    });
  }
}

export default NewsFeed;

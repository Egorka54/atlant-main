class Gallery {
  selectors = {
    galleries: '[data-js-gallery]',
    nextButton: '[data-js-gallery-next]',
    prevButton: '[data-js-gallery-prev]',
    slides: '[data-js-gallery-slide]',
    track: '[data-js-gallery-track]',
  }

  constructor() {
    this.galleries = [...document.querySelectorAll(this.selectors.galleries)];

    if (!this.galleries.length) {
      return;
    }

    this.galleries.forEach((gallery) => {
      this.initializeGallery(gallery);
    });
  }

  initializeGallery(gallery) {
    const track = gallery.querySelector(this.selectors.track);
    const slides = [...gallery.querySelectorAll(this.selectors.slides)];
    const nextButton = gallery.querySelector(this.selectors.nextButton);
    const prevButton = gallery.querySelector(this.selectors.prevButton);

    if (!track || !slides.length) {
      return;
    }

    gallery.dataset.index = '0';
    gallery.tabIndex = 0;
    this.update(track, gallery, slides.length);

    nextButton?.addEventListener('click', () => {
      this.step(gallery, track, slides.length, 1);
    });

    prevButton?.addEventListener('click', () => {
      this.step(gallery, track, slides.length, -1);
    });

    gallery.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        this.step(gallery, track, slides.length, 1);
      }

      if (event.key === 'ArrowLeft') {
        this.step(gallery, track, slides.length, -1);
      }
    });
  }

  step(gallery, track, slidesCount, delta) {
    const currentIndex = Number(gallery.dataset.index || 0);
    const nextIndex = (currentIndex + delta + slidesCount) % slidesCount;

    gallery.dataset.index = String(nextIndex);
    this.update(track, gallery, slidesCount);
  }

  update(track, gallery, slidesCount) {
    const currentIndex = Number(gallery.dataset.index || 0);

    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    gallery.setAttribute('aria-label', `Слайд ${currentIndex + 1} из ${slidesCount}`);
  }
}

export default Gallery;

class Api {
  async request(url, options = {}) {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options,
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Не удалось выполнить запрос');
    }

    return data;
  }

  get(url) {
    return this.request(url, {
      method: 'GET',
    });
  }

  post(url, payload) {
    return this.request(url, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  delete(url) {
    return this.request(url, {
      method: 'DELETE',
    });
  }
}

export default new Api();

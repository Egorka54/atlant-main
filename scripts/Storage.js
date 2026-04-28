class Storage {
  static keys = {
    cart: 'atlant-cart',
    user: 'atlant-user',
  }

  static read(key, fallbackValue) {
    const rawValue = localStorage.getItem(key);

    if (!rawValue) {
      return fallbackValue;
    }

    try {
      return JSON.parse(rawValue);
    } catch {
      return fallbackValue;
    }
  }

  static write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  static remove(key) {
    localStorage.removeItem(key);
  }

  static getCurrentUser() {
    return this.read(this.keys.user, null);
  }

  static setCurrentUser(user) {
    this.write(this.keys.user, user);
  }

  static clearCurrentUser() {
    this.remove(this.keys.user);
  }

  static getCart() {
    return this.read(this.keys.cart, []);
  }

  static setCart(items) {
    this.write(this.keys.cart, items);
  }

  static addToCart(item) {
    const cart = this.getCart();

    cart.push(item);
    this.setCart(cart);

    return cart;
  }

  static removeFromCart(index) {
    const cart = this.getCart().filter((_, itemIndex) => itemIndex !== index);

    this.setCart(cart);

    return cart;
  }

  static clearCart() {
    this.setCart([]);
  }
}

export default Storage;

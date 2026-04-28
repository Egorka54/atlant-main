import Accordion from './Accordion.js';
import AdminPage from './AdminPage.js';
import AuthModal from './AuthModal.js';
import Burger from './Burger.js';
import CartPage from './CartPage.js';
import Gallery from './Gallery.js';
import Layout from './Layout.js';
import NewsFeed from './NewsFeed.js';
import SiteShell from './SiteShell.js';
import TariffActions from './TariffActions.js';
import TeamCards from './TeamCards.js';
import Toast from './Toast.js';

const initializeApp = async () => {
  const layout = new Layout();

  await layout.render();

  new Toast();
  new SiteShell();
  new AuthModal();
  new Burger();
  new Gallery();
  new TariffActions();
  new Accordion();
  new TeamCards();
  new NewsFeed();
  new CartPage();
  new AdminPage();
};

document.addEventListener('DOMContentLoaded', initializeApp);

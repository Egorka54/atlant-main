import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mime from 'mime';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const appDir = path.resolve(__dirname);
const dbDir = path.join(appDir, 'db');
const uploadsDir = path.join(appDir, 'uploads');
const port = Number(process.env.PORT || 8124);

const routeMap = new Map([
  ['/', '/index.html'],
  ['/index', '/index.html'],
  ['/about', '/about.html'],
  ['/tariffs', '/tariffs.html'],
  ['/team', '/team.html'],
  ['/cart', '/cart.html'],
  ['/admin', '/admin.html'],
]);

const dataFiles = {
  news: 'news.json',
  orders: 'orders.json',
  users: 'users.json',
};

const publicUserFields = [
  'id',
  'fullName',
  'phone',
  'email',
  'telegram',
  'role',
  'purchaseHistory',
  'createdAt',
];

const allowedImageTypes = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
]);

const maxBodySize = 12 * 1024 * 1024;
const maxImageSize = 5 * 1024 * 1024;
const defaultNewsImagePath = '/images/Home.png';

const getPublicUser = (user) => {
  return publicUserFields.reduce((accumulator, field) => {
    accumulator[field] = user[field];

    return accumulator;
  }, {});
};

const createId = (prefix) => {
  const randomPart = Math.random().toString(36).slice(2, 8);

  return `${prefix}-${Date.now().toString(36)}-${randomPart}`;
};

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });

  res.end(JSON.stringify(payload, null, 2));
};

const sendText = (res, statusCode, message) => {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
  });

  res.end(message);
};

const readCollection = async (collectionName) => {
  const fileName = dataFiles[collectionName];
  const filePath = path.join(dbDir, fileName);
  const rawData = await fs.readFile(filePath, 'utf8');

  return JSON.parse(rawData);
};

const writeCollection = async (collectionName, payload) => {
  const fileName = dataFiles[collectionName];
  const filePath = path.join(dbDir, fileName);
  const normalizedPayload = JSON.stringify(payload, null, 2);

  await fs.writeFile(filePath, normalizedPayload, 'utf8');
};

const parseBody = async (req) => {
  const chunks = [];
  let currentSize = 0;

  for await (const chunk of req) {
    currentSize += chunk.length;

    if (currentSize > maxBodySize) {
      const error = new Error('Размер запроса превышает допустимый лимит.');
      error.statusCode = 413;
      throw error;
    }

    chunks.push(chunk);
  }

  if (!chunks.length) {
    return {};
  }

  const body = Buffer.concat(chunks).toString('utf8');

  return JSON.parse(body);
};

const findUserById = async (userId) => {
  const users = await readCollection('users');
  const user = users.find((item) => item.id === userId);

  return {
    user,
    users,
  };
};

const getRequester = async (requesterId, requiredRole = 'user') => {
  if (!requesterId) {
    return null;
  }

  const { user } = await findUserById(requesterId);

  if (!user) {
    return null;
  }

  if (requiredRole === 'admin' && user.role !== 'admin') {
    return null;
  }

  if (requiredRole === 'user' && user.role === 'guest') {
    return null;
  }

  return user;
};

const normalizeRequestPath = (pathname) => {
  if (routeMap.has(pathname)) {
    return routeMap.get(pathname);
  }

  if (pathname.endsWith('/')) {
    const trimmedPath = pathname.slice(0, -1);

    if (routeMap.has(trimmedPath)) {
      return routeMap.get(trimmedPath);
    }
  }

  if (!path.extname(pathname) && routeMap.has(`/${pathname.split('/').filter(Boolean).join('/')}`)) {
    return routeMap.get(`/${pathname.split('/').filter(Boolean).join('/')}`);
  }

  return pathname;
};

const resolveFilePath = (pathname) => {
  const safePathname = normalizeRequestPath(pathname);
  const relativePath = safePathname.replace(/^[/\\]+/, '');
  const normalizedPath = path.resolve(appDir, relativePath);

  if (!normalizedPath.startsWith(appDir)) {
    return null;
  }

  return normalizedPath;
};

const serveStaticFile = async (res, pathname) => {
  const filePath = resolveFilePath(pathname);

  if (!filePath) {
    sendText(res, 403, 'Доступ запрещён');

    return;
  }

  try {
    const fileStats = await fs.stat(filePath);

    if (!fileStats.isFile()) {
      sendText(res, 403, 'Открытие каталогов запрещено');

      return;
    }

    const fileBuffer = await fs.readFile(filePath);
    const contentType = mime.getType(filePath) || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': `${contentType}${contentType.startsWith('text/') ? '; charset=utf-8' : ''}`,
    });

    res.end(fileBuffer);
  } catch (error) {
    if (error.code === 'ENOENT') {
      sendText(res, 404, 'Ресурс не найден');

      return;
    }

    console.error('Static file error:', error);
    sendText(res, 500, 'Внутренняя ошибка сервера');
  }
};

const parseDateValue = (value) => {
  if (typeof value !== 'string') {
    return null;
  }

  const normalizedValue = value.trim();
  const match = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
};

const formatNewsDate = (value) => {
  const date = value instanceof Date ? value : parseDateValue(value);

  if (!date) {
    return null;
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

const normalizeImageMimeType = (mimeType) => {
  if (mimeType === 'image/jpg') {
    return 'image/jpeg';
  }

  return mimeType;
};

const toSafeFileName = (fileName = 'news-image') => {
  return fileName
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'news-image';
};

const isExistingFile = async (filePath) => {
  try {
    const fileStats = await fs.stat(filePath);

    return fileStats.isFile();
  } catch (error) {
    return false;
  }
};

const normalizeNewsImagePath = async (imagePath) => {
  if (typeof imagePath !== 'string' || !imagePath.trim()) {
    return defaultNewsImagePath;
  }

  const trimmedPath = imagePath.trim();
  let publicPath = trimmedPath;

  if (trimmedPath.startsWith(appDir)) {
    publicPath = `/${path.relative(appDir, trimmedPath)}`;
  } else if (trimmedPath.startsWith('./')) {
    publicPath = `/${trimmedPath.slice(2)}`;
  } else if (!trimmedPath.startsWith('/')) {
    publicPath = `/${trimmedPath.replace(/^[/\\]+/, '')}`;
  }

  publicPath = publicPath.replace(/\\/g, '/');

  const filePath = resolveFilePath(publicPath);

  if (!filePath || !await isExistingFile(filePath)) {
    return defaultNewsImagePath;
  }

  return publicPath;
};

const normalizeNewsCard = async (newsCard) => {
  return {
    ...newsCard,
    image: await normalizeNewsImagePath(newsCard.image),
  };
};

const saveUploadedImage = async (imageFile) => {
  if (!imageFile) {
    return null;
  }

  const mimeType = normalizeImageMimeType(imageFile.type);
  const extension = allowedImageTypes.get(mimeType);

  if (!extension) {
    throw new Error('Допустимы только PNG, JPG и WEBP изображения.');
  }

  if (typeof imageFile.dataUrl !== 'string' || !imageFile.dataUrl.startsWith('data:')) {
    throw new Error('Некорректные данные изображения.');
  }

  const matches = imageFile.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);

  if (!matches || normalizeImageMimeType(matches[1]) !== mimeType) {
    throw new Error('Формат изображения не совпадает с содержимым файла.');
  }

  const fileBuffer = Buffer.from(matches[2], 'base64');

  if (!fileBuffer.length) {
    throw new Error('Загруженный файл пустой.');
  }

  if (fileBuffer.length > maxImageSize) {
    throw new Error('Размер изображения не должен превышать 5 МБ.');
  }

  await fs.mkdir(uploadsDir, { recursive: true });

  const safeName = toSafeFileName(imageFile.name);
  const fileName = `${safeName}-${Date.now()}.${extension}`;
  const filePath = path.join(uploadsDir, fileName);

  await fs.writeFile(filePath, fileBuffer);

  return `/uploads/${fileName}`;
};

const handleLogin = async (res, body) => {
  const users = await readCollection('users');
  const candidate = users.find((user) => user.email === body.email);

  if (!candidate || candidate.password !== body.password) {
    sendJson(res, 401, {
      message: 'Неверный email или пароль',
    });

    return;
  }

  sendJson(res, 200, {
    message: 'Авторизация прошла успешно',
    user: getPublicUser(candidate),
  });
};

const handleRegister = async (res, body) => {
  const users = await readCollection('users');
  const emailAlreadyUsed = users.some((user) => user.email === body.email);

  if (emailAlreadyUsed) {
    sendJson(res, 409, {
      message: 'Пользователь с таким email уже существует',
    });

    return;
  }

  const newUser = {
    id: createId('user'),
    fullName: body.fullName,
    phone: body.phone,
    email: body.email,
    telegram: body.telegram || '',
    password: body.password,
    role: 'user',
    purchaseHistory: [],
    createdAt: new Date().toISOString(),
  };

  users.unshift(newUser);
  await writeCollection('users', users);

  sendJson(res, 201, {
    message: 'Аккаунт создан',
    user: getPublicUser(newUser),
  });
};

const handleAdminCreateUser = async (res, body) => {
  const requester = await getRequester(body.requesterId, 'admin');

  if (!requester) {
    sendJson(res, 403, {
      message: 'Недостаточно прав для создания пользователя',
    });

    return;
  }

  const users = await readCollection('users');
  const emailAlreadyUsed = users.some((user) => user.email === body.email);

  if (emailAlreadyUsed) {
    sendJson(res, 409, {
      message: 'Пользователь с таким email уже существует',
    });

    return;
  }

  const newUser = {
    id: createId('user'),
    fullName: body.fullName,
    phone: body.phone,
    email: body.email,
    telegram: body.telegram || '',
    password: body.password,
    role: body.role === 'admin' ? 'admin' : 'user',
    purchaseHistory: [],
    createdAt: new Date().toISOString(),
  };

  users.unshift(newUser);
  await writeCollection('users', users);

  sendJson(res, 201, {
    message: 'Пользователь добавлен',
    user: getPublicUser(newUser),
  });
};

const handleDeleteUser = async (res, pathname, searchParams) => {
  const requesterId = searchParams.get('requesterId');
  const requester = await getRequester(requesterId, 'admin');

  if (!requester) {
    sendJson(res, 403, {
      message: 'Недостаточно прав для удаления пользователя',
    });

    return;
  }

  const userId = pathname.split('/').pop();
  const users = await readCollection('users');
  const targetUser = users.find((user) => user.id === userId);

  if (!targetUser) {
    sendJson(res, 404, {
      message: 'Пользователь не найден',
    });

    return;
  }

  if (targetUser.id === requester.id) {
    sendJson(res, 400, {
      message: 'Нельзя удалить активного администратора',
    });

    return;
  }

  const filteredUsers = users.filter((user) => user.id !== userId);

  await writeCollection('users', filteredUsers);

  sendJson(res, 200, {
    message: 'Пользователь удалён',
  });
};

const handleGetUsers = async (res, searchParams) => {
  const requesterId = searchParams.get('requesterId');
  const requester = await getRequester(requesterId, 'admin');

  if (!requester) {
    sendJson(res, 403, {
      message: 'Недостаточно прав для просмотра списка пользователей',
    });

    return;
  }

  const users = await readCollection('users');

  sendJson(res, 200, {
    users: users.map(getPublicUser),
  });
};

const handleCreateNews = async (res, body) => {
  const requester = await getRequester(body.requesterId, 'admin');

  if (!requester) {
    sendJson(res, 403, {
      message: 'Недостаточно прав для публикации новости',
    });

    return;
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';

  if (!title || !description) {
    sendJson(res, 400, {
      message: 'Заполните заголовок и описание новости.',
    });

    return;
  }

  const parsedDate = parseDateValue(body.date);

  if (!parsedDate) {
    sendJson(res, 400, {
      message: 'Укажите корректную дату публикации новости.',
    });

    return;
  }

  let imagePath = defaultNewsImagePath;

  try {
    if (body.imageFile) {
      imagePath = await saveUploadedImage(body.imageFile);
    }
  } catch (error) {
    sendJson(res, 400, {
      message: error.message,
    });

    return;
  }

  const news = await readCollection('news');
  const newNewsCard = {
    id: createId('news'),
    title,
    description,
    category: typeof body.category === 'string' && body.category.trim()
      ? body.category.trim()
      : 'Новости клуба',
    date: formatNewsDate(parsedDate),
    image: imagePath,
  };

  news.unshift(newNewsCard);
  await writeCollection('news', news);

  sendJson(res, 201, {
    message: 'Новость добавлена',
    news: newNewsCard,
  });
};

const handleCreateOrder = async (res, body) => {
  const requester = await getRequester(body.requesterId, 'user');

  if (!requester) {
    sendJson(res, 403, {
      message: 'Для оформления заказа необходимо авторизоваться',
    });

    return;
  }

  if (!Array.isArray(body.items) || !body.items.length) {
    sendJson(res, 400, {
      message: 'Корзина пуста',
    });

    return;
  }

  const total = body.items.reduce((accumulator, item) => accumulator + Number(item.price || 0), 0);
  const orders = await readCollection('orders');
  const users = await readCollection('users');
  const order = {
    id: createId('order'),
    userId: requester.id,
    fullName: requester.fullName,
    phone: requester.phone,
    items: body.items.map((item) => ({
      id: item.id,
      title: item.title,
      price: Number(item.price),
    })),
    total,
    createdAt: new Date().toISOString(),
  };
  const updatedUsers = users.map((user) => {
    if (user.id !== requester.id) {
      return user;
    }

    return {
      ...user,
      purchaseHistory: [order.id, ...user.purchaseHistory],
    };
  });

  orders.unshift(order);

  await writeCollection('orders', orders);
  await writeCollection('users', updatedUsers);

  const updatedRequester = updatedUsers.find((user) => user.id === requester.id);

  sendJson(res, 201, {
    message: 'Заказ оформлен',
    order,
    user: getPublicUser(updatedRequester),
  });
};

const handleApi = async (req, res, url) => {
  const { pathname, searchParams } = url;

  try {
    if (req.method === 'GET' && pathname === '/api/news') {
      const news = await readCollection('news');
      const normalizedNews = await Promise.all(news.map(normalizeNewsCard));

      sendJson(res, 200, { news: normalizedNews });

      return;
    }

    if (req.method === 'GET' && pathname === '/api/users') {
      await handleGetUsers(res, searchParams);

      return;
    }

    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await parseBody(req);

      await handleLogin(res, body);

      return;
    }

    if (req.method === 'POST' && pathname === '/api/auth/register') {
      const body = await parseBody(req);

      await handleRegister(res, body);

      return;
    }

    if (req.method === 'POST' && pathname === '/api/users') {
      const body = await parseBody(req);

      await handleAdminCreateUser(res, body);

      return;
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/users/')) {
      await handleDeleteUser(res, pathname, searchParams);

      return;
    }

    if (req.method === 'POST' && pathname === '/api/news') {
      const body = await parseBody(req);

      await handleCreateNews(res, body);

      return;
    }

    if (req.method === 'POST' && pathname === '/api/orders') {
      const body = await parseBody(req);

      await handleCreateOrder(res, body);

      return;
    }

    sendJson(res, 404, {
      message: 'API-маршрут не найден',
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      sendJson(res, 400, {
        message: 'Некорректный JSON в теле запроса',
      });

      return;
    }

    if (error.statusCode) {
      sendJson(res, error.statusCode, {
        message: error.message,
      });

      return;
    }

    console.error('API error:', error);
    sendJson(res, 500, {
      message: 'Внутренняя ошибка сервера',
    });
  }
};

const server = http.createServer(async (req, res) => {
  const currentUrl = new URL(req.url, `http://${req.headers.host}`);

  console.log(`${req.method} ${currentUrl.pathname}`);

  if (currentUrl.pathname.startsWith('/api/')) {
    await handleApi(req, res, currentUrl);

    return;
  }

  await serveStaticFile(res, currentUrl.pathname);
});

server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

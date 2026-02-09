// app.js
import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Sequelize, DataTypes } from 'sequelize';
import config from './config/config.js';

// ================================
// Настройка Sequelize
// ================================
const sequelize = new Sequelize(
  config.development.database,
  config.development.username,
  config.development.password,
  {
    host: config.development.host,
    dialect: config.development.dialect
  }
);

// Проверка соединения с базой данных
sequelize.authenticate()
  .then(() => console.log('З\'єднання з базою даних успішне'))
  .catch(err => console.error('Помилка при підключенні до БД:', err));

// ================================
// Создание модели пользователя
// ================================
const User = sequelize.define('User', {
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true // проверка уникальности email
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'user'
  },
  mustChangePassword: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'Users',
  timestamps: false
});

// ================================
// Настройка Express
// ================================
const app = express();
app.use(express.json()); // для работы с JSON в теле запроса

// ================================
// Middleware для проверки роли
// ================================
const checkAdmin = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Нет токена' });

  try {
    const decoded = jwt.verify(token, 'secretkey');
    const user = await User.findByPk(decoded.id);
    if (!user) return res.status(404).json({ message: 'Пользователь не найден' });
    if (user.role !== 'admin') return res.status(403).json({ message: 'Доступ запрещён' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Неверный токен' });
  }
};

// ================================
// Регистрация пользователя
// ================================
app.post('/register', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Проверка уникальности email
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) return res.status(400).json({ message: 'Email уже зарегистрирован' });

    // Хэширование пароля
    const hashedPassword = await bcrypt.hash(password, 10);

    // Создание пользователя
    const user = await User.create({ email, password: hashedPassword, role });

    res.json({ message: 'Користувач зареєстрований', userId: user.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
});

// ================================
// Смена пароля
// ================================
app.post('/change-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ message: 'Пользователь не найден' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.mustChangePassword = false;
    await user.save();

    res.json({ message: 'Пароль успешно изменен' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
});

// ================================
// Удаление аккаунта
// ================================
app.post('/delete-account', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ message: 'Пользователь не найден' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Неверный пароль' });

    await user.destroy();
    res.json({ message: 'Аккаунт удален' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
});

// ================================
// Смена email
// ================================
app.post('/change-email', async (req, res) => {
  try {
    const { currentEmail, password, newEmail } = req.body;
    const user = await User.findOne({ where: { email: currentEmail } });
    if (!user) return res.status(404).json({ message: 'Пользователь не найден' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Неверный пароль' });

    const existingEmail = await User.findOne({ where: { email: newEmail } });
    if (existingEmail) return res.status(400).json({ message: 'Новый email уже используется' });

    user.email = newEmail;
    await user.save();
    res.json({ message: 'Email успешно изменен' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
});

// ================================
// Админский маршрут
// ================================
app.get('/admin', checkAdmin, (req, res) => {
  res.json({ message: 'Доступ к админ панели разрешен', adminEmail: req.user.email });
});

// ================================
// Запуск сервера
// ================================
app.listen(3000, () => {
  console.log('Сервер запущено на порту 3000');
});


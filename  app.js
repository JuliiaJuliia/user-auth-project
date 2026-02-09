import express from 'express';
import bcrypt from 'bcrypt';
import sequelize from './config/db.js';
import User from './models/user.js';

const app = express();
const PORT = 3000;

app.use(express.json());

app.post('/register', async (req, res) => {
  const { email, password, role } = req.body;

  try {
    // Перевірка, чи існує такий email
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email вже зареєстрований' });
    }

    // Хешування пароля
    const hashedPassword = await bcrypt.hash(password, 10);

    // Створення нового користувача
    const newUser = await User.create({
      email,
      password: hashedPassword,
      role: role || 'user', // за замовчуванням 'user'
      mustChangePassword: false
    });

    res.status(201).json({ message: 'Користувач успішно зареєстрований', user: { id: newUser.id, email: newUser.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Помилка сервера' });
  }
});

app.listen(PORT, async () => {
  try {
    await sequelize.authenticate();
    console.log('З’єднання з базою даних успішне');
  } catch (error) {
    console.error('Помилка підключення до бази даних:', error);
  }
  console.log(`Сервер запущено на порту ${PORT}`);
});


import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { sequelize } from '../config/database.js';
import { User } from '../models/User.js';
import { logger } from '../config/logger.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-pokemon-key';

// Blacklist local em memória para revogação de tokens no logout
const tokenBlacklist = new Set();

// Middlewares
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: '*', // Ajustar conforme necessidade em prod
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Limitação de requisições (Rate Limiting) para segurança contra força bruta
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // limite de 100 requisições por IP
  message: { error: 'Muitas tentativas de login a partir deste IP. Tente novamente mais tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Aplicar rate limiting nas rotas de autenticação
app.use('/auth', authLimiter);

// Endpoint de Login
app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;

  // Validação no servidor
  if (!username || !password) {
    logger.warn('Tentativa de login com campos vazios', { username });
    return res.status(400).json({ error: 'Preenchimento obrigatório: Usuário e senha.' });
  }

  try {
    const user = await User.findOne({ where: { username: username.trim() } });
    if (!user) {
      logger.warn('Falha de autenticação: usuário não encontrado', { username });
      return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      logger.warn('Falha de autenticação: senha incorreta', { username });
      return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    }

    // Gerar token JWT
    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '1h' } // expiração curta
    );

    logger.info('Usuário autenticado com sucesso', { username, userId: user.id });
    return res.json({ token, user: { id: user.id, username: user.username } });
  } catch (error) {
    logger.error('Erro interno no servidor ao tentar login', error, { username });
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// Endpoint de Validação de Token (Consultado pelo resource-service)
app.post('/auth/validate', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ valid: false, error: 'Token ausente ou malformatado.' });
  }

  const token = authHeader.split(' ')[1];

  if (tokenBlacklist.has(token)) {
    return res.status(401).json({ valid: false, error: 'Token revogado/inválido.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return res.json({ valid: true, user: decoded });
  } catch (error) {
    logger.warn('Token JWT inválido ou expirado apresentado para validação', { error: error.message });
    return res.status(401).json({ valid: false, error: 'Token inválido ou expirado.' });
  }
});

// Endpoint de Logout
app.post('/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(400).json({ error: 'Token não fornecido para logout.' });
  }

  const token = authHeader.split(' ')[1];
  tokenBlacklist.add(token);

  // Opcional: limpar tokens muito antigos da blacklist se necessário, mas por ser em memória e para teste, manter simples.
  logger.info('Token revogado com sucesso no logout');
  return res.json({ message: 'Logout efetuado com sucesso.' });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ service: 'auth-service', status: 'UP' });
});

// Inicialização do Banco e Servidor
async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('Conexão com banco de dados SQLite (auth-service) estabelecida.');

    // Sincronizar modelos
    await sequelize.sync();

    // Alimentar banco de dados de teste (Seed)
    const userCount = await User.count();
    if (userCount === 0) {
      logger.info('Criando usuários de teste (Seed)...');
      
      const adminHash = await bcrypt.hash('admin123', 10);
      const trainerHash = await bcrypt.hash('trainer123', 10);

      await User.bulkCreate([
        { username: 'admin', passwordHash: adminHash },
        { username: 'trainer1', passwordHash: trainerHash },
        { username: 'trainer2', passwordHash: trainerHash }
      ]);
      logger.info('Usuários de teste criados com sucesso: admin/admin123, trainer1/trainer123, trainer2/trainer123');
    }

    app.listen(PORT, () => {
      logger.info(`Serviço auth-service rodando na porta ${PORT}`);
    });
  } catch (error) {
    logger.error('Falha ao inicializar o auth-service', error);
    process.exit(1);
  }
}

startServer();

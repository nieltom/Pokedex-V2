import { Sequelize } from 'sequelize';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '../../auth.sqlite'),
  logging: false, // Pode ser alterado para uma função de log se desejar
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

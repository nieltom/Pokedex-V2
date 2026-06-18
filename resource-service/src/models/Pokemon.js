import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Pokemon = sequelize.define('Pokemon', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  spriteUrl: {
    type: DataTypes.STRING,
    allowNull: false
  },
  hp: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 50
  },
  attack: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 50
  },
  defense: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 50
  },
  speed: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 50
  },
  ownerId: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  timestamps: true
});

// Método de instância para serializar no formato esperado pelo frontend (compatível com PokeAPI)
Pokemon.prototype.toJSON = function () {
  const values = { ...this.get() };
  return {
    id: values.id,
    name: values.name,
    sprites: {
      front_default: values.spriteUrl
    },
    stats: [
      { base_stat: values.hp, stat: { name: 'hp' } },
      { base_stat: values.attack, stat: { name: 'attack' } },
      { base_stat: values.defense, stat: { name: 'defense' } },
      { base_stat: values.speed, stat: { name: 'speed' } }
    ],
    ownerId: values.ownerId,
    createdAt: values.createdAt,
    updatedAt: values.updatedAt
  };
};

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import NodeCache from 'node-cache';
import dotenv from 'dotenv';
import { sequelize } from '../config/database.js';
import { Pokemon } from '../models/Pokemon.js';
import { logger } from '../config/logger.js';
import { publish, connectPubSub } from '../config/pubsub.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5002;

// Cache em memória (duração padrão de 10 minutos)
const cache = new NodeCache({ stdTTL: 600 });
const POKEMON_CACHE_KEY = 'pokemon_list_all';

// Conectar ao message-broker TCP
connectPubSub();

// Middlewares
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Helper simples de sanitização de strings contra XSS / Injeção básica
function sanitizeString(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/<[^>]*>/g, '').trim(); // Remove tags HTML e espaços sobressalentes
}

// Middleware de Autenticação (Consulta o auth-service para validar token e blacklist)
async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('Acesso negado: Token ausente');
    return res.status(401).json({ error: 'Acesso negado: Token não fornecido.' });
  }

  try {
    const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:5001/auth/validate';
    
    // Comunicação entre serviços via HTTP POST
    const response = await fetch(authServiceUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader
      }
    });

    if (!response.ok) {
      const errorData = await response.json();
      logger.warn('Falha na validação do token junto ao auth-service', { error: errorData.error });
      return res.status(401).json({ error: errorData.error || 'Token inválido ou expirado.' });
    }

    const data = await response.json();
    req.user = data.user; // Define o usuário descriptografado no request
    next();
  } catch (error) {
    logger.error('Erro de rede ou falha de comunicação com o auth-service', error);
    return res.status(500).json({ error: 'Erro ao validar autenticação com o serviço de segurança.' });
  }
}

// Helper para obter mapa de IDs de usuários para nomes
async function getUserMap() {
  try {
    const authUsersUrl = process.env.AUTH_USERS_URL || 'http://localhost:5001/auth/users';
    const response = await fetch(authUsersUrl);
    if (response.ok) {
      const users = await response.json();
      return new Map(users.map(u => [u.id, u.username]));
    }
  } catch (error) {
    logger.error('Erro ao buscar mapa de usuários do auth-service', error);
  }
  return new Map();
}

// Endpoints

// GET /pokemon - Busca listagem de registros (com cache em memória)
app.get('/pokemon', authenticateToken, async (req, res) => {
  try {
    // Tenta obter do cache
    const cachedData = cache.get(POKEMON_CACHE_KEY);
    if (cachedData) {
      logger.info('Listagem de Pokémon recuperada do cache', { userId: req.user.id });
      return res.json(cachedData);
    }

    // Se não estiver no cache, busca no banco
    const pokemons = await Pokemon.findAll({
      order: [['id', 'ASC']]
    });

    const userMap = await getUserMap();
    const pokemonsJson = pokemons.map(p => {
      const json = p.toJSON();
      json.ownerName = userMap.get(p.ownerId) || `Treinador #${p.ownerId}`;
      return json;
    });

    // Salva no cache
    cache.set(POKEMON_CACHE_KEY, pokemonsJson);
    logger.info('Listagem de Pokémon carregada do banco e salva no cache', { userId: req.user.id });
    return res.json(pokemonsJson);
  } catch (error) {
    logger.error('Erro ao listar Pokémon', error);
    return res.status(500).json({ error: 'Erro ao listar Pokémon.' });
  }
});

// GET /pokemon/:query - Busca por ID ou nome
app.get('/pokemon/:query', authenticateToken, async (req, res) => {
  const queryParam = req.params.query;
  if (!queryParam || !queryParam.trim()) {
    return res.status(400).json({ error: 'Preenchimento obrigatório: Digite o nome ou ID.' });
  }

  const sanitizedQuery = sanitizeString(queryParam).toLowerCase();

  try {
    let pokemon = null;
    const isId = /^\d+$/.test(sanitizedQuery);

    if (isId) {
      pokemon = await Pokemon.findByPk(parseInt(sanitizedQuery));
    } else {
      pokemon = await Pokemon.findOne({ where: { name: sanitizedQuery } });
    }

    if (!pokemon) {
      logger.warn('Busca realizada: Pokémon não encontrado', { query: sanitizedQuery });
      return res.status(404).json({ error: 'Pokémon não encontrado na base de dados.' });
    }

    const userMap = await getUserMap();
    const pokemonJson = pokemon.toJSON();
    pokemonJson.ownerName = userMap.get(pokemon.ownerId) || `Treinador #${pokemon.ownerId}`;

    logger.info('Busca realizada com sucesso', { query: sanitizedQuery, pokemonId: pokemon.id });
    return res.json(pokemonJson);
  } catch (error) {
    logger.error('Erro ao buscar Pokémon', error, { query: sanitizedQuery });
    return res.status(500).json({ error: 'Erro ao buscar Pokémon.' });
  }
});

// POST /pokemon - Inserção (Create)
app.post('/pokemon', authenticateToken, async (req, res) => {
  const { name, spriteUrl, hp, attack, defense, speed } = req.body;

  // Validação dos campos obrigatórios
  if (!name || !spriteUrl) {
    return res.status(400).json({ error: 'Nome e URL do sprite são campos obrigatórios.' });
  }

  const sanitizedName = sanitizeString(name).toLowerCase();
  const sanitizedSpriteUrl = sanitizeString(spriteUrl);

  try {
    // Verifica duplicidade de nome
    const exists = await Pokemon.findOne({ where: { name: sanitizedName } });
    if (exists) {
      return res.status(400).json({ error: `Já existe um Pokémon cadastrado com o nome "${sanitizedName}".` });
    }

    const newPokemon = await Pokemon.create({
      name: sanitizedName,
      spriteUrl: sanitizedSpriteUrl,
      hp: parseInt(hp) || 50,
      attack: parseInt(attack) || 50,
      defense: parseInt(defense) || 50,
      speed: parseInt(speed) || 50,
      ownerId: req.user.id // Vínculo com o usuário logado
    });

    // Invalida cache
    cache.del(POKEMON_CACHE_KEY);

    logger.info('Pokémon criado com sucesso', { pokemonId: newPokemon.id, ownerId: req.user.id });

    const userMap = await getUserMap();
    const newPokemonJson = newPokemon.toJSON();
    newPokemonJson.ownerName = userMap.get(newPokemon.ownerId) || `Treinador #${newPokemon.ownerId}`;

    // Publica evento de escrita na fila
    publish('events', {
      event: 'recurso.criado',
      pokemon: newPokemonJson
    });

    return res.status(211).json(newPokemonJson);
  } catch (error) {
    logger.error('Erro ao criar Pokémon', error);
    return res.status(500).json({ error: 'Erro ao criar o Pokémon.' });
  }
});

// PUT /pokemon/:id - Atualização (Update)
app.put('/pokemon/:id', authenticateToken, async (req, res) => {
  const pokemonId = parseInt(req.params.id);
  const { name, spriteUrl, hp, attack, defense, speed } = req.body;

  if (!name || !spriteUrl) {
    return res.status(400).json({ error: 'Nome e URL do sprite são campos obrigatórios para atualização.' });
  }

  const sanitizedName = sanitizeString(name).toLowerCase();
  const sanitizedSpriteUrl = sanitizeString(spriteUrl);

  try {
    const pokemon = await Pokemon.findByPk(pokemonId);
    if (!pokemon) {
      return res.status(404).json({ error: 'Pokémon não encontrado.' });
    }

    // Restrição de autorização: Apenas o proprietário ou admin pode atualizar
    if (pokemon.ownerId !== req.user.id && req.user.role !== 'admin') {
      logger.warn('Tentativa não autorizada de atualizar Pokémon', { pokemonId, userId: req.user.id, ownerId: pokemon.ownerId });
      return res.status(403).json({ error: 'Acesso negado: Você não é o proprietário deste registro.' });
    }

    // Atualiza
    pokemon.name = sanitizedName;
    pokemon.spriteUrl = sanitizedSpriteUrl;
    pokemon.hp = parseInt(hp) || pokemon.hp;
    pokemon.attack = parseInt(attack) || pokemon.attack;
    pokemon.defense = parseInt(defense) || pokemon.defense;
    pokemon.speed = parseInt(speed) || pokemon.speed;
    await pokemon.save();

    // Invalida cache
    cache.del(POKEMON_CACHE_KEY);

    logger.info('Pokémon atualizado com sucesso', { pokemonId, userId: req.user.id });

    const userMap = await getUserMap();
    const pokemonJson = pokemon.toJSON();
    pokemonJson.ownerName = userMap.get(pokemon.ownerId) || `Treinador #${pokemon.ownerId}`;

    // Publica evento
    publish('events', {
      event: 'recurso.atualizado',
      pokemon: pokemonJson
    });

    return res.json(pokemonJson);
  } catch (error) {
    logger.error('Erro ao atualizar Pokémon', error, { pokemonId });
    return res.status(500).json({ error: 'Erro ao atualizar o Pokémon.' });
  }
});

// DELETE /pokemon/:id - Exclusão (Delete)
app.delete('/pokemon/:id', authenticateToken, async (req, res) => {
  const pokemonId = parseInt(req.params.id);

  try {
    const pokemon = await Pokemon.findByPk(pokemonId);
    if (!pokemon) {
      return res.status(404).json({ error: 'Pokémon não encontrado.' });
    }

    // Restrição de autorização: Apenas o proprietário ou admin pode excluir
    if (pokemon.ownerId !== req.user.id && req.user.role !== 'admin') {
      logger.warn('Tentativa não autorizada de excluir Pokémon', { pokemonId, userId: req.user.id, ownerId: pokemon.ownerId });
      return res.status(403).json({ error: 'Acesso negado: Você não é o proprietário deste registro.' });
    }

    const userMap = await getUserMap();
    const pokemonData = pokemon.toJSON(); // Guarda dados estruturados para o evento
    pokemonData.ownerName = userMap.get(pokemon.ownerId) || `Treinador #${pokemon.ownerId}`;

    await pokemon.destroy();

    // Invalida cache
    cache.del(POKEMON_CACHE_KEY);

    logger.info('Pokémon excluído com sucesso', { pokemonId, userId: req.user.id });

    // Publica evento
    publish('events', {
      event: 'recurso.excluido',
      pokemon: pokemonData
    });

    return res.json({ message: 'Pokémon excluído com sucesso.', id: pokemonId });
  } catch (error) {
    logger.error('Erro ao excluir Pokémon', error, { pokemonId });
    return res.status(500).json({ error: 'Erro ao excluir o Pokémon.' });
  }
});

// Health Check
app.get('/health', (req, res) => {
  res.json({ service: 'resource-service', status: 'UP', cacheKeys: cache.keys() });
});

// Inicialização do Banco e Servidor
async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('Conexão com banco de dados SQLite (resource-service) estabelecida.');

    await sequelize.sync();

    // Seeder de teste
    const count = await Pokemon.count();
    if (count === 0) {
      logger.info('Populando banco de dados com Pokémon de teste...');
      await Pokemon.bulkCreate([
        {
          id: 1,
          name: 'bulbasaur',
          spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png',
          hp: 45, attack: 49, defense: 49, speed: 45,
          ownerId: 2 // Pertence a trainer1
        },
        {
          id: 2,
          name: 'ivysaur',
          spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/2.png',
          hp: 60, attack: 62, defense: 63, speed: 60,
          ownerId: 3 // Pertence a trainer2
        },
        {
          id: 3,
          name: 'venusaur',
          spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/3.png',
          hp: 80, attack: 82, defense: 83, speed: 80,
          ownerId: 2 // Pertence a trainer1
        },
        {
          id: 25,
          name: 'pikachu',
          spriteUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
          hp: 35, attack: 55, defense: 40, speed: 90,
          ownerId: 2 // Pertence a trainer1
        }
      ]);
      logger.info('Seeder de Pokémon concluído.');
    }

    app.listen(PORT, () => {
      logger.info(`Serviço resource-service rodando na porta ${PORT}`);
    });
  } catch (error) {
    logger.error('Falha ao inicializar o resource-service', error);
    process.exit(1);
  }
}

startServer();

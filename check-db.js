import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

const authDbPath = path.resolve('auth-service/auth.sqlite');
const resourceDbPath = path.resolve('resource-service/resource.sqlite');

console.log('\n=== BANCO DE DADOS: USUÁRIOS (auth-service/auth.sqlite) ===');
try {
  const db = new DatabaseSync(authDbPath);
  const query = db.prepare('SELECT id, username, role, createdAt FROM Users');
  const users = query.all();
  if (users.length === 0) {
    console.log('Nenhum usuário cadastrado.');
  } else {
    console.table(users);
  }
  db.close();
} catch (err) {
  console.error('Erro ao ler banco de autenticação:', err.message);
}

console.log('\n=== BANCO DE DADOS: POKÉMONS (resource-service/resource.sqlite) ===');
try {
  const db = new DatabaseSync(resourceDbPath);
  const query = db.prepare('SELECT id, name, hp, attack, defense, speed, ownerId FROM Pokemons');
  const pokemons = query.all();
  if (pokemons.length === 0) {
    console.log('Nenhum Pokémon cadastrado.');
  } else {
    console.table(pokemons);
  }
  db.close();
} catch (err) {
  console.error('Erro ao ler banco de recursos:', err.message);
}
console.log('');

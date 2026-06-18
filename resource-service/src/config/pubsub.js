import net from 'net';
import { logger } from './logger.js';

let client = null;
let queue = [];
let isConnecting = false;

export function connectPubSub() {
  if (client || isConnecting) return;
  isConnecting = true;

  client = new net.Socket();

  client.connect(5005, '127.0.0.1', () => {
    logger.info('Conectado ao message-broker TCP.');
    isConnecting = false;
    // Enviar qualquer mensagem que ficou pendente no buffer
    while (queue.length > 0) {
      const payload = queue.shift();
      client.write(payload + '\n');
    }
  });

  client.on('error', (err) => {
    logger.error('Erro de conexão com o message-broker: ' + err.message);
    client = null;
    isConnecting = false;
    setTimeout(connectPubSub, 3000); // Tentar reconectar em 3 segundos
  });

  client.on('close', () => {
    logger.warn('Conexão fechada com o message-broker. Tentando reconectar...');
    client = null;
    isConnecting = false;
    setTimeout(connectPubSub, 3000);
  });
}

export function publish(channel, message) {
  const payload = JSON.stringify({ action: 'publish', channel, message });
  
  if (client && !isConnecting && client.writable) {
    try {
      client.write(payload + '\n');
      return;
    } catch (err) {
      logger.error('Falha ao escrever no socket Pub/Sub: ' + err.message);
    }
  }

  // Se falhar ou não estiver conectado, enfileira
  logger.warn('Message-broker indisponível. Mensagem enfileirada.', { channel });
  queue.push(payload);
  connectPubSub();
}

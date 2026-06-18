import net from 'net';
import { logger } from '../config/logger.js';

let client = null;
let isConnecting = false;

export function startQueueConsumer(onMessageCallback) {
  if (client || isConnecting) return;
  isConnecting = true;

  client = new net.Socket();

  client.connect(5005, '127.0.0.1', () => {
    logger.info('Consumidor de fila conectado ao message-broker.');
    isConnecting = false;

    // Subscrever ao canal de eventos
    const subscriptionPayload = JSON.stringify({ action: 'subscribe', channel: 'events' });
    client.write(subscriptionPayload + '\n');
  });

  let buffer = '';

  client.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop(); // Mantém a linha incompleta no buffer

    for (const line of lines) {
      if (!line.trim()) continue;

      try {
        const payload = JSON.parse(line);
        // payload = { channel, message }
        if (payload.channel === 'events') {
          logger.info('Mensagem recebida do message-broker', { message: payload.message });
          onMessageCallback(payload.message);
        }
      } catch (err) {
        logger.error('Erro ao decodificar payload da fila: ' + err.message);
      }
    }
  });

  client.on('error', (err) => {
    logger.error('Erro de conexão no consumidor de fila: ' + err.message);
    client = null;
    isConnecting = false;
    // Tenta reconectar após 3 segundos
    setTimeout(() => startQueueConsumer(onMessageCallback), 3000);
  });

  client.on('close', () => {
    logger.warn('Conexão com o message-broker fechada pelo consumidor. Tentando reconectar...');
    client = null;
    isConnecting = false;
    setTimeout(() => startQueueConsumer(onMessageCallback), 3000);
  });
}

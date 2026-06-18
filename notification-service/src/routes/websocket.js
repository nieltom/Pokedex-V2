import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import dotenv from 'dotenv';
import { logger } from '../config/logger.js';
import { startQueueConsumer } from '../models/queueConsumer.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());

// Endpoint HTTP (Health-check)
app.get('/health', (req, res) => {
  res.json({ service: 'notification-service', status: 'UP' });
});

const server = createServer(app);
const wss = new WebSocketServer({ server });

const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  logger.info('Cliente WebSocket conectado ao notification-service.', { totalConnections: clients.size });

  ws.on('close', () => {
    clients.delete(ws);
    logger.info('Cliente WebSocket desconectado.', { totalConnections: clients.size });
  });

  ws.on('error', (err) => {
    logger.error('Erro de conexão no WebSocket do cliente', err);
    clients.delete(ws);
  });
});

// Envia a notificação para todos os clientes conectados no frontend
function broadcast(message) {
  const payload = JSON.stringify(message);
  let activeClients = 0;

  for (const client of clients) {
    if (client.readyState === 1) { // 1 representa ws.OPEN
      client.send(payload);
      activeClients++;
    }
  }
  logger.info('Notificação retransmitida aos clientes conectados', { activeClients });
}

// Iniciar consumidor da fila para escutar do message-broker e repassar ao WS
startQueueConsumer((message) => {
  // message = { event: 'recurso.criado', pokemon: {...} }
  broadcast(message);
});

server.listen(PORT, () => {
  logger.info(`Serviço notification-service (WebSocket) rodando na porta ${PORT}`);
});

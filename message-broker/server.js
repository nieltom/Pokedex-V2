import net from 'net';

const PORT = 5005;
const subscriptions = {}; // Mapeia canal -> Set de Sockets de assinantes

const server = net.createServer((socket) => {
  let buffer = '';

  socket.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop(); // Mantém a linha incompleta no buffer

    for (const line of lines) {
      if (!line.trim()) continue;

      try {
        const payload = JSON.parse(line);
        const { action, channel, message } = payload;

        if (action === 'subscribe') {
          if (!subscriptions[channel]) {
            subscriptions[channel] = new Set();
          }
          subscriptions[channel].add(socket);
          console.log(`[BROKER] Cliente inscrito no canal: ${channel}`);
        } else if (action === 'publish') {
          console.log(`[BROKER] Publicando no canal "${channel}":`, message);
          const subscribers = subscriptions[channel];
          if (subscribers) {
            const dataToSend = JSON.stringify({ channel, message }) + '\n';
            for (const subSocket of subscribers) {
              try {
                subSocket.write(dataToSend);
              } catch (err) {
                console.error(`[BROKER] Erro ao enviar mensagem para assinante, removendo.`, err.message);
                subscribers.delete(subSocket);
              }
            }
          }
        }
      } catch (err) {
        console.error('[BROKER] Erro ao processar mensagem recebida:', err.message);
      }
    }
  });

  socket.on('close', () => {
    // Remover o socket de todas as inscrições
    for (const channel of Object.keys(subscriptions)) {
      subscriptions[channel].delete(socket);
    }
    console.log('[BROKER] Conexão com cliente fechada.');
  });

  socket.on('error', (err) => {
    console.error('[BROKER] Erro no socket:', err.message);
  });
});

server.on('error', (err) => {
  console.error('[BROKER] Erro no servidor:', err.message);
});

server.listen(PORT, () => {
  console.log(`[BROKER] Fila de mensagens rodando (TCP Pub/Sub) na porta ${PORT}`);
});

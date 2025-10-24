const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public')); // Servir archivos del frontend

// Simple broadcaster/watcher signaling implementation
let broadcaster = null;

io.on('connection', (socket) => {
  console.log('Usuario conectado:', socket.id);

  // A client announces itself as the broadcaster
  socket.on('broadcaster', () => {
    broadcaster = socket.id;
    // Inform all watchers there is a broadcaster
    socket.broadcast.emit('broadcaster');
    console.log('Broadcaster set to', broadcaster);
  });

  // A watcher asks to watch; forward to broadcaster so it can create a peer for the watcher
  socket.on('watcher', () => {
    if (broadcaster) {
      io.to(broadcaster).emit('watcher', socket.id);
    }
  });

  // Signaling: offer/answer/ice exchanged with explicit target id
  socket.on('offer', (id, description) => {
    io.to(id).emit('offer', socket.id, description);
  });

  socket.on('answer', (id, description) => {
    io.to(id).emit('answer', socket.id, description);
  });

  socket.on('ice-candidate', (id, candidate) => {
    io.to(id).emit('ice-candidate', socket.id, candidate);
  });

  socket.on('disconnect', () => {
    console.log('Usuario desconectado:', socket.id);
    if (socket.id === broadcaster) {
      broadcaster = null;
      socket.broadcast.emit('broadcaster-closed');
    }
    socket.broadcast.emit('peer-disconnected', socket.id);
  });
});

server.listen(3000, () => console.log('Servidor en http://localhost:3000'));

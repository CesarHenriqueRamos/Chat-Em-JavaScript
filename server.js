const express = require("express");
const http = require("http");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const serverHttp = http.createServer(app);
const io = require("socket.io")(serverHttp, { cors: { origin: "*" } });

app.use(express.json());
app.use(express.static("public"));

const db = new sqlite3.Database("./chat.db");

// Cria tabela de usuários
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    token TEXT
  )
`);

// Cria tabela de mensagens
db.run(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    text TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  )
`);

// Cadastro de usuário
app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: "Preencha todos os campos" });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    db.run(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      [username, hashedPassword],
      function(err) {
        if (err) return res.status(400).json({ error: "Usuário já existe" });
        res.json({ success: true });
      }
    );
  } catch (error) {
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

// Login de usuário
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
    if (err) return res.status(500).json({ error: "Erro no servidor" });
    if (!user) return res.status(400).json({ error: "Usuário não encontrado" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: "Senha incorreta" });

    const token = uuidv4();
    db.run("UPDATE users SET token = ? WHERE id = ?", [token, user.id], function(err) {
      if (err) return res.status(500).json({ error: "Erro ao gerar token" });
      // Retorna dados apenas se token foi salvo
      res.json({ token, username: user.username, userId: user.id });
    });
  });
});

// Autenticação via token
app.post("/auth", (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Token não fornecido" });

  db.get("SELECT * FROM users WHERE token = ?", [token], (err, user) => {
    if (err) return res.status(500).json({ error: "Erro no servidor" });
    if (!user) return res.status(401).json({ error: "Token inválido" });
    res.json({ username: user.username, userId: user.id });
  });
});

// Logout
app.post("/logout", (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Token não fornecido" });

  db.run("UPDATE users SET token = NULL WHERE token = ?", [token], function(err){
    if(err) return res.status(500).json({ error: "Erro ao deslogar" });
    res.json({ success: true });
  });
});

// Socket.IO
io.on("connection", (socket) => {
  console.log("Usuário conectado:", socket.id);

  socket.on("join", ({ userId, username }) => {
    socket.userId = userId;
    socket.username = username;

    db.all(
      "SELECT m.*, u.username FROM messages m JOIN users u ON u.id = m.userId ORDER BY m.id DESC LIMIT 50",
      (err, rows) => {
        if (!err) socket.emit("historico", rows.reverse());
      }
    );
  });

  socket.on("nova mensagem", (msgText) => {
    if (!socket.userId || !msgText) return;

    db.run(
      "INSERT INTO messages (userId, text) VALUES (?, ?)",
      [socket.userId, msgText],
      function(err){
        if (!err){
          const newMsg = {
            id: this.lastID,
            userId: socket.userId,
            username: socket.username,
            text: msgText,
            createdAt: new Date().toISOString()
          };
          io.emit("nova mensagem", newMsg);
        }
      }
    );
  });

  socket.on("disconnect", () => console.log("Usuário saiu:", socket.id));
});

// Inicia servidor
serverHttp.listen(8080, () => console.log("✅ Servidor rodando em http://localhost:8080"));

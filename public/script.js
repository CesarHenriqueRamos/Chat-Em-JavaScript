// Recupera dados do localStorage
const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const userId = localStorage.getItem("userId");

if (!token) window.location.href = "login.html";

// Conecta ao Socket.IO
const socket = io();

// Envia join após conexão
socket.on("connect", () => {
  socket.emit("join", { userId, username });
});

// Elementos do DOM
const inputMessage = document.getElementById("inputMessage");
const buttonSend = document.getElementById("btnSend");
const chat = document.getElementById("messages");

// Função para adicionar mensagem ao chat
function addMessage(msg, isMe = false) {
  const wrapper = document.createElement("div");
  wrapper.classList.add("message");
  if (isMe) wrapper.classList.add("me");

  const meta = document.createElement("div");
  meta.classList.add("meta");

  const name = document.createElement("span");
  name.classList.add("name");
  name.textContent = isMe ? "Você" : msg.username || "Outro";

  const time = document.createElement("span");
  time.classList.add("time");
  time.textContent = new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  meta.appendChild(name);
  meta.appendChild(time);

  const bubble = document.createElement("div");
  bubble.classList.add("bubble");
  bubble.textContent = msg.text;

  wrapper.appendChild(meta);
  wrapper.appendChild(bubble);
  chat.appendChild(wrapper);
  chat.scrollTop = chat.scrollHeight;
}

// Envio de mensagem
buttonSend.addEventListener("click", () => {
  const text = inputMessage.value.trim();
  if (!text) return;
  socket.emit("nova mensagem", text);
  inputMessage.value = "";
});

// Receber mensagens
socket.on("nova mensagem", (msg) => {
  const isMe = msg.userId == Number(userId);
  addMessage(msg, isMe);
});

// Receber histórico
socket.on("historico", (msgs) => {
  msgs.forEach(msg => {
    const isMe = msg.userId == Number(userId);
    addMessage(msg, isMe);
  });
});

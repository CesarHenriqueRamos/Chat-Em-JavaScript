// auth.js

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const errorMsg = document.getElementById("errorMsg");

// Função para enviar requisições
async function postData(url = "", data = {}) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (err) {
    return { error: "Erro de conexão" };
  }
}

// Registro com login automático
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorMsg.textContent = "";

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!username || !password) return;

    const res = await postData("/register", { username, password });

    if (res.success) {
      // Faz login automático sem alert
      const loginRes = await postData("/login", { username, password });

      if (loginRes.token) {
        localStorage.setItem("token", loginRes.token);
        localStorage.setItem("username", loginRes.username);
        localStorage.setItem("userId", loginRes.userId);

        window.location.href = "index.html";
      } else {
        errorMsg.textContent = loginRes.error || "Erro ao logar automaticamente";
      }
    } else {
      errorMsg.textContent = res.error || "Erro ao registrar";
    }
  });
}

// Login
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorMsg.textContent = "";

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!username || !password) return;

    const res = await postData("/login", { username, password });

    if (res.token) {
      localStorage.setItem("token", res.token);
      localStorage.setItem("username", res.username);
      localStorage.setItem("userId", res.userId);

      window.location.href = "index.html";
    } else {
      errorMsg.textContent = res.error || "Usuário ou senha incorretos";
    }
  });
}

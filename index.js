const mineflayer = require("mineflayer");
const http = require("http");

// ============================
//  اعدادات البوت — غيّر هنا
// ============================
const CONFIG = {
  host: "auraempire-M05H.aternos.me", // عنوان السيرفر
  port: 61873,                         // البورت
  username: "aura18216",               // اسم البوت
  version: null,                       // كشف تلقائي
};
// ============================

const RECONNECT_DELAY = 10 * 1000;       // 10 ثواني
const AFK_ROTATION_INTERVAL = 15 * 1000; // دوران كل 15 ثانية
const JUMP_INTERVAL = 45 * 1000;         // قفز كل 45 ثانية

let reconnectCount = 0;
let afkInterval = null;
let jumpInterval = null;
let reconnectTimer = null;

function log(msg) {
  const time = new Date().toLocaleTimeString();
  console.log(`[${time}] ${msg}`);
}

function clearTimers() {
  if (afkInterval)    { clearInterval(afkInterval);   afkInterval   = null; }
  if (jumpInterval)   { clearInterval(jumpInterval);  jumpInterval  = null; }
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
}

function scheduleReconnect() {
  reconnectCount++;
  log(`🔄 إعادة المحاولة ${reconnectCount} بعد ${RECONNECT_DELAY / 1000}s...`);
  reconnectTimer = setTimeout(startBot, RECONNECT_DELAY);
}

function startBot() {
  clearTimers();
  log(`جاري الاتصال بـ ${CONFIG.host}:${CONFIG.port} كـ ${CONFIG.username} ...`);

  const opts = {
    host: CONFIG.host,
    port: CONFIG.port,
    username: CONFIG.username,
    auth: "offline",
  };
  if (CONFIG.version) opts.version = CONFIG.version;

  let bot;
  try {
    bot = mineflayer.createBot(opts);
  } catch (err) {
    log(`خطأ في إنشاء البوت: ${err.message}`);
    scheduleReconnect();
    return;
  }

  bot.on("login", () => {
    reconnectCount = 0;
    log("✅ متصل بنجاح! البوت يعمل.");

    // دوران AFK
    afkInterval = setInterval(() => {
      try {
        const yaw = Math.random() * Math.PI * 2;
        bot.look(yaw, 0, false);
        log("AFK: تدوير الرأس");
      } catch (_) {}
    }, AFK_ROTATION_INTERVAL);

    // قفز AFK
    jumpInterval = setInterval(() => {
      try {
        bot.setControlState("jump", true);
        setTimeout(() => {
          try { bot.setControlState("jump", false); } catch (_) {}
        }, 500);
        log("AFK: قفز");
      } catch (_) {}
    }, JUMP_INTERVAL);
  });

  bot.on("spawn", () => log("البوت ظهر في العالم."));

  bot.on("chat", (username, message) => {
    log(`[دردشة] ${username}: ${message}`);
  });

  bot.on("kicked", (reason) => {
    let text = reason;
    try { text = JSON.parse(reason)?.text ?? reason; } catch (_) {}
    log(`⚠️ تم الطرد: ${text}`);
  });

  bot.on("error", (err) => {
    log(`خطأ: ${err.message}`);
  });

  bot.on("end", (reason) => {
    clearTimers();
    log(`❌ انقطع الاتصال (${reason}).`);
    scheduleReconnect();
  });
}

// سيرفر HTTP بسيط يمنع Railway من النوم
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200);
  res.end("Bot is running ✅");
}).listen(PORT, () => {
  log(`HTTP server على البورت ${PORT}`);
});

startBot();

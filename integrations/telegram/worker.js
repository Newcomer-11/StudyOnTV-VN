/**
 * StudyOnTV Telegram Bot (Cloudflare Worker, zero-dependency ES module)
 *
 * Environment secrets (configure via `wrangler secret put`):
 *   TELEGRAM_BOT_TOKEN        Bot token from BotFather
 *   TELEGRAM_WEBHOOK_SECRET   Secret token passed to setWebhook
 *   STUDYONTV_URL             HTTPS tunnel URL pointing to device port 8099
 *   STUDYONTV_TOKEN           Integration token from Parent Console (sotv_...)
 *   ALLOWED_CHAT_IDS          Comma- or space-separated allowed Telegram chat IDs
 */

const HELP_TEXT = [
  "Các lệnh hỗ trợ:",
  "/unlock 30  Mở khóa tạm thời 30 phút (1–1440, mặc định 30)",
  "/lock       Khóa ngay cho đến khi hủy thủ công",
  "/cancel     Hủy mở khóa tạm thời hoặc tạm dừng hiện tại",
  "/credit 10  Thưởng hoặc trừ phút hôm nay (-480 đến 480, khác 0)",
  "/status     Xem thời gian còn lại và thống kê học hôm nay",
].join("\n");

const REASONS = {
  "": "Có thể xem",
  locked: "Phụ huynh đang khóa",
  rest: "Đang nghỉ bắt buộc",
  feedback: "Đang chờ chấm bài",
  quota: "Đã hết hạn mức hôm nay",
  schedule: "Ngoài khung giờ cho phép",
  rounds: "Đã hết số lượt học hôm nay",
  timeup: "Đã hết thời gian xem",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/telegram" || request.method !== "POST") {
      return jsonResponse({ ok: false, message: "Not Found" }, 404);
    }

    if (!env.TELEGRAM_WEBHOOK_SECRET) {
      return jsonResponse({ ok: false, message: "Missing TELEGRAM_WEBHOOK_SECRET" }, 500);
    }
    const secretHeader = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
    if (!safeEqual(secretHeader, env.TELEGRAM_WEBHOOK_SECRET)) {
      return jsonResponse({ ok: false, message: "Webhook verification failed" }, 401);
    }

    let update;
    try {
      update = await request.json();
    } catch {
      return jsonResponse({ ok: false, message: "Invalid JSON body" }, 400);
    }

    const message = update && (update.message || update.edited_message);
    if (!message || !message.chat || (message.from && message.from.is_bot)) {
      return jsonResponse({ ok: true, ignored: true });
    }

    const chatId = String(message.chat.id);
    if (!allowedChatIds(env).has(chatId)) {
      return jsonResponse({ ok: true, ignored: true });
    }

    const text = typeof message.text === "string" ? message.text.trim() : "";
    if (!text) return jsonResponse({ ok: true, ignored: true });

    let reply;
    try {
      reply = await handleCommand(env, text);
    } catch (error) {
      reply = describeError(error);
    }

    try {
      await sendTelegram(env, chatId, reply);
    } catch (error) {
      console.error("Telegram send failed", error && error.message ? error.message : error);
    }
    return jsonResponse({ ok: true });
  },
};

async function handleCommand(env, text) {
  const parts = text.split(/\s+/);
  const command = (parts[0] || "").split("@")[0].toLowerCase();

  switch (command) {
    case "/start":
    case "/help":
      return HELP_TEXT;

    case "/unlock": {
      const raw = parts[1];
      const minutes = raw === undefined ? 30 : Number(raw);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
        return "Cách dùng: /unlock 30\nSố phút phải là số nguyên từ 1 đến 1440.";
      }
      const data = await deviceFetch(env, "/api/remote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unlock", minutes }),
      });
      const left = data && data.learning && data.learning.override
        ? data.learning.override.remainingSeconds
        : undefined;
      const leftText = typeof left === "number" && left >= 0 ? `, còn lại ${formatDuration(left)}` : "";
      return `Đã mở khóa tạm thời ${minutes} phút${leftText}. Hết giờ sẽ tự động khôi phục quy tắc.`;
    }

    case "/lock":
      await deviceFetch(env, "/api/remote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lock", minutes: 0 }),
      });
      return "Đã khóa ngay lập tức cho đến khi gửi /cancel hoặc mở trên bảng phụ huynh.";

    case "/cancel":
      await deviceFetch(env, "/api/remote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      return "Đã hủy mở khóa tạm thời / tạm dừng và khôi phục quy tắc hiện hành.";

    case "/credit": {
      const raw = parts[1];
      const minutes = raw === undefined ? NaN : Number(raw);
      if (!Number.isInteger(minutes) || minutes === 0 || minutes < -480 || minutes > 480) {
        return "Cách dùng: /credit 10 hoặc /credit -10\nSố phút phải là số nguyên khác 0 trong khoảng -480 đến 480.";
      }
      const data = await deviceFetch(env, "/api/remote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "credit", minutes }),
      });
      const remaining = data && data.learning ? data.learning.remainingSeconds : undefined;
      const remainingText = typeof remaining === "number" ? `, thời gian còn lại ${formatDuration(remaining)}` : "";
      const actionText = minutes > 0 ? `Đã thưởng thêm ${minutes} phút` : `Đã trừ ${Math.abs(minutes)} phút`;
      return `${actionText}${remainingText}.`;
    }

    case "/status": {
      const state = await deviceFetch(env, "/api/state", { method: "GET" });
      return formatState(state);
    }

    default:
      return `Không nhận diện được lệnh.\n\n${HELP_TEXT}`;
  }
}

function formatState(state) {
  const learning = (state && state.learning) || {};
  const today = (state && state.today) || {};
  const rounds = Number(
    state && state.roundsDoneToday !== undefined
      ? state.roundsDoneToday
      : (learning.roundsDoneToday || 0),
  );
  const used = Math.round(Number(today.usedMinutes || 0));
  const answered = Number(today.answered || 0);
  const correct = Number(today.correct || 0);
  const accuracy = Number(today.accuracy || 0);

  const children = Array.isArray(state && state.children) ? state.children : [];
  const activeChildId = state && typeof state.activeChild === "string" ? state.activeChild : "";
  const activeChildItem =
    children.find((item) => item && item.id === activeChildId) ||
    children.find((item) => item && item.active);
  const activeChildName =
    activeChildItem && typeof activeChildItem.name === "string" ? activeChildItem.name.trim() : "";

  const lines = [];
  if (activeChildName) lines.push(`Hồ sơ hiện tại: ${activeChildName}`);
  lines.push(
    `Trạng thái học: ${reasonText(learning.reason)}`,
    `Thời gian xem còn lại: ${formatDuration(learning.remainingSeconds)}`,
    `Đã xem hôm nay: ${used} phút`,
    `Bài làm hôm nay: đúng ${correct} / ${answered} câu (tỷ lệ ${accuracy}%)`,
    `Số lượt hoàn thành: ${rounds} lượt`,
  );
  if (learning.nextAtText) lines.push(`Mở lại lúc: ${learning.nextAtText}`);

  const override = learning.override;
  if (override && override.mode === "unlock") {
    lines.push(override.untilShutdown ? "Mở khóa tạm thời: cho tới khi tắt máy" : `Mở khóa tạm thời còn: ${formatDuration(override.remainingSeconds)}`);
  } else if (override && override.mode === "lock") {
    lines.push("Phụ huynh đang khóa: chờ lệnh /cancel hoặc hết giờ");
  } else if (override && override.mode === "indefinite") {
    lines.push("Đang tạm tắt kiểm soát: chờ lệnh /cancel");
  }
  return lines.join("\n");
}

function formatDuration(seconds) {
  if (typeof seconds !== "number" || Number.isNaN(seconds)) return "Không rõ";
  if (seconds < 0) return "Không giới hạn";
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total} giây`;
  const hours = Math.floor(total / 3600);
  const minutes = Math.ceil((total % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours} giờ ${minutes} phút`;
  if (hours > 0) return `${hours} giờ`;
  return `${minutes} phút`;
}

function reasonText(reason) {
  if (!reason) return REASONS[""];
  return REASONS[reason] || `Trạng thái khác (${reason})`;
}

async function deviceFetch(env, path, init = {}) {
  const base = String(env.STUDYONTV_URL || "").trim().replace(/\/+$/, "");
  const token = String(env.STUDYONTV_TOKEN || "").trim();
  if (!base) {
    throw new AppError("Chưa cấu hình STUDYONTV_URL cho Worker.");
  }
  if (!token) {
    throw new AppError("Chưa cấu hình STUDYONTV_TOKEN cho Worker.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let response;
  try {
    response = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.headers || {}),
        Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
      },
      signal: controller.signal,
    });
  } catch (error) {
    if (error && error.name === "AbortError") {
      throw new AppError("Kết nối thiết bị quá thời gian (10 giây). Hãy kiểm tra TV và đường truyền.");
    }
    throw new AppError(`Không kết nối được tới ${base}. Hãy kiểm tra lại STUDYONTV_URL.`);
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!response.ok) throw new DeviceError(response.status, data);
  if (data === null) {
    throw new AppError("Thiết bị trả về dữ liệu không phải JSON. Hãy kiểm tra cổng 8099.");
  }
  return data;
}

async function sendTelegram(env, chatId, text) {
  const token = String(env.TELEGRAM_BOT_TOKEN || "");
  if (!token) throw new AppError("Chưa cấu hình TELEGRAM_BOT_TOKEN.");
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error("Telegram sendMessage failed", response.status, detail);
    throw new Error("Telegram reply failed");
  }
}

function allowedChatIds(env) {
  return new Set(
    String(env.ALLOWED_CHAT_IDS || "")
      .split(/[\s,]+/)
      .map((value) => value.trim())
      .filter(Boolean),
  );
}

function describeError(error) {
  if (error instanceof DeviceError) {
    if (error.status === 401) {
      return "Integration Token không hợp lệ hoặc đã bị thu hồi. Hãy tạo lại trên bảng phụ huynh và cập nhật STUDYONTV_TOKEN.";
    }
    if (error.status === 403) {
      return "Integration Token thiếu quyền: lệnh điều khiển cần quyền điều khiển, /status cần quyền chỉ đọc.";
    }
    if (error.status === 429) {
      return "Gửi yêu cầu quá nhanh (giới hạn 240 lần/phút). Vui lòng thử lại sau.";
    }
    const detail = error.data && error.data.message ? `: ${error.data.message}` : "";
    return `Thiết bị phản hồi mã ${error.status}${detail}`;
  }
  if (error instanceof AppError) return error.message;
  return "Có lỗi xảy ra khi xử lý lệnh. Vui lòng thử lại sau.";
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function safeEqual(a, b) {
  const left = new TextEncoder().encode(String(a || ""));
  const right = new TextEncoder().encode(String(b || ""));
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left[i] ^ right[i];
  return diff === 0;
}

class AppError extends Error {
  constructor(message) {
    super(message);
    this.name = "AppError";
  }
}

class DeviceError extends Error {
  constructor(status, data) {
    super(`Device returned ${status}`);
    this.name = "DeviceError";
    this.status = status;
    this.data = data;
  }
}

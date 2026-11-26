require('dotenv').config();
const https = require('https');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '9202987612:AAF40Mlad-tLzSolO5UQpXrzbwW7315xcnI';
const BOT_ID = 9202987612;
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://jellykicks.ru/team-kit-77/';
const TG_APP_URL = process.env.TG_APP_URL || 'https://t.me/forma_trackerbot/app';
const PROXY_HOST = process.env.TELEGRAM_PROXY_HOST || 'jelly-plain-api.andrew-mitrohin.workers.dev';

let offset = 0;

function callApi(method, payload = {}) {
  return new Promise((resolve) => {
    const data = JSON.stringify(payload);
    const options = {
      hostname: PROXY_HOST,
      port: 443,
      path: `/api/telegram-proxy/${method}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        'x-telegram-token': TOKEN
      },
      timeout: 30000
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          resolve({ ok: false, error: 'JSON parse error' });
        }
      });
    });

    req.on('error', err => resolve({ ok: false, error: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, error: 'Request timeout' });
    });

    req.write(data);
    req.end();
  });
}

async function handleUpdate(update) {
  try {
    const msg = update.message;
    if (!msg) return;

    const chatId = msg.chat?.id;
    const threadId = msg.message_thread_id;
    const text = (msg.text || '').trim();
    const isPrivate = msg.chat?.type === 'private';

    if (isPrivate) {
      // В личке с ботом — постоянная кнопка "Форма"
      const sendPayload = {
        chat_id: chatId,
        text: '🏀 Нажмите кнопку <b>«Форма»</b> внизу экрана, чтобы открыть приложение:',
        parse_mode: 'HTML',
        reply_markup: {
          keyboard: [
            [
              {
                text: 'Форма',
                web_app: { url: WEBAPP_URL }
              }
            ]
          ],
          resize_keyboard: true,
          is_persistent: true
        }
      };
      await callApi('sendMessage', sendPayload);
      return;
    }

    // В группе — реагируем на команды /forma, /start или слово "форма"
    const lower = text.toLowerCase();
    const isCommand = lower.startsWith('/forma') || 
                      lower.startsWith('/start') || 
                      lower === 'форма' || 
                      lower === '🏀 форма' || 
                      lower.includes('форма');
    if (!isCommand) return;

    const sendPayload = {
      chat_id: chatId,
      text: '🏀 <b>Учёт формы команды</b>\n\nНажмите кнопку ниже, чтобы открыть интерактивный список комплектов:',
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: '🏀 Открыть форму команды',
              url: TG_APP_URL
            }
          ]
        ]
      }
    };
    if (threadId) {
      sendPayload.message_thread_id = threadId;
    }
    await callApi('sendMessage', sendPayload);
  } catch (err) {
    console.error('[BOT] handleUpdate error:', err);
  }
}

async function poll() {
  console.log('[BOT] Polling started...');
  while (true) {
    try {
      const res = await callApi('getUpdates', {
        offset: offset,
        limit: 20,
        timeout: 10,
        allowed_updates: ['message']
      });

      if (res.ok && Array.isArray(res.result)) {
        for (const update of res.result) {
          offset = update.update_id + 1;
          await handleUpdate(update);
        }
      } else {
        await new Promise(r => setTimeout(r, 2000));
      }
    } catch (err) {
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

poll();

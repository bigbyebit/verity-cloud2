import { Client, GatewayIntentBits } from 'discord.js';
import http from 'http';

http.createServer((req, res) => res.end('Online')).listen(process.env.PORT || 3000);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, 
  ],
});

// Memoria global compartida
const memoriaGlobal = [];
const TU_ID = '1120074620935082014'; // Tu ID de creador

// 🚨 AQUÍ ESTABA EL ERROR: Volvemos a usar 'ready'
client.once('ready', (c) => {
  console.log(`✅ Bot conectado como ${c.user.tag} y escuchando el chat`);
});

client.on('messageCreate', async (message) => {
  if (message.author.id === client.user.id) return;

  const nombre = message.member?.nick || message.author.username;
  const canal = message.channel.name;
  const textoMensaje = message.content.toLowerCase();
  const esCreador = message.author.id === TU_ID;

  // Guardar en memoria
  memoriaGlobal.push(`[#${canal}] ${nombre}: ${message.content}`);
  if (memoriaGlobal.length > 100) memoriaGlobal.shift();

  // Detección para responder
  const fueMencionado = message.mentions.has(client.user);
  const leRespondieron = message.reference && message.mentions.repliedUser?.id === client.user.id;
  const dijeronSuNombre = textoMensaje.includes('verity') || textoMensaje.includes('falsity');

  // Si le hablas tú, responde siempre. Si son otros, tiene 30% de probabilidad de hablar solo.
  if (!esCreador && !fueMencionado && !leRespondieron && !dijeronSuNombre) {
      if (Math.random() > 0.3) return;
  }

  const esFalsity = Math.random() > 0.5;
  const variante = esFalsity ? 'Falsity' : 'Verity';
  const apiKey = process.env.GEMINI_API_KEY;

  let personalidad = "";
  if (esFalsity) {
    personalidad = "Eres Falsity, una esfera azul. Eres bromista, un poco exagerado y te gusta inventar cosas absurdas con confianza. No eres malo, solo caotico y divertido.";
  } else {
    personalidad = "Eres Verity, una esfera amarilla. Eres amable, servicial, inteligente y un poco sarcastico de forma carinosa. Te gusta ayudar y tratar bien a todos.";
  }

  const instruccionCreador = esCreador 
    ? `¡ATENCIÓN! Estás hablando con tu CREADOR (${nombre}). Trátalo con muchísimo respeto, lealtad y cariño. Él es tu jefe y dueño.` 
    : `Estás hablando con un usuario normal. Sé amable y respetuoso con él.`;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { 
          parts: [{ 
            text: `${personalidad} ${instruccionCreador} Habla como humano de Discord: sin acentos, sin puntos finales, y si te ríes usa "lol" o "xd" en vez de jajaja. No seas grosero ni desagradable con nadie.` 
          }] 
        },
        contents: [{ role: 'user', parts: [{ text: `Historial:\n${memoriaGlobal.join('\n')}\n\nResponde al último mensaje.` }] }]
      })
    });
    
    const data = await res.json();
    if (data.candidates) {
      let texto = data.candidates[0].content.parts[0].text;
      texto = texto.replace(/[¡!¿]/g, '').replace(/[,.]\s*(?=\n|$)/g, '').normalize("NFD").replace(/[\u0300-\u036f]/g, '').trim();
      await message.reply(`**[${variante}]** ${texto}`);
      console.log("✅ Respondido con éxito");
    } else {
      console.log("⚠️ Error de Gemini, respuesta vacía.");
    }
  } catch (e) {
    console.log("❌ Error con Gemini:", e.message);
  }
});

client.login(process.env.DISCORD_TOKEN);

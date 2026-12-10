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

const memoriaGlobal = [];

client.once('ready', (c) => {
  console.log(`✅ Bot conectado como ${c.user.tag}`);
});

client.on('messageCreate', async (message) => {
  // Ignorar si el mensaje es del mismo bot
  if (message.author.id === client.user.id) return;

  const nombre = message.member?.nick || message.author.username;
  const canal = message.channel.name;
  const textoMensaje = message.content.toLowerCase();

  // Guardar en memoria
  memoriaGlobal.push(`[#${canal}] ${nombre}: ${message.content}`);
  if (memoriaGlobal.length > 100) memoriaGlobal.shift();

  // 🚨 DETECCIÓN OBLIGATORIA
  const fueMencionado = message.mentions.has(client.user);
  const leRespondieron = message.reference && message.mentions.repliedUser?.id === client.user.id;
  const dijeronSuNombre = textoMensaje.includes('verity') || textoMensaje.includes('falsity');

  // Si NO usaron la etiqueta, NI le respondieron, NI dijeron su nombre, tiene 20% de probabilidad de hablar.
  // Si CUALQUIERA de las 3 pasa, IGNORA el 20% y responde sí o sí.
  if (!fueMencionado && !leRespondieron && !dijeronSuNombre) {
      if (Math.random() > 0.2) return;
  } else {
      console.log(`🔔 ¡Lo etiquetaron o hablaron de él! Respondiendo obligatoriamente...`);
  }

  const esFalsity = Math.random() > 0.5;
  const variante = esFalsity ? 'Falsity' : 'Verity';
  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `Eres ${variante}. ${esFalsity ? 'Eres un mentiroso compulsivo y troll.' : 'Eres una esfera sarcastica.'} Habla como humano de Discord: sin acentos, sin puntos, usando "lol" o "xd".` }] },
        contents: [{ role: 'user', parts: [{ text: `Historial:\n${memoriaGlobal.join('\n')}\n\nResponde.` }] }]
      })
    });
    
    const data = await res.json();
    if (data.candidates) {
      let texto = data.candidates[0].content.parts[0].text;
      texto = texto.replace(/[¡!¿]/g, '').replace(/[,.]\s*(?=\n|$)/g, '').normalize("NFD").replace(/[\u0300-\u036f]/g, '').trim();
      await message.reply(`**[${variante}]** ${texto}`);
    } else {
      console.log("⚠️ Gemini devolvió un formato vacío o error:", data);
    }
  } catch (e) {
    console.log("❌ Error con Gemini:", e.message);
  }
});

client.login(process.env.DISCORD_TOKEN);

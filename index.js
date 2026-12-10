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

// MEMORIA GLOBAL (Guarda todo el servidor)
const memoriaGlobal = [];

client.once('ready', (c) => console.log(`✅ Bot conectado como ${c.user.tag}`));

client.on('messageCreate', async (message) => {
  // Ignorar mensajes del propio bot
  if (message.author.id === client.user.id) return;

  const nombre = message.member?.nick || message.author.username;
  const canal = message.channel.name;
  
  // Guarda el mensaje en la memoria global
  memoriaGlobal.push(`[#${canal}] ${nombre}: ${message.content}`);
  if (memoriaGlobal.length > 100) memoriaGlobal.shift();

  // LÓGICA DE RESPUESTA OBLIGATORIA:
  const fueMencionado = message.mentions.has(client.user);
  const leRespondieron = message.reference && message.mentions.repliedUser?.id === client.user.id;

  // Si NO lo mencionaron NI le respondieron, tiene un 20% de probabilidad de hablar por su cuenta
  if (!fueMencionado && !leRespondieron && Math.random() > 0.2) return;

  // Si llega aquí, significa que lo etiquetaste o le respondiste. ¡Contestará sí o sí!
  const esFalsity = Math.random() > 0.5;
  const variante = esFalsity ? 'Falsity' : 'Verity';
  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `Eres ${variante}. ${esFalsity ? 'Eres un mentiroso compulsivo y troll.' : 'Eres una esfera sarcastica.'} Tienes memoria de todo el servidor. Habla como humano de Discord: sin acentos, sin puntos, usando "lol" o "xd".` }] },
        contents: [{ role: 'user', parts: [{ text: `Historial del servidor:\n${memoriaGlobal.join('\n')}\n\nResponde al último mensaje.` }] }]
      })
    });
    
    const data = await res.json();
    if (data.candidates) {
      let texto = data.candidates[0].content.parts[0].text;
      texto = texto.replace(/[¡!¿]/g, '').replace(/[,.]\s*(?=\n|$)/g, '').normalize("NFD").replace(/[\u0300-\u036f]/g, '').trim();
      
      await message.reply(`**[${variante}]** ${texto}`);
    }
  } catch (e) {
    console.log("Error:", e.message);
  }
});

client.login(process.env.DISCORD_TOKEN);

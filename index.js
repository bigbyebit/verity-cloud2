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

const memoria = {};

client.once('ready', (c) => console.log(`✅ Bot conectado como ${c.user.tag}`));

client.on('messageCreate', async (message) => {
  if (message.author.id === client.user.id) return;

  const channelId = message.channel.id;
  if (!memoria[channelId]) memoria[channelId] = [];
  
  const nombre = message.member?.nick || message.author.username;
  memoria[channelId].push(`${nombre}: ${message.content}`);
  if (memoria[channelId].length > 15) memoria[channelId].shift();

  if (Math.random() > 0.4) return;

  const esFalsity = Math.random() > 0.5;
  const variante = esFalsity ? 'Falsity' : 'Verity';
  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `Eres ${variante}. ${esFalsity ? 'Eres un mentiroso compulsivo y troll.' : 'Eres una esfera sarcastica.'} Habla como humano de Discord: sin acentos, sin puntos, usando "lol" o "xd".` }] },
        contents: [{ role: 'user', parts: [{ text: `Historial:\n${memoria[channelId].join('\n')}\n\nResponde.` }] }]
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

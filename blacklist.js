// Import required modules
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const fs = require('fs');
const http = require('http');

// Load environment variables (on Replit, use Secrets for DISCORD_TOKEN and CLIENT_ID)
const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID; // Optional: If testing in one server, set this; otherwise, remove guild-specific registration

// Blacklist storage file
const BLACKLIST_FILE = 'blacklist.json';

// Load blacklist from file or initialize empty array
let blacklist = [];
if (fs.existsSync(BLACKLIST_FILE)) {
  blacklist = JSON.parse(fs.readFileSync(BLACKLIST_FILE, 'utf8'));
}

// Create Discord client with necessary intents
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Register slash commands when bot is ready
client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);

  const commands = [
    new SlashCommandBuilder()
      .setName('blacklist')
      .setDescription('Add a keyword or link to the blacklist')
      .addStringOption(option =>
        option.setName('item')
          .setDescription('The keyword or link to blacklist')
          .setRequired(true)
      )
  ].map(command => command.toJSON());

  const rest = new REST({ version: '10' }).setToken(TOKEN);

  try {
    console.log('Started refreshing application (/) commands.');

    // Register globally (for all servers) or per guild
    if (GUILD_ID) {
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
      console.log(`Successfully reloaded application (/) commands for guild ${GUILD_ID}.`);
    } else {
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
      console.log('Successfully reloaded application (/) commands globally.');
    }
  } catch (error) {
    console.error(error);
  }
});

// Handle slash command interactions
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'blacklist') {
    const item = interaction.options.getString('item');
    if (!blacklist.includes(item)) {
      blacklist.push(item);
      fs.writeFileSync(BLACKLIST_FILE, JSON.stringify(blacklist, null, 2));
      await interaction.reply(`Added "${item}" to the blacklist.`);
    } else {
      await interaction.reply(`"${item}" is already in the blacklist.`);
    }
  }
});

// Handle message creation and check against blacklist
client.on('messageCreate', async message => {
  if (message.author.bot) return; // Ignore bot messages

  for (const item of blacklist) {
    if (message.content.toLowerCase().includes(item.toLowerCase())) {
      try {
        await message.delete();
        console.log(`Deleted message from ${message.author.tag} containing blacklisted item: ${item}`);
      } catch (error) {
        console.error('Failed to delete message:', error);
      }
      break; // Stop checking after first match
    }
  }
});

// Login to Discord
client.login(TOKEN);

// To keep the bot running 24/7 on Replit, create a simple HTTP server
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot is alive!');
}).listen(3000, () => {
  console.log('HTTP server running on port 3000');
});

# 🍪 Cookie Barrel Bot

A fun Discord bot built with discord.js and TypeScript that responds to various commands and messages.

## Features

- **Commands**: `!ping`, `!hello`, `!cookie`, `!help`
- **Environment Configuration**: Secure token management via .env file
- **TypeScript Support**: Type-safe development
- **Customizable Status**: Set custom bot activity status

## Setup

### 1. Prerequisites

- Node.js (v16 or higher)
- A Discord application with bot token
- A Discord server to test the bot

### 2. Discord Bot Setup

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Go to "Bot" section and create a bot
4. Copy the **Bot Token** (keep it secret!)
5. **Important**: In the "Bot" section, enable the **"Message Content Intent"** under "Privileged Gateway Intents"
6. Enable the following bot permissions:
   - Send Messages
   - Use Slash Commands
   - Read Message History
   - Mention Everyone (if you want the bot to work with mentions)

### 3. Installation

```bash
# Install dependencies
npm install
```

### 4. Configuration

1. Copy and update the `.env` file with your bot token:
```env
DISCORD_TOKEN=your_actual_bot_token_here
BOT_PREFIX=!
ENABLE_MESSAGE_CONTENT=false
BOT_STATUS=Cookie Barrel Bot Online
```

2. **Important Configuration Options:**
   - `DISCORD_TOKEN`: Your Discord bot token (required)
   - `BOT_PREFIX`: Prefix for commands like `!ping` (default: `!`)
   - `ENABLE_MESSAGE_CONTENT`: Set to `true` to enable prefix commands, `false` for mention-only mode
   - `BOT_STATUS`: Custom status message shown in Discord

3. Replace `your_actual_bot_token_here` with your Discord bot token.

**Note:** If you enabled "Message Content Intent" in Discord Developer Portal, set `ENABLE_MESSAGE_CONTENT=true` to use prefix commands like `!ping`. Otherwise, the bot will only respond to mentions.

### 5. Running the Bot

```bash
# Development mode (with auto-restart on changes)
npm run dev

# Production mode
npm start

# Build for production
npm run build
```

## Commands

The bot supports two modes of interaction:

### Mode 1: Prefix Commands (requires Message Content Intent)
If you enabled Message Content Intent in Discord Developer Portal and set `ENABLE_MESSAGE_CONTENT=true`:

| Command | Description | Example |
|---------|-------------|---------|
| `!ping` | Check if bot is responsive | `!ping` → `🏓 Pong!` |
| `!hello` | Greet the bot | `!hello` → `👋 Hello, username!` |
| `!cookie` | Get a random cookie | `!cookie` → `🍪 Here's a fresh cookie!` |
| `!help` | Show available commands | `!help` → Shows command list |

### Mode 2: Mention-Based Commands (works without special permissions)
If Message Content Intent is not enabled (default mode):

| Command | Description | Example |
|---------|-------------|---------|
| `@bot help` | Show help message | `@CookieBarrelBot help` |
| `@bot cookie` | Get a random cookie | `@CookieBarrelBot cookie` |
| `@bot hello` | Greet the bot | `@CookieBarrelBot hello` |
| `@bot ping` | Check if bot is responsive | `@CookieBarrelBot ping` |

## Project Structure

```
cookie-barrel-bot/
├── index.ts          # Main bot file
├── .env              # Environment variables (create this)
├── .gitignore        # Git ignore rules
├── package.json      # Dependencies and scripts
├── tsconfig.json     # TypeScript configuration
└── README.md         # This file
```

## Customization

### Adding New Commands

Add new command cases in the `Events.MessageCreate` handler in `index.ts`:

```typescript
case 'newcommand':
    await message.reply('New command response!');
    break;
```

### Changing Bot Prefix

Update the `BOT_PREFIX` in your `.env` file:
```env
BOT_PREFIX=?
```

### Custom Status

Update the `BOT_STATUS` in your `.env` file:
```env
BOT_STATUS=My Custom Bot Status
```

## Troubleshooting

### Bot doesn't respond to commands
1. Check if the bot is online (green indicator in Discord)
2. Verify the bot has permissions to read/send messages
3. Make sure the token in `.env` is correct
4. Check console for error messages

### "Used disallowed intents" error
This error occurs when Message Content Intent is not enabled:

1. **Enable Message Content Intent** in Discord Developer Portal:
   - Go to your bot's settings
   - Navigate to "Bot" section
   - Under "Privileged Gateway Intents", enable "Message Content Intent"

2. **Update your .env file**:
   ```env
   ENABLE_MESSAGE_CONTENT=true
   ```

3. **Alternative**: Use mention-based commands without enabling the intent:
   - Mention the bot: `@YourBotName help`
   - This works without special permissions

### "Missing Permissions" error
- Make sure the bot has "Send Messages" permission
- Check if the bot is added to your server
- Verify the bot's role has necessary permissions

### TypeScript errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## License

ISC License - Feel free to use this as a starting point for your own Discord bot!

## Support

If you need help, check the [discord.js documentation](https://discord.js.org/) or create an issue in this repository.

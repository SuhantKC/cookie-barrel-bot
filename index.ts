import { Client, GatewayIntentBits, Events, ActivityType } from 'discord.js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables
dotenv.config();

// Configure intents - MessageContent requires special permission in Discord Developer Portal
const baseIntents = [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
];

// Add MessageContent intent if available (requires special permission)
const intents = process.env.ENABLE_MESSAGE_CONTENT === 'true'
    ? [...baseIntents, GatewayIntentBits.MessageContent]
    : baseIntents;

if (process.env.ENABLE_MESSAGE_CONTENT === 'true') {
    console.log('✅ MessageContent intent enabled');
} else {
    console.log('⚠️ MessageContent intent not enabled - add ENABLE_MESSAGE_CONTENT=true to .env to use prefix commands');
    console.log('🤖 Bot will only respond to mentions and slash commands');
}

const client = new Client({
    intents: intents,
});

const BOT_PREFIX = process.env.BOT_PREFIX || '!';
const BOT_STATUS = process.env.BOT_STATUS || 'Food Ordering Bot Online';

// Order storage
const ORDERS_FILE = path.join(__dirname, 'orders.json');

// Order interface
interface Order {
    id: string;
    customerName: string;
    email: string;
    productId: string;
    timestamp: string;
    discordUserId: string;
    discordUsername: string;
}

// Sample menu items (you can expand this)
const MENU_ITEMS: { [key: string]: { name: string; price: number; description: string } } = {
    'P001': { name: 'Margherita Pizza', price: 12.99, description: 'Classic tomato, mozzarella, and basil' },
    'P002': { name: 'Pepperoni Pizza', price: 15.99, description: 'Pepperoni with mozzarella cheese' },
    'B001': { name: 'Cheeseburger', price: 9.99, description: 'Beef patty with cheese, lettuce, tomato' },
    'B002': { name: 'Chicken Burger', price: 10.99, description: 'Grilled chicken with lettuce and mayo' },
    'D001': { name: 'Coke', price: 2.99, description: 'Classic Coca-Cola' },
    'D002': { name: 'Orange Juice', price: 3.99, description: 'Fresh orange juice' },
};

// Storage functions
function loadOrders(): Order[] {
    try {
        if (fs.existsSync(ORDERS_FILE)) {
            const data = fs.readFileSync(ORDERS_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error loading orders:', error);
    }
    return [];
}

function saveOrders(orders: Order[]): void {
    try {
        fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
    } catch (error) {
        console.error('Error saving orders:', error);
    }
}

function generateOrderId(): string {
    return 'ORD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
}

// User state management for multi-step ordering
const userOrderState: { [userId: string]: Partial<Order> } = {};

// Bot ready event
client.once(Events.ClientReady, (readyClient) => {
    console.log(`✅ Bot is ready! Logged in as ${readyClient.user.tag}`);
    console.log(`🤖 Bot status: ${BOT_STATUS}`);

    // Set bot status
    readyClient.user.setActivity(BOT_STATUS, { type: ActivityType.Playing });
});

// Message event - handle commands and messages
client.on(Events.MessageCreate, async (message) => {
    // Ignore messages from bots (including this bot)
    if (message.author.bot) return;

    const hasMessageContent = process.env.ENABLE_MESSAGE_CONTENT === 'true';
    const isMentioned = message.mentions.has(client.user!);

    // Handle prefix commands (only if MessageContent is enabled)
    if (hasMessageContent && message.content.startsWith(BOT_PREFIX)) {
        const args = message.content.slice(BOT_PREFIX.length).trim().split(/ +/);
        const command = args.shift()?.toLowerCase();

        // Handle different commands
        switch (command) {
            case 'ping':
                await message.reply('🏓 Pong!');
                break;

            case 'hello':
            case 'hi':
                await message.reply(`👋 Hello, ${message.author.username}! Welcome to our Food Ordering Bot!`);
                break;

            case 'menu':
                let menuMessage = '🍽️ **Our Menu:**\n\n';
                for (const [id, item] of Object.entries(MENU_ITEMS)) {
                    menuMessage += `**${id}** - ${item.name} - $${item.price}\n${item.description}\n\n`;
                }
                menuMessage += 'Use `!order` to start placing an order!';
                await message.reply(menuMessage);
                break;

            case 'order':
                // Start the ordering process
                userOrderState[message.author.id] = {
                    discordUserId: message.author.id,
                    discordUsername: message.author.username
                };
                await message.reply(`🛒 **Starting your order!**\n\nFirst, please provide your **full name**:`);
                break;

            case 'orders':
                // Show user's orders
                const userOrders = loadOrders().filter(order => order.discordUserId === message.author.id);
                if (userOrders.length === 0) {
                    await message.reply('📝 You have no orders yet. Use `!order` to place your first order!');
                } else {
                    let ordersMessage = '📋 **Your Orders:**\n\n';
                    userOrders.forEach(order => {
                        const item = MENU_ITEMS[order.productId];
                        ordersMessage += `**${order.id}**\n`;
                        ordersMessage += `Item: ${item?.name || order.productId}\n`;
                        ordersMessage += `Date: ${new Date(order.timestamp).toLocaleDateString()}\n\n`;
                    });
                    await message.reply(ordersMessage);
                }
                break;

            case 'help':
                const helpMessage = `
🍽️ **Food Ordering Bot Commands:**
\`!menu\` - View our food menu
\`!order\` - Start placing an order
\`!orders\` - View your order history
\`!ping\` - Check if the bot is alive
\`!hello\` - Say hello to the bot
\`!help\` - Show this help message

🤖 Bot is currently: ${BOT_STATUS}
                `.trim();
                await message.reply(helpMessage);
                break;

            default:
                await message.reply(`❓ Unknown command. Use \`!help\` to see available commands.`);
        }
    }
    // Handle ordering flow (when user is in the middle of placing an order)
    else if (hasMessageContent && userOrderState[message.author.id]) {
        const currentOrder = userOrderState[message.author.id];
        
        if (!currentOrder.customerName) {
            // Step 1: Collect name
            currentOrder.customerName = message.content.trim();
            await message.reply(`✅ Name saved: **${currentOrder.customerName}**\n\nNow, please provide your **email address**:`);
        } else if (!currentOrder.email) {
            // Step 2: Collect email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(message.content.trim())) {
                await message.reply('❌ Please provide a valid email address:');
                return;
            }
            currentOrder.email = message.content.trim();
            await message.reply(`✅ Email saved: **${currentOrder.email}**\n\nNow, please provide the **Product ID** from our menu (use \`!menu\` to see options):`);
        } else if (!currentOrder.productId) {
            // Step 3: Collect product ID
            const productId = message.content.trim().toUpperCase();
            if (!MENU_ITEMS[productId]) {
                await message.reply(`❌ Invalid Product ID: **${productId}**\n\nPlease use \`!menu\` to see valid product IDs:`);
                return;
            }
            currentOrder.productId = productId;
            
            // Complete the order
            const order: Order = {
                id: generateOrderId(),
                customerName: currentOrder.customerName!,
                email: currentOrder.email!,
                productId: currentOrder.productId!,
                timestamp: new Date().toISOString(),
                discordUserId: currentOrder.discordUserId!,
                discordUsername: currentOrder.discordUsername!
            };
            
            // Save order
            const orders = loadOrders();
            orders.push(order);
            saveOrders(orders);
            
            // Clear user state
            delete userOrderState[message.author.id];
            
            // Send confirmation
            const item = MENU_ITEMS[productId];
            const confirmationMessage = `
🎉 **Order Confirmed!**

**Order ID:** ${order.id}
**Customer:** ${order.customerName}
**Email:** ${order.email}
**Item:** ${item.name} - $${item.price}
**Date:** ${new Date(order.timestamp).toLocaleString()}

Thank you for your order! We'll process it shortly.
            `.trim();
            
            await message.reply(confirmationMessage);
        }
    }
    // Handle mentions (works without MessageContent intent)
    else if (isMentioned) {
        const mentionText = message.content.replace(/<@!?\d+>/g, '').trim();

        if (!hasMessageContent) {
            // Without MessageContent, we can only respond to basic mentions
            if (!mentionText || mentionText.toLowerCase() === 'help') {
                const helpMessage = `
🍽️ **Food Ordering Bot** - Mention me for help!

**Available interactions:**
• Mention me with "help" for this message
• Mention me with "menu" to see our food menu
• Say "hello" after mentioning me

**Note:** To use full ordering features like \`!order\`, enable Message Content intent in Discord Developer Portal.
                `.trim();
                await message.reply(helpMessage);
            } else if (mentionText.toLowerCase().includes('menu')) {
                let menuMessage = '🍽️ **Our Menu:**\n\n';
                for (const [id, item] of Object.entries(MENU_ITEMS)) {
                    menuMessage += `**${id}** - ${item.name} - $${item.price}\n${item.description}\n\n`;
                }
                menuMessage += 'Enable Message Content intent to place orders!';
                await message.reply(menuMessage);
            } else if (mentionText.toLowerCase().includes('hello') || mentionText.toLowerCase().includes('hi')) {
                await message.reply(`👋 Hello, ${message.author.username}! Welcome to our Food Ordering Bot!`);
            } else if (mentionText.toLowerCase().includes('ping')) {
                await message.reply('🏓 Pong! (Mention-based)');
            } else {
                await message.reply(`🍽️ I'm here! Try mentioning me with "help" or "menu" to see what I can do.`);
            }
        } else {
            // With MessageContent, handle more complex mention commands
            const lowerMentionText = mentionText.toLowerCase().trim();
            
            if (lowerMentionText === 'menu' || lowerMentionText.includes('menu')) {
                let menuMessage = '🍽️ **Our Menu:**\n\n';
                for (const [id, item] of Object.entries(MENU_ITEMS)) {
                    menuMessage += `**${id}** - ${item.name} - $${item.price}\n${item.description}\n\n`;
                }
                menuMessage += 'Use `!order` to start placing an order!';
                await message.reply(menuMessage);
            } else if (lowerMentionText === 'order') {
                await message.reply(`🛒 **To start ordering, please use:** \`!order\`\n\nMention commands are limited. For full ordering functionality, use prefix commands starting with \`!\``);
            } else if (lowerMentionText === 'orders') {
                await message.reply(`📋 **To view your orders, please use:** \`!orders\`\n\nMention commands are limited. For full functionality, use prefix commands starting with \`!\``);
            } else if (lowerMentionText === 'help') {
                const helpMessage = `
🍽️ **Food Ordering Bot Commands:**

**Prefix Commands (recommended):**
\`!menu\` - View our food menu
\`!order\` - Start placing an order
\`!orders\` - View your order history
\`!ping\` - Check if the bot is alive
\`!help\` - Show this help message

**Mention Commands (limited):**
\`@Cookie Barrel menu\` - View menu
\`@Cookie Barrel help\` - Show this help

🤖 Bot is currently: ${BOT_STATUS}
                `.trim();
                await message.reply(helpMessage);
            } else if (lowerMentionText === 'ping' || lowerMentionText.includes('ping')) {
                await message.reply('🏓 Pong! (Mention-based)');
            } else {
                await message.reply(`🍽️ Thanks for mentioning me! Try \`!help\` for commands or \`!menu\` to see our food options.\n\n**Tip:** Use \`!\` prefix commands for full functionality (like \`!order\`)`);
            }
        }
    }
});

// Error handling
client.on(Events.Error, (error) => {
    console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled promise rejection:', error);
});

// Login to Discord
if (!process.env.DISCORD_TOKEN) {
    console.error('❌ DISCORD_TOKEN is not set!');
    console.log('Please add your Discord bot token to the .env file.');
    console.log('Get your token from: https://discord.com/developers/applications');
    process.exit(1);
}

if (process.env.DISCORD_TOKEN.includes('your_discord_bot_token_here')) {
    console.error('❌ DISCORD_TOKEN contains placeholder text!');
    console.log('Please remove "your_discord_bot_token_here" from your token in the .env file.');
    console.log('Your token should look like: MTQyMTc5NDA4ODAyMTI2NjQ2Mw.GvHX4D...');
    process.exit(1);
}

console.log('🔐 Attempting to log in to Discord...');
client.login(process.env.DISCORD_TOKEN)
    .then(() => {
        console.log('✅ Successfully connected to Discord!');
    })
    .catch((error) => {
        console.error('❌ Failed to log in to Discord:', error.message);
        console.log('Please check your DISCORD_TOKEN in the .env file.');
        console.log('Make sure you have enabled the correct intents in Discord Developer Portal.');
        process.exit(1);
    });


import path = require('path');

import { REST, Routes, SlashCommandBuilder} from "discord.js"

import { Client, Events, GatewayIntentBits } from "discord.js"


import enviornment = require("dotenv");


//DISCORD

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });



//DISCORD

const botID = "1345091131368673281";
const guildID = "1418011325010940086";
const token = process.env.TOKEN;

const rest = new REST().setToken(token);

const commands = [
    {
        name: "ping-dev",
        description: "mentions the developer.",
    },
    new SlashCommandBuilder()
        .setName("create-bracket")
        .setDescription("Creates a bracket")
        .addStringOption(
            option => 
            option.setName("title")
            .setDescription("The title of the bracket")
            .setRequired(true)
        )
]

const registerCommands = async () => {
    try {
        console.log("Started refreshing application (/) commands.");

        await rest.put(
            Routes.applicationGuildCommands(botID, guildID),
            { body: commands },
        );

        console.log("Successfully reloaded application (/) commands.");
    } catch (error) {
        console.error(error);
    }
}

registerCommands();

const bot = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ],
});

bot.on("ready", () => {
    console.log("Bot is ready.");
});

bot.on("interactionCreate", async (interaction) => {
    if (!interaction.isCommand()) return;

    const { commandName } = interaction;

    switch (commandName) {
        
    }
});
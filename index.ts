import path = require("path");

import { REST, Routes, SlashCommandBuilder } from "discord.js";

import { Client, Events, GatewayIntentBits } from "discord.js";

import enviornment = require("dotenv");
enviornment.config();

import {
  getQuestionSets,
  setCurrentQuestionSet,
  getCurrentQuestionSet,
  getQuestionsForSet,
  startQuizSession,
  getQuizSession,
  endQuizSession,
  advanceQuizSession,
} from "./db";

//DISCORD

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

console.log(getQuestionSets());

//DISCORD

const botID = "1418010261205549131";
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
    .addStringOption((option) =>
      option
        .setName("title")
        .setDescription("The title of the bracket")
        .setRequired(true)
    ),
];

const registerCommands = async () => {
  try {
    console.log("Started refreshing application (/) commands.");

    await rest.put(Routes.applicationGuildCommands(botID, guildID), {
      body: commands,
    });

    console.log("Successfully reloaded application (/) commands.");
  } catch (error) {
    console.error(error);
  }
};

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
    case "questionset": {
      // Show available question sets and allow switching
      const sets = await getQuestionSets(); // [{id, name, description}]
      let response = "Available Question Sets:\n";
      for (const set of sets) {
        response += `ID: ${set.id} | Name: ${set.name} | \n ${set.description}\n`;
      }
      response += "\nTo switch, use: /questionset set_id:<id>";

      // If user provided set_id, switch
      let setId: number | null = null;
      const setIdOption =
        interaction.options.get && interaction.options.get("set_id");
      if (setIdOption && typeof setIdOption.value === "number") {
        setId = setIdOption.value;
      }
      if (setId) {
        // Placeholder function to set current set
        await setCurrentQuestionSet(interaction.user.id, setId);
        response += `\nSwitched to set ${setId}.`;
      }
      await interaction.reply(response);
      break;
    }
    case "quiz": {
      // Start quiz for current set
      const setId = await getCurrentQuestionSet(interaction.user.id); // Placeholder
      if (!setId) {
        await interaction.reply(
          "No question set selected. Use /questionset to select one."
        );
        break;
      }
      const questions = await getQuestionsForSet(setId); // [{id, question_text, answer_text, image_url}]
      if (!questions || questions.length === 0) {
        await interaction.reply("No questions found in this set.");
        break;
      }
      // Start quiz session (store state, e.g. in memory or db)
      await startQuizSession(interaction.user.id, setId, questions);
      const first = questions[0];
      await interaction.reply({
        content: `Question 1: ${first.question_text}\nImage: ${first.image_url}\n(Type your answer or STOP to end)`,
      });
      break;
    }
  }
});

// Listen for message responses to quiz
bot.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  // Check if user is in a quiz session
  const session = await getQuizSession(message.author.id); // Placeholder
  if (!session) return;
  const { questions, currentIndex } = session;
  const current = questions[currentIndex];
  if (!current) {
    await endQuizSession(message.author.id);
    await message.reply("Quiz finished!");
    return;
  }
  const userAnswer = message.content.trim();
  if (userAnswer.toLowerCase() === "stop") {
    await endQuizSession(message.author.id);
    await message.reply("Quiz stopped.");
    return;
  }
  if (userAnswer.toLowerCase() === current.answer_text.toLowerCase()) {
    // Correct answer
    await message.reply("Correct!");
    // Move to next question
    await advanceQuizSession(message.author.id);
    const nextSession = await getQuizSession(message.author.id);
    const next = nextSession?.questions[nextSession.currentIndex];
    if (next) {
      await message.reply(
        `Question ${nextSession.currentIndex + 1}: ${
          next.question_text
        }\nImage: ${next.image_url}\n(Type your answer or STOP to end)`
      );
    } else {
      await endQuizSession(message.author.id);
      await message.reply("Quiz finished!");
    }
  } else {
    // Incorrect answer
    await message.reply("Incorrect. Try again or type STOP to end.");
  }
});

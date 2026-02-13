#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  getLists,
  getReminders,
  createReminder,
  updateReminder,
  completeReminder,
  deleteReminder,
  searchReminders,
} from "./reminders.js";

const server = new McpServer({
  name: "apple-reminders",
  version: "1.0.0",
});

// --- List Reminder Lists ---

server.tool(
  "list_reminder_lists",
  "Get all Apple Reminders lists",
  async () => {
    try {
      const lists = await getLists();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(lists, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error) }],
        isError: true,
      };
    }
  }
);

// --- Get Reminders from a List ---

server.tool(
  "get_reminders",
  "Get reminders from a specific Apple Reminders list",
  {
    listId: z.string().describe("The ID of the reminder list"),
    showCompleted: z
      .boolean()
      .optional()
      .default(false)
      .describe("Include completed reminders (default: false)"),
  },
  async ({ listId, showCompleted }) => {
    try {
      const reminders = await getReminders(listId, showCompleted);
      return {
        content: [
          {
            type: "text",
            text:
              reminders.length === 0
                ? "No reminders found in this list."
                : JSON.stringify(reminders, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error) }],
        isError: true,
      };
    }
  }
);

// --- Create a Reminder ---

server.tool(
  "create_reminder",
  "Create a new reminder in an Apple Reminders list",
  {
    listId: z.string().describe("The ID of the list to add the reminder to"),
    name: z.string().describe("Title of the reminder"),
    body: z.string().optional().describe("Notes/description for the reminder"),
    dueDate: z
      .string()
      .optional()
      .describe("Due date as ISO 8601 string (e.g. 2026-02-15T15:00:00Z)"),
    priority: z
      .number()
      .optional()
      .describe("Priority: 0=none, 1=high, 5=medium, 9=low"),
    remindMeDate: z
      .string()
      .optional()
      .describe(
        "Alert date as ISO 8601 string — when to fire the notification"
      ),
  },
  async ({ listId, name, body, dueDate, priority, remindMeDate }) => {
    try {
      const data: Record<string, unknown> = { name };
      if (body !== undefined) data.body = body;
      if (dueDate !== undefined) data.dueDate = dueDate;
      if (priority !== undefined) data.priority = priority;
      if (remindMeDate !== undefined) data.remindMeDate = remindMeDate;

      const reminder = await createReminder(listId, data as any);
      return {
        content: [
          {
            type: "text",
            text: `Created reminder: "${reminder.name}"\n${JSON.stringify(reminder, null, 2)}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error) }],
        isError: true,
      };
    }
  }
);

// --- Update a Reminder ---

server.tool(
  "update_reminder",
  "Update an existing Apple Reminder's properties",
  {
    id: z.string().describe("The ID of the reminder to update"),
    name: z.string().optional().describe("New title"),
    body: z.string().optional().describe("New notes/description"),
    dueDate: z.string().optional().describe("New due date (ISO 8601)"),
    priority: z
      .number()
      .optional()
      .describe("New priority: 0=none, 1=high, 5=medium, 9=low"),
    remindMeDate: z.string().optional().describe("New alert date (ISO 8601)"),
  },
  async ({ id, name, body, dueDate, priority, remindMeDate }) => {
    try {
      const data: Record<string, unknown> = {};
      if (name !== undefined) data.name = name;
      if (body !== undefined) data.body = body;
      if (dueDate !== undefined) data.dueDate = dueDate;
      if (priority !== undefined) data.priority = priority;
      if (remindMeDate !== undefined) data.remindMeDate = remindMeDate;

      if (Object.keys(data).length === 0) {
        return {
          content: [
            { type: "text", text: "No fields provided to update." },
          ],
          isError: true,
        };
      }

      const reminder = await updateReminder(id, data as any);
      return {
        content: [
          {
            type: "text",
            text: `Updated reminder: "${reminder.name}"\n${JSON.stringify(reminder, null, 2)}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error) }],
        isError: true,
      };
    }
  }
);

// --- Complete / Uncomplete a Reminder ---

server.tool(
  "complete_reminder",
  "Mark an Apple Reminder as completed or uncompleted",
  {
    id: z.string().describe("The ID of the reminder"),
    completed: z
      .boolean()
      .optional()
      .default(true)
      .describe("true to complete, false to uncomplete (default: true)"),
  },
  async ({ id, completed }) => {
    try {
      const reminder = await completeReminder(id, completed);
      const status = reminder.completed ? "completed" : "uncompleted";
      return {
        content: [
          {
            type: "text",
            text: `Marked "${reminder.name}" as ${status}.`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error) }],
        isError: true,
      };
    }
  }
);

// --- Delete a Reminder ---

server.tool(
  "delete_reminder",
  "Permanently delete an Apple Reminder",
  {
    id: z.string().describe("The ID of the reminder to delete"),
  },
  async ({ id }) => {
    try {
      const result = await deleteReminder(id);
      return {
        content: [
          {
            type: "text",
            text: `Deleted reminder: "${result.name}"`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error) }],
        isError: true,
      };
    }
  }
);

// --- Search Reminders ---

server.tool(
  "search_reminders",
  "Search for reminders by text across all Apple Reminders lists",
  {
    query: z.string().describe("Search text to match against reminder titles and notes"),
    showCompleted: z
      .boolean()
      .optional()
      .default(false)
      .describe("Include completed reminders in search (default: false)"),
  },
  async ({ query, showCompleted }) => {
    try {
      const results = await searchReminders(query, showCompleted);
      return {
        content: [
          {
            type: "text",
            text:
              results.length === 0
                ? `No reminders found matching "${query}".`
                : `Found ${results.length} reminder(s):\n${JSON.stringify(results, null, 2)}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error) }],
        isError: true,
      };
    }
  }
);

// --- Start the server ---

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Apple Reminders MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

import { execFile } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";
import path from "path";
import type {
  ReminderList,
  Reminder,
  CreateReminderData,
  UpdateReminderData,
} from "./types.js";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JXA_DIR = path.join(__dirname, "jxa");

async function runJXA<T>(scriptName: string, args?: object): Promise<T> {
  const scriptPath = path.join(JXA_DIR, scriptName);
  const cmdArgs = ["-l", "JavaScript", scriptPath];
  if (args) {
    cmdArgs.push(JSON.stringify(args));
  }

  try {
    const { stdout } = await execFileAsync("osascript", cmdArgs, {
      timeout: 30000,
    });
    return JSON.parse(stdout.trim()) as T;
  } catch (error: unknown) {
    const err = error as { stderr?: string; message?: string };
    const message = err.stderr || err.message || "Unknown JXA error";
    throw new Error(`Apple Reminders error: ${message}`);
  }
}

export async function getLists(): Promise<ReminderList[]> {
  return runJXA<ReminderList[]>("get-lists.js");
}

export async function getReminders(
  listId: string,
  showCompleted = false
): Promise<Reminder[]> {
  return runJXA<Reminder[]>("get-reminders.js", { listId, showCompleted });
}

export async function createReminder(
  listId: string,
  data: CreateReminderData
): Promise<Reminder> {
  return runJXA<Reminder>("create-reminder.js", { listId, data });
}

export async function updateReminder(
  id: string,
  data: UpdateReminderData
): Promise<Reminder> {
  return runJXA<Reminder>("update-reminder.js", { id, data });
}

export async function completeReminder(
  id: string,
  completed = true
): Promise<Reminder> {
  return runJXA<Reminder>("complete-reminder.js", { id, completed });
}

export async function deleteReminder(
  id: string
): Promise<{ deleted: boolean; name: string }> {
  return runJXA<{ deleted: boolean; name: string }>("delete-reminder.js", {
    id,
  });
}

export async function searchReminders(
  query: string,
  showCompleted = false
): Promise<Reminder[]> {
  return runJXA<Reminder[]>("search-reminders.js", { query, showCompleted });
}

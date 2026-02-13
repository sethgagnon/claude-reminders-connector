export interface ReminderList {
  id: string;
  name: string;
}

export interface Reminder {
  id: string;
  name: string;
  body: string;
  completed: boolean;
  dueDate: string | null;
  priority: number;
  creationDate?: string | null;
  modificationDate?: string | null;
  completionDate?: string | null;
  remindMeDate?: string | null;
  listName?: string;
  listId?: string;
}

export interface CreateReminderData {
  name: string;
  body?: string;
  dueDate?: string;
  priority?: number;
  remindMeDate?: string;
}

export interface UpdateReminderData {
  name?: string;
  body?: string;
  dueDate?: string;
  priority?: number;
  remindMeDate?: string;
}

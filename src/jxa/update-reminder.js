// JXA script: Update an existing reminder
// Args: { id: string, data: { name?: string, body?: string, dueDate?: string, priority?: number, remindMeDate?: string } }
// Run with: osascript -l JavaScript update-reminder.js '{"id":"...","data":{"name":"Updated"}}'

var _args = $.NSProcessInfo.processInfo.arguments;
var args = JSON.parse(ObjC.unwrap(_args.objectAtIndex(_args.count - 1)));

function main() {
  var app = Application("Reminders");
  var reminder = app.reminders.byId(args.id);
  var data = args.data;

  // Convert ISO date strings to Date objects
  var dateProps = ["dueDate", "remindMeDate"];
  for (var key in data) {
    if (dateProps.indexOf(key) !== -1 && data[key]) {
      data[key] = new Date(data[key]);
    }
  }

  // Apply updates
  for (var prop in data) {
    reminder[prop] = data[prop];
  }

  return JSON.stringify({
    id: reminder.id(),
    name: reminder.name(),
    body: reminder.body() || "",
    completed: reminder.completed(),
    dueDate: reminder.dueDate() ? reminder.dueDate().toISOString() : null,
    priority: reminder.priority(),
    modificationDate: reminder.modificationDate() ? reminder.modificationDate().toISOString() : null,
  });
}

main();

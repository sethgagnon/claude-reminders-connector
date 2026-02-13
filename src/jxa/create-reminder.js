// JXA script: Create a new reminder in a specific list
// Args: { listId: string, data: { name: string, body?: string, dueDate?: string, priority?: number, remindMeDate?: string } }
// Run with: osascript -l JavaScript create-reminder.js '{"listId":"...","data":{"name":"Buy milk"}}'

var _args = $.NSProcessInfo.processInfo.arguments;
var args = JSON.parse(ObjC.unwrap(_args.objectAtIndex(_args.count - 1)));

function main() {
  var app = Application("Reminders");
  var data = args.data;

  // Convert ISO date strings to Date objects
  var dateProps = ["dueDate", "remindMeDate"];
  for (var i = 0; i < dateProps.length; i++) {
    var prop = dateProps[i];
    if (data[prop]) {
      data[prop] = new Date(data[prop]);
    }
  }

  var newReminder = app.Reminder(data);
  app.lists.byId(args.listId).reminders.push(newReminder);

  return JSON.stringify({
    id: newReminder.id(),
    name: newReminder.name(),
    body: newReminder.body() || "",
    completed: newReminder.completed(),
    dueDate: newReminder.dueDate() ? newReminder.dueDate().toISOString() : null,
    priority: newReminder.priority(),
    creationDate: newReminder.creationDate() ? newReminder.creationDate().toISOString() : null,
  });
}

main();

// JXA script: Mark a reminder as completed or uncompleted
// Args: { id: string, completed: boolean }
// Run with: osascript -l JavaScript complete-reminder.js '{"id":"...","completed":true}'

var _args = $.NSProcessInfo.processInfo.arguments;
var args = JSON.parse(ObjC.unwrap(_args.objectAtIndex(_args.count - 1)));

function main() {
  var app = Application("Reminders");
  var reminder = app.reminders.byId(args.id);
  reminder.completed = args.completed;

  return JSON.stringify({
    id: reminder.id(),
    name: reminder.name(),
    completed: reminder.completed(),
    completionDate: reminder.completionDate() ? reminder.completionDate().toISOString() : null,
  });
}

main();

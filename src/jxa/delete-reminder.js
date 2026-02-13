// JXA script: Delete a reminder by ID
// Args: { id: string }
// Run with: osascript -l JavaScript delete-reminder.js '{"id":"..."}'

var _args = $.NSProcessInfo.processInfo.arguments;
var args = JSON.parse(ObjC.unwrap(_args.objectAtIndex(_args.count - 1)));

function main() {
  var app = Application("Reminders");
  var reminder = app.reminders.byId(args.id);
  var name = reminder.name();
  app.delete(reminder);
  return JSON.stringify({ deleted: true, name: name });
}

main();

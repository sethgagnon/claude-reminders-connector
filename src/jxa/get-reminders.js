// JXA script: Get reminders from a specific list
// Args: { listId: string, showCompleted?: boolean }
// Run with: osascript -l JavaScript get-reminders.js '{"listId":"...", "showCompleted": false}'

var _args = $.NSProcessInfo.processInfo.arguments;
var args = JSON.parse(ObjC.unwrap(_args.objectAtIndex(_args.count - 1)));

function main() {
  var app = Application("Reminders");
  var list = app.lists.byId(args.listId);
  var reminders;

  if (args.showCompleted) {
    reminders = list.reminders;
  } else {
    reminders = list.reminders.whose({ completed: false });
  }

  // Batch property access for performance
  var names = reminders.name();
  var ids = reminders.id();
  var bodies = reminders.body();
  var completedArr = reminders.completed();
  var dueDates = reminders.dueDate();
  var priorities = reminders.priority();
  var creationDates = reminders.creationDate();
  var modificationDates = reminders.modificationDate();
  var completionDates = reminders.completionDate();
  var remindMeDates = reminders.remindMeDate();

  var result = [];
  for (var i = 0; i < names.length; i++) {
    result.push({
      id: ids[i],
      name: names[i],
      body: bodies[i] || "",
      completed: completedArr[i],
      dueDate: dueDates[i] ? dueDates[i].toISOString() : null,
      priority: priorities[i],
      creationDate: creationDates[i] ? creationDates[i].toISOString() : null,
      modificationDate: modificationDates[i] ? modificationDates[i].toISOString() : null,
      completionDate: completionDates[i] ? completionDates[i].toISOString() : null,
      remindMeDate: remindMeDates[i] ? remindMeDates[i].toISOString() : null,
    });
  }
  return JSON.stringify(result);
}

main();

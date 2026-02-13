// JXA script: Search reminders across all lists by text
// Args: { query: string, showCompleted?: boolean }
// Run with: osascript -l JavaScript search-reminders.js '{"query":"grocery"}'

var _args = $.NSProcessInfo.processInfo.arguments;
var args = JSON.parse(ObjC.unwrap(_args.objectAtIndex(_args.count - 1)));

function main() {
  var app = Application("Reminders");
  var query = args.query.toLowerCase();
  var lists = app.lists();
  var result = [];

  for (var li = 0; li < lists.length; li++) {
    var list = lists[li];
    var listName = list.name();
    var listId = list.id();
    var reminders;

    if (args.showCompleted) {
      reminders = list.reminders;
    } else {
      reminders = list.reminders.whose({ completed: false });
    }

    var names = reminders.name();
    var ids = reminders.id();
    var bodies = reminders.body();
    var completedArr = reminders.completed();
    var dueDates = reminders.dueDate();
    var priorities = reminders.priority();

    for (var i = 0; i < names.length; i++) {
      var nameMatch = names[i] && names[i].toLowerCase().indexOf(query) !== -1;
      var bodyMatch = bodies[i] && bodies[i].toLowerCase().indexOf(query) !== -1;

      if (nameMatch || bodyMatch) {
        result.push({
          id: ids[i],
          name: names[i],
          body: bodies[i] || "",
          completed: completedArr[i],
          dueDate: dueDates[i] ? dueDates[i].toISOString() : null,
          priority: priorities[i],
          listName: listName,
          listId: listId,
        });
      }
    }
  }
  return JSON.stringify(result);
}

main();

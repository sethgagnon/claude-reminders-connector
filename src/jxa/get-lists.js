// JXA script: Get all reminder lists
// Run with: osascript -l JavaScript get-lists.js

function main() {
  const app = Application("Reminders");
  const lists = app.lists();
  const result = lists.map(function (list) {
    return {
      id: list.id(),
      name: list.name(),
    };
  });
  return JSON.stringify(result);
}

main();

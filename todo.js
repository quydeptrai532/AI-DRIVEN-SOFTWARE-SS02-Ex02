'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, 'todos.json');

/**
 * Validate and normalize parsed JSON data into the store structure.
 * Supports both `{ nextId, todos }` and a legacy plain array of todo items.
 */
function normalizeStore(raw) {
  let rawTodos;
  let rawNextId = 1;

  if (Array.isArray(raw)) {
    rawTodos = raw;
  } else if (raw !== null && typeof raw === 'object' && Array.isArray(raw.todos)) {
    rawTodos = raw.todos;
    if (raw.nextId !== undefined) {
      if (!Number.isSafeInteger(raw.nextId) || raw.nextId < 1) {
        throw new Error('Tệp dữ liệu todos.json không hợp lệ.');
      }
      rawNextId = raw.nextId;
    }
  } else {
    throw new Error('Tệp dữ liệu todos.json không hợp lệ.');
  }

  const seenIds = new Set();
  let maxId = 0;
  const todos = [];

  for (const item of rawTodos) {
    if (
      item === null ||
      typeof item !== 'object' ||
      !Number.isSafeInteger(item.id) ||
      item.id < 1 ||
      typeof item.title !== 'string' ||
      item.title.trim().length === 0 ||
      typeof item.done !== 'boolean' ||
      seenIds.has(item.id)
    ) {
      throw new Error('Tệp dữ liệu todos.json chứa bản ghi không hợp lệ.');
    }
    seenIds.add(item.id);
    if (item.id > maxId) {
      maxId = item.id;
    }
    todos.push({
      id: item.id,
      title: item.title,
      done: item.done,
    });
  }

  return {
    nextId: Math.max(rawNextId, maxId + 1, 1),
    todos,
  };
}

/**
 * Load todos from `todos.json` located alongside `todo.js`.
 */
function loadStore() {
  let rawText;
  try {
    rawText = fs.readFileSync(DATA_FILE, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { nextId: 1, todos: [] };
    }
    throw new Error(`Không thể đọc tệp dữ liệu: ${err.message}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Tệp dữ liệu todos.json không đúng định dạng JSON.');
  }

  return normalizeStore(parsed);
}

/**
 * Persist the store state to `todos.json`.
 */
function saveStore(store) {
  const payload = `${JSON.stringify({ nextId: store.nextId, todos: store.todos }, null, 2)}\n`;
  try {
    fs.writeFileSync(DATA_FILE, payload, 'utf8');
  } catch (err) {
    throw new Error(`Không thể ghi tệp dữ liệu: ${err.message}`);
  }
}

/**
 * Parse a strictly positive integer ID from CLI input.
 */
function parseTodoId(rawArg) {
  if (typeof rawArg !== 'string' || !/^[1-9]\d*$/.test(rawArg)) {
    throw new Error(`Số việc không hợp lệ: "${rawArg ?? ''}". Cần một số nguyên dương.`);
  }
  const id = Number(rawArg);
  if (!Number.isSafeInteger(id)) {
    throw new Error(`Số việc quá lớn: "${rawArg}".`);
  }
  return id;
}

/**
 * Validate and normalize a todo title from CLI arguments.
 */
function parseTodoTitle(args) {
  const title = args.join(' ').trim();

  if (title.length === 0) {
    throw new Error('Tên việc không được rỗng.');
  }
  if (/[\r\n]/.test(title)) {
    throw new Error('Tên việc không được chứa ký tự xuống dòng.');
  }

  return title;
}

/**
 * Find a todo item by its ID or throw if it does not exist.
 */
function findTodoOrThrow(store, id) {
  const todo = store.todos.find((item) => item.id === id);
  if (!todo) {
    throw new Error(`Không tìm thấy việc #${id}.`);
  }
  return todo;
}

/**
 * Handle `add "<tên việc>"`.
 */
function handleAdd(args) {
  const title = parseTodoTitle(args);

  const store = loadStore();
  const todo = {
    id: store.nextId,
    title,
    done: false,
  };
  store.todos.push(todo);
  store.nextId += 1;
  saveStore(store);

  process.stdout.write(`Đã thêm #${todo.id}: ${todo.title}\n`);
}

/**
 * Handle `list`.
 */
function handleList(args) {
  if (args.length > 0) {
    throw new Error('Lệnh list không nhận tham số.');
  }

  const store = loadStore();
  if (store.todos.length === 0) {
    process.stdout.write('Chưa có việc nào.\n');
    return;
  }

  const sorted = [...store.todos].sort((a, b) => a.id - b.id);
  for (const todo of sorted) {
    const mark = todo.done ? 'x' : ' ';
    process.stdout.write(`#${todo.id} [${mark}] ${todo.title}\n`);
  }
}

/**
 * Handle `done <số>`.
 */
function handleDone(args) {
  if (args.length === 0) {
    throw new Error('Thiếu số của việc cần đánh dấu xong.');
  }
  if (args.length > 1) {
    throw new Error('Lệnh done chỉ nhận đúng một số.');
  }

  const id = parseTodoId(args[0]);
  const store = loadStore();
  const todo = findTodoOrThrow(store, id);

  if (!todo.done) {
    todo.done = true;
    saveStore(store);
  }

  process.stdout.write(`Đã xong #${todo.id}: ${todo.title}\n`);
}

/**
 * Handle `rename <số> "<tên mới>"`.
 */
function handleRename(args) {
  if (args.length === 0) {
    throw new Error('Thiếu số của việc cần đổi tên.');
  }

  const id = parseTodoId(args[0]);
  if (args.length < 2) {
    throw new Error('Thiếu tên mới cho việc.');
  }

  const title = parseTodoTitle(args.slice(1));
  const store = loadStore();
  const todo = findTodoOrThrow(store, id);

  if (todo.title !== title) {
    todo.title = title;
    saveStore(store);
  }

  process.stdout.write(`Đã đổi tên #${todo.id}: ${todo.title}\n`);
}

const COMMANDS = {
  add: handleAdd,
  list: handleList,
  done: handleDone,
  rename: handleRename,
};

function main() {
  const args = process.argv.slice(2);
  const supportedCommands = Object.keys(COMMANDS);
  if (args.length === 0) {
    throw new Error(`Thiếu lệnh. Cách dùng: node todo.js <${supportedCommands.join('|')}> [tham số]`);
  }

  const [command, ...rest] = args;
  const handler = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : null;
  if (!handler) {
    throw new Error(`Lệnh không hợp lệ: "${command}". Chỉ hỗ trợ: ${supportedCommands.join(', ')}.`);
  }

  handler(rest);
}

try {
  main();
} catch (err) {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const oneLineMessage = rawMessage.replace(/[\r\n]+/g, ' ').trim() || 'Đã xảy ra lỗi.';
  process.stderr.write(`${oneLineMessage}\n`);
  process.exitCode = 1;
}

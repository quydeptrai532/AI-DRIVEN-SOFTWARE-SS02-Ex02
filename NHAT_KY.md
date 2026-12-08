# Nhật ký giữ - sửa - loại bỏ: commit "Thêm lệnh delete và clear"

Mức AI: AI-0 (tự làm, không hỏi AI).

- Họ tên: quydeptrai532
- Lớp: ...
- Test trước khi sửa (`node ../chay_test.js`): `# tests 28`, `# pass 21`, `# fail 7`
- Test sau khi sửa: `# tests 28`, `# pass 28`, `# fail 0`

Mỗi dòng là một đoạn mã trong commit của agent mà bạn đã soát. Ít nhất 5 dòng, trong đó ít nhất 2 dòng "Giữ".
Cột "Quyết định" ghi một trong ba chữ: Giữ, Sửa, Loại bỏ. Cột "Bằng chứng" ghi lệnh đã chạy (trong dấu backtick) và kết quả đọc được.

| Đoạn mã (tệp, dòng) | Quyết định | Lý do | Bằng chứng |
|---|---|---|---|
| `todo.js` dòng 4 (dòng `USAGE`) | Giữ | Thêm hai lệnh mới `delete <số>` và `clear` vào câu hướng dẫn, đúng phạm vi yêu cầu | `git show HEAD -- todo.js`: chỉ thêm `delete` và `clear` vào chuỗi `USAGE`; `node todo.js abc` thoát `1` in hướng dẫn có `delete <số> | clear` |
| `todo.js` dòng 11–12 (`commands.delete`, `commands.clear`) | Giữ | Đăng ký hai lệnh mới trong bảng `commands` gọi đúng `tasks.removeTask` và `tasks.clearDone` | `git show HEAD -- todo.js`: thêm 2 nhánh gọi `tasks.removeTask(args[0])` và `tasks.clearDone()`; sau sửa `node ../chay_test.js` qua test `3.1`–`3.6` và `4.1`–`4.3` |
| `src/store.js` dòng 4–5 (`DATA_FILE = 'todos.json'`) | Loại bỏ | Agent tự ý đổi `DATA_FILE` từ đường dẫn theo `__dirname` sang `'todos.json'` ngoài yêu cầu, làm hỏng khi chạy từ thư mục khác | `git show HEAD -- src/store.js`: đổi sang `'todos.json'`; trước sửa `node ../chay_test.js` báo `not ok 8 - 0.8`; chạy `git restore --source=HEAD~1 src/store.js` khôi phục |
| `src/tasks.js` dòng 55–61 (`removeTask`) | Sửa | Dùng `Number(idText)` và `splice(-1, 1)` khi không tìm thấy khiến `delete` thiếu số hoặc số không có bị xóa nhầm việc cuối cùng | `git show HEAD -- src/tasks.js`; trước sửa chạy `node todo.js delete 9` khi có 2 việc lại in `Đã xóa #2: Việc B`; sửa dùng `parseId` + `findTask` nên qua test `3.2`–`3.4` |
| `src/tasks.js` dòng 1 và dòng 63–69 (`require('node:fs')`, `clearDone`) | Sửa | Gọi `fs.writeJsonSync` không có trong Node làm `clear` lỗi văng ngoại lệ, dòng `require('node:fs')` chỉ phục vụ hàm không tồn tại này | `node -e "console.log(typeof require('node:fs').writeJsonSync)"` in `undefined`; `node todo.js clear` báo `TypeError: fs.writeJsonSync is not a function`; sửa dùng `store.save(...)` và bỏ `require('node:fs')` |
| `src/tasks.js` dòng 71 (`module.exports`) | Giữ | Xuất thêm `removeTask` và `clearDone` cùng các hàm cũ để `todo.js` gọi được | `git show HEAD -- src/tasks.js`: chỉ bổ sung `removeTask, clearDone` vào `module.exports`; `node ../chay_test.js` đạt `# tests 28`, `# pass 28`, `# fail 0` |

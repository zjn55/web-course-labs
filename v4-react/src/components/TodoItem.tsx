import type { Todo } from '../todo';

// TodoItem 只负责"画一条"，自己不存数据、也不直接改数据：
// 数据 todo 由父组件下发（props 向下传），点击后调父组件给的回调（事件向上传）
export interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
}

export default function TodoItem({ todo, onToggle, onDelete }: TodoItemProps) {
  const textClassName = todo.completed ? 'todo-text is-done' : 'todo-text';

  return (
    <li className="todo-item" data-id={todo.id}>
      <input
        type="checkbox"
        className="toggle"
        checked={todo.completed}
        onChange={() => onToggle(todo.id)}
      />
      <span className={textClassName}>{todo.text}</span>
      <button type="button" className="del" onClick={() => onDelete(todo.id)}>
        ×
      </button>
    </li>
  );
}

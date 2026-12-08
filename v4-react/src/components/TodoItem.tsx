import type { Todo } from '../todo';
import { useTheme } from './ThemeContext';

// TodoItem 只负责"画一条"，自己不存数据、也不直接改数据：
// 数据 todo 由父组件下发（props 向下传），点击后调父组件给的回调（事件向上传）
// V4.0 新增：作为第二个消费者，从 Context 里取 theme 决定自己的显示形态
export interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
}

export default function TodoItem({ todo, onToggle, onDelete }: TodoItemProps) {
  const { theme } = useTheme();

  // 观测用：每渲染一条就打一行，输入框打字时看这里有没有被"顺手"带上
  console.log(`[render] TodoItem #${todo.id} ${todo.text}`);

  const textClassName = todo.completed ? 'todo-text is-done' : 'todo-text';
  const itemClassName = `todo-item is-${theme}`;

  return (
    <li className={itemClassName} data-id={todo.id}>
      <input
        type="checkbox"
        className="toggle"
        checked={todo.completed}
        aria-label={theme === 'dark' ? '切换完成状态（深色）' : '切换完成状态'}
        onChange={() => onToggle(todo.id)}
      />
      <span className={textClassName}>{todo.text}</span>
      <button type="button" className="del" onClick={() => onDelete(todo.id)}>
        ×
      </button>
    </li>
  );
}

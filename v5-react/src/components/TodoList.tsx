import type { Todo } from '../todo';
import TodoItem from './TodoItem';

// TodoList 只负责"把传进来的数组画成一列"，
// 它不知道数据怎么来的、也不知道点一下之后要做什么，统统转交给父组件
export interface TodoListProps {
  todos: Todo[];
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
}

export default function TodoList({ todos, onToggle, onDelete }: TodoListProps) {
  return (
    <ul id="todo-list" className="todo-list">
      {todos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} onToggle={onToggle} onDelete={onDelete} />
      ))}
    </ul>
  );
}

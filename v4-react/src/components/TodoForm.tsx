import type { KeyboardEvent } from 'react';

// TodoForm 是受控组件：输入框的 value 由父组件的 state 决定（props 向下传），
// 每次输入、每次点击/回车都只上报事件（事件向上传），自己不改数据
export interface TodoFormProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export default function TodoForm({ value, onChange, onSubmit }: TodoFormProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      onSubmit();
    }
  };

  return (
    <section className="composer">
      <input
        id="new-todo"
        type="text"
        maxLength={60}
        placeholder="今天要做什么？"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button id="add-btn" type="button" onClick={onSubmit}>
        添加
      </button>
    </section>
  );
}

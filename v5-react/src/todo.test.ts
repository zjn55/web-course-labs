// todo.test.ts —— V2 的 5 条用例迁移到 V3.0，业务规则一条都不许变
import { test, expect } from 'vitest';
import { addTodo, toggleTodo } from './todo';
import type { Todo } from './todo';
import { parseTodos } from './storage';

test('addTodo 正常添加：长度+1 且文本内容正确', () => {
  const todos: Todo[] = [];
  addTodo(todos, '学习TS');
  expect(todos.length).toBe(1);
  expect(todos[0].text).toBe('学习TS');
  expect(todos[0].completed).toBe(false);
});

test('addTodo 纯空格：拦截，长度不变', () => {
  const todos: Todo[] = [];
  addTodo(todos, '   ');
  expect(todos.length).toBe(0);
});

test('addTodo 空字符串：拦截，长度不变', () => {
  const todos: Todo[] = [];
  addTodo(todos, '');
  expect(todos.length).toBe(0);
});

test('toggleTodo 正常切换：目标翻转，其他项不动', () => {
  const todos: Todo[] = [
    { id: 1, text: '学习TS', completed: false },
    { id: 2, text: '写单测', completed: false },
  ];
  toggleTodo(todos, 1);
  expect(todos[0].completed).toBe(true);
  expect(todos[1].completed).toBe(false);
});

test('toggleTodo 不存在的 ID：不崩溃，长度不变', () => {
  const todos: Todo[] = [{ id: 1, text: '学习TS', completed: false }];
  toggleTodo(todos, 999);
  expect(todos.length).toBe(1);
  expect(todos[0].completed).toBe(false);
});

test('parseTodos 脏数据：坏 JSON / 非数组一律退化为空数组', () => {
  expect(parseTodos(null)).toEqual([]);
  expect(parseTodos('{oops')).toEqual([]);
  expect(parseTodos('{"id":1}')).toEqual([]);
});

test('parseTodos 脏数据：非法条目被过滤，合法条目原样保留', () => {
  const raw = JSON.stringify([
    { id: 1, text: '学习TS', completed: false },
    { id: 0, text: 'id 非正', completed: false },
    { id: 1.5, text: 'id 非整数', completed: false },
    { id: 2, text: '   ', completed: false },
    { id: 3, text: '缺少 completed' },
    'not-an-object',
  ]);
  const todos = parseTodos(raw);
  expect(todos.length).toBe(1);
  expect(todos[0]).toEqual({ id: 1, text: '学习TS', completed: false });
});

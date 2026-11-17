import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type Theme = 'light' | 'dark';

export const THEME_KEY = 'todo-ts-v4-theme';

export interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

// Context 本身只存"值 + 改值的方法"，不存任何 DOM 逻辑
const ThemeContext = createContext<ThemeContextValue | null>(null);

// 惰性初始化：只在组件首次渲染时读一次存储，避免每次渲染都碰 localStorage
function loadTheme(): Theme {
  return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
}

export interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() => loadTheme());

  // 唯一的副作用：把主题写到 <html data-theme>，同时持久化到 localStorage
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // value 每次渲染都是新对象会让所有消费者无条件重渲染，所以用 useMemo 固定引用
  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme: () => {
        setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
      },
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// 自定义 Hook：把 useContext + null 判断收成一处，消费者不需要每次写空值判断
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === null) {
    throw new Error('useTheme 必须在 ThemeProvider 内部使用');
  }
  return context;
}

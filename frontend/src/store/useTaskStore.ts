import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TaskStatus = 'PENDING' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'ERROR';
export type TaskType = 'MODEL_DOWNLOAD' | 'PDF_REPORT';

export interface AppTask {
  id: string;
  type: TaskType;
  title: string;
  progress: number;
  status: TaskStatus;
  data?: any;
  createdAt: number;
}

interface TaskState {
  tasks: AppTask[];
  addTask: (task: AppTask) => void;
  updateTask: (id: string, updates: Partial<AppTask>) => void;
  removeTask: (id: string) => void;
  clearCompleted: () => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: [],
      addTask: (task) => set((state) => {
        const exists = state.tasks.find(t => t.title === task.title && (t.status === 'RUNNING' || t.status === 'PENDING' || t.status === 'PAUSED'));
        if (exists) return state; // Duplicate task prevention
        return { tasks: [...state.tasks, task] };
      }),
      updateTask: (id, updates) => set((state) => ({
        tasks: state.tasks.map(t => t.id === id ? { ...t, ...updates } : t)
      })),
      removeTask: (id) => set((state) => ({
        tasks: state.tasks.filter(t => t.id !== id)
      })),
      clearCompleted: () => set((state) => ({
        tasks: state.tasks.filter(t => t.status !== 'COMPLETED')
      }))
    }),
    {
      name: 'gem-tasks-storage',
    }
  )
);

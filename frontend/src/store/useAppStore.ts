import { create } from 'zustand';
import i18n from '../i18n';

export interface UserProfile {
  id: string;
  full_name: string;
  display_alias?: string | null;
  mobile_masked?: string | null;
  auth_provider: string;
  is_kyc_verified: boolean;
  role: string;
  is_official: boolean;
  district_id?: string | null;
  district_name_en?: string | null;
  department_id?: string | null;
  department_name_en?: string | null;
  position_id?: string | null;
  position_title_en?: string | null;
  preferred_lang: string;
}

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  authModalOpen: boolean;
  setSession: (token: string | null, user: UserProfile | null) => void;
  setAuthModalOpen: (open: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: typeof window !== 'undefined' ? localStorage.getItem('vetri_token') : null,
  user:
    typeof window !== 'undefined' && localStorage.getItem('vetri_user')
      ? JSON.parse(localStorage.getItem('vetri_user')!)
      : null,
  authModalOpen: false,
  setSession: (token, user) => {
    if (token) localStorage.setItem('vetri_token', token);
    else localStorage.removeItem('vetri_token');
    if (user) localStorage.setItem('vetri_user', JSON.stringify(user));
    else localStorage.removeItem('vetri_user');
    set({ token, user });
  },
  setAuthModalOpen: (open) => set({ authModalOpen: open }),
  logout: () => {
    localStorage.removeItem('vetri_token');
    localStorage.removeItem('vetri_user');
    set({ token: null, user: null });
  },
}));

interface A11yState {
  fontScale: number;
  highContrast: boolean;
  lang: 'en' | 'ta';
  setFontScale: (scale: number) => void;
  toggleHighContrast: () => void;
  setLang: (lang: 'en' | 'ta') => void;
}

export const useA11yStore = create<A11yState>((set) => ({
  fontScale: 1,
  highContrast: false,
  lang: (typeof window !== 'undefined' && (localStorage.getItem('vetri_lang') as 'en' | 'ta')) || 'en',
  setFontScale: (scale) => {
    document.documentElement.style.setProperty('--font-scale', String(scale));
    set({ fontScale: scale });
  },
  toggleHighContrast: () =>
    set((s) => {
      const next = !s.highContrast;
      document.documentElement.classList.toggle('high-contrast', next);
      return { highContrast: next };
    }),
  setLang: (lang) => {
    localStorage.setItem('vetri_lang', lang);
    i18n.changeLanguage(lang);
    document.documentElement.lang = lang;
    set({ lang });
  },
}));

export interface ToastItem {
  id: string;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, type?: ToastItem['type']) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (message, type = 'info') => {
    const id = Math.random().toString(36).slice(2, 9);
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4500);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

interface CopilotState {
  open: boolean;
  entityType: string | null;
  entityId: string | null;
  setOpen: (open: boolean) => void;
  setContext: (entityType: string | null, entityId: string | null) => void;
}

export const useCopilotStore = create<CopilotState>((set) => ({
  open: false,
  entityType: null,
  entityId: null,
  setOpen: (open) => set({ open }),
  setContext: (entityType, entityId) => set({ entityType, entityId }),
}));

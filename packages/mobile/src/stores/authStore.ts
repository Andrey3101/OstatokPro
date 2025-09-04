import { create } from 'zustand';
import { User, LoginSchema } from '@ostatokpro/shared';
import { mobileApiService } from '../services/apiClient';

interface AuthStore {
	// Состояние
	user: User | null;
	isAuthenticated: boolean;
	isLoading: boolean;
	error: string | null;
	
	// Действия
	login: (email: string, password: string, companyId?: string) => Promise<void>;
	logout: () => void;
	setUser: (user: User) => void;
	clearUser: () => void;
	setError: (error: string | null) => void;
	clearError: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
	// Начальное состояние
	user: null,
	isAuthenticated: false,
	isLoading: false,
	error: null,
	
	// Вход в систему
	login: async (email: string, password: string, companyId?: string) => {
		set({ isLoading: true, error: null });
		
		try {
			// Валидация данных через Zod
			const validatedData = LoginSchema.parse({ email, password });
			
			// Проверяем, что обязательные поля присутствуют
			if (!validatedData.email || !validatedData.password) {
				throw new Error('Email и пароль обязательны для входа');
			}
			
			// API вызов для аутентификации
			const response = await mobileApiService.login({
				email: validatedData.email,
				password: validatedData.password,
				companyId
			});
			
			if (response.success && response.data) {
				set({
					user: response.data.user,
					isAuthenticated: true,
					isLoading: false,
					error: null
				});
			} else {
				throw new Error(response.error?.message || 'Ошибка аутентификации');
			}
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
			set({ 
				isLoading: false, 
				error: errorMessage 
			});
			throw error;
		}
	},
	
	// Выход из системы
	logout: () => {
		set({
			user: null,
			isAuthenticated: false,
			error: null,
		});
	},
	
	// Установка пользователя
	setUser: (user: User) => {
		set({
			user,
			isAuthenticated: true,
			error: null,
		});
	},
	
	// Очистка пользователя
	clearUser: () => {
		set({
			user: null,
			isAuthenticated: false,
			error: null,
		});
	},
	
	// Установка ошибки
	setError: (error: string | null) => {
		set({ error });
	},
	
	// Очистка ошибки
	clearError: () => {
		set({ error: null });
	},
})); 
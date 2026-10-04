import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../services/apiClient';

const inputClass =
  'mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm';

const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', companyName: '', email: '', password: '', confirmPassword: '' });
  const [accept, setAccept] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const change = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return void toast.error('Пароли не совпадают');
    if (form.password.length < 8 || !/\d/.test(form.password) || !/[A-Za-zА-Яа-я]/.test(form.password)) {
      return void toast.error('Пароль: не короче 8 символов, буквы и цифры');
    }
    if (!accept) return void toast.error('Нужно согласие на обработку персональных данных');
    try {
      setIsLoading(true);
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.companyName.trim() ? { companyName: form.companyName.trim() } : {}),
        acceptTerms: true,
      });
      toast.success('Аккаунт создан — 14 дней полного доступа');
      navigate('/marketplace');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Ошибка регистрации'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 py-12 px-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Регистрация</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">14 дней бесплатно, без привязки карты</p>
        </div>
        <form className="space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Ваше имя
            <input name="name" required autoComplete="name" value={form.name} onChange={change} className={inputClass} />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Компания или ИП (необязательно)
            <input name="companyName" autoComplete="organization" value={form.companyName} onChange={change} className={inputClass} />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Email
            <input name="email" type="email" required autoComplete="email" value={form.email} onChange={change} className={inputClass} />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Пароль
            <input name="password" type="password" required autoComplete="new-password" value={form.password} onChange={change} className={inputClass} />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Повторите пароль
            <input name="confirmPassword" type="password" required autoComplete="new-password" value={form.confirmPassword} onChange={change} className={inputClass} />
          </label>
          <label className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
            <input type="checkbox" className="mt-1" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>Даю согласие на обработку персональных данных в соответствии с 152-ФЗ и принимаю условия использования сервиса</span>
          </label>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center py-2 px-4 rounded-md text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
          >
            {isLoading ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
          </button>
          <p className="text-center text-sm text-gray-600">
            Уже есть аккаунт?{' '}
            <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
              Войти
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;

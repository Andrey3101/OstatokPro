import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../database/connection';
import { config } from '../config';
import { logger } from '../utils/logger';
import { issueTokenPair, verifyRefreshToken } from '../utils/tokens';
import { sendMail } from '../services/mailService';

const passwordSchema = z
  .string()
  .min(8, 'Пароль должен быть не короче 8 символов')
  .max(128)
  .regex(/[A-Za-zА-Яа-я]/, 'Пароль должен содержать буквы')
  .regex(/\d/, 'Пароль должен содержать цифры');

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: passwordSchema,
  name: z.string().trim().min(1, 'Имя обязательно').max(100),
  companyName: z.string().trim().max(200).optional(),
  /** Согласие на обработку персональных данных (152-ФЗ) */
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Необходимо согласие на обработку персональных данных' }) }),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  status: true,
  companyId: true,
  subscription: true,
  subscriptionExpiresAt: true,
  telegramConnected: true,
  tokenVersion: true,
  createdAt: true,
  updatedAt: true,
  company: { select: { id: true, name: true, taxRegime: true, vatRate: true, stockSyncMode: true } },
} as const;

type SelectedUser = NonNullable<Awaited<ReturnType<typeof findUser>>>;
const findUser = (id: string) => prisma.user.findUnique({ where: { id }, select: userSelect });

function publicUser(u: SelectedUser) {
  const { tokenVersion: _tv, ...rest } = u;
  return rest;
}

function badRequest(res: Response, error: z.ZodError) {
  return res.status(400).json({
    success: false,
    error: { message: error.issues[0]?.message ?? 'Некорректные данные', code: 'VALIDATION_ERROR', details: error.issues },
  });
}

const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

export const authController = {
  /** Регистрация: создаёт компанию и пользователя-администратора. */
  async register(req: Request, res: Response) {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const { email, password, name, companyName } = parsed.data;

    const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (exists) {
      return res.status(409).json({ success: false, error: { message: 'Пользователь с таким email уже существует', code: 'EMAIL_TAKEN' } });
    }

    const hashed = await bcrypt.hash(password, config.bcryptRounds);
    const user = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({ data: { name: companyName || name } });
      return tx.user.create({
        data: { email, password: hashed, name, companyId: company.id, role: 'ADMIN', status: 'ACTIVE', subscription: 'FREE' },
        select: userSelect,
      });
    });

    logger.info('User registered', { userId: user.id });
    return res.status(201).json({ success: true, data: { user: publicUser(user), ...issueTokenPair(user) } });
  },

  async login(req: Request, res: Response) {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const { email, password } = parsed.data;

    const record = await prisma.user.findUnique({ where: { email }, select: { ...userSelect, password: true } });
    // одинаковое сообщение и время ответа для «нет пользователя» и «неверный пароль»
    const ok = record ? await bcrypt.compare(password, record.password) : await bcrypt.compare(password, '$2a$12$' + 'x'.repeat(53));
    if (!record || !ok) {
      return res.status(401).json({ success: false, error: { message: 'Неверный email или пароль', code: 'INVALID_CREDENTIALS' } });
    }
    if (record.status !== 'ACTIVE') {
      return res.status(403).json({ success: false, error: { message: 'Аккаунт заблокирован', code: 'ACCOUNT_DISABLED' } });
    }
    const { password: _p, ...user } = record;
    logger.info('User logged in', { userId: user.id });
    return res.json({ success: true, data: { user: publicUser(user), ...issueTokenPair(user) } });
  },

  /** Выход: инвалидирует все refresh-токены пользователя. */
  async logout(req: Request, res: Response) {
    if (req.user) {
      await prisma.user.update({ where: { id: req.user.userId }, data: { tokenVersion: { increment: 1 } } });
    }
    return res.json({ success: true, data: { message: 'Вы вышли из системы' } });
  },

  async refreshToken(req: Request, res: Response) {
    const token = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : undefined;
    if (!token) return res.status(400).json({ success: false, error: { message: 'refreshToken обязателен', code: 'TOKEN_REQUIRED' } });
    try {
      const payload = verifyRefreshToken(token);
      const user = await findUser(payload.userId);
      if (!user || user.status !== 'ACTIVE' || user.tokenVersion !== payload.tv) {
        return res.status(401).json({ success: false, error: { message: 'Сессия недействительна', code: 'INVALID_REFRESH_TOKEN' } });
      }
      return res.json({ success: true, data: issueTokenPair(user) });
    } catch {
      return res.status(401).json({ success: false, error: { message: 'Сессия недействительна', code: 'INVALID_REFRESH_TOKEN' } });
    }
  },

  async getCurrentUser(req: Request, res: Response) {
    const user = await findUser(req.user!.userId);
    if (!user) return res.status(404).json({ success: false, error: { message: 'Пользователь не найден' } });
    return res.json({ success: true, data: publicUser(user) });
  },

  async getCompany(req: Request, res: Response) {
    if (!req.user?.companyId) return res.status(404).json({ success: false, error: { message: 'Компания не найдена' } });
    const company = await prisma.company.findUnique({ where: { id: req.user.companyId } });
    if (!company) return res.status(404).json({ success: false, error: { message: 'Компания не найдена' } });
    return res.json({ success: true, data: company });
  },

  /** Настройки компании, влияющие на расчёты (только администратор). */
  async updateCompany(req: Request, res: Response) {
    const schema = z.object({
      name: z.string().trim().min(1).max(200).optional(),
      inn: z.string().regex(/^\d{10}(\d{2})?$/, 'ИНН — 10 или 12 цифр').optional(),
      taxRegime: z.enum(['USN_INCOME', 'USN_INCOME_MINUS_EXPENSES', 'NPD', 'OSNO']).optional(),
      vatRate: z.union([z.literal(0), z.literal(5), z.literal(7), z.literal(10), z.literal(22)]).optional(),
      stockSyncMode: z.enum(['mirror', 'proportional']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    if (!req.user?.companyId) return res.status(404).json({ success: false, error: { message: 'Компания не найдена' } });
    const company = await prisma.company.update({ where: { id: req.user.companyId }, data: parsed.data });
    return res.json({ success: true, data: company });
  },

  async updateProfile(req: Request, res: Response) {
    const schema = z.object({ name: z.string().trim().min(1).max(100).optional(), email: z.string().trim().toLowerCase().email().optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const { name, email } = parsed.data;
    if (email) {
      const taken = await prisma.user.findFirst({ where: { email, NOT: { id: req.user!.userId } }, select: { id: true } });
      if (taken) return res.status(409).json({ success: false, error: { message: 'Пользователь с таким email уже существует' } });
    }
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { ...(name ? { name } : {}), ...(email ? { email } : {}) },
      select: userSelect,
    });
    return res.json({ success: true, data: publicUser(user) });
  },

  async changePassword(req: Request, res: Response) {
    const schema = z.object({ currentPassword: z.string().min(1), newPassword: passwordSchema });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { password: true } });
    if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.password))) {
      return res.status(401).json({ success: false, error: { message: 'Неверный текущий пароль' } });
    }
    await prisma.user.update({
      where: { id: req.user!.userId },
      data: { password: await bcrypt.hash(parsed.data.newPassword, config.bcryptRounds), tokenVersion: { increment: 1 } },
    });
    return res.json({ success: true, data: { message: 'Пароль изменён. Войдите заново на других устройствах.' } });
  },

  /** Запрос сброса пароля. Ответ одинаковый независимо от существования email. */
  async forgotPassword(req: Request, res: Response) {
    const parsed = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true, email: true } });
    if (user) {
      const token = crypto.randomBytes(32).toString('base64url');
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordResetTokenHash: sha256(token), passwordResetExpiresAt: new Date(Date.now() + 60 * 60 * 1000) },
      });
      const link = `${config.appUrl}/reset-password?token=${token}`;
      await sendMail({
        to: user.email,
        subject: 'OstatokPro: восстановление пароля',
        text: `Для смены пароля перейдите по ссылке (действует 1 час): ${link}\nЕсли вы не запрашивали сброс — проигнорируйте письмо.`,
      });
    }
    return res.json({ success: true, data: { message: 'Если такой email зарегистрирован, мы отправили письмо со ссылкой.' } });
  },

  async resetPassword(req: Request, res: Response) {
    const parsed = z.object({ token: z.string().min(20), newPassword: passwordSchema }).safeParse(req.body);
    if (!parsed.success) return badRequest(res, parsed.error);
    const user = await prisma.user.findFirst({
      where: { passwordResetTokenHash: sha256(parsed.data.token), passwordResetExpiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (!user) return res.status(400).json({ success: false, error: { message: 'Ссылка недействительна или устарела', code: 'INVALID_RESET_TOKEN' } });
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(parsed.data.newPassword, config.bcryptRounds),
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
        tokenVersion: { increment: 1 },
      },
    });
    return res.json({ success: true, data: { message: 'Пароль изменён' } });
  },
};

export default authController;

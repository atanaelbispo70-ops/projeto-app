/**
 * Admin Authentication Routes
 * Login, logout e gerenciamento de sessão
 */

import { Router, Request, Response } from 'express';
import {
  generateAdminToken,
  hashPassword,
  comparePassword,
  validatePasswordStrength,
  logFailedLoginAttempt,
  logAdminAction,
  verifyAdminToken,
} from '../middleware/admin-auth';

const router = Router();

/**
 * POST /api/admin/auth/login
 * Login de administrador
 */
router.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validar entrada
    if (!email || !password) {
      await logFailedLoginAttempt(email || 'unknown', 'Credenciais vazias');
      return res.status(400).json({
        success: false,
        error: 'Email e senha são obrigatórios',
      });
    }

    // Buscar admin no banco (simulado)
    const admin = await findAdminByEmail(email);

    if (!admin) {
      await logFailedLoginAttempt(email, 'Admin não encontrado');
      return res.status(401).json({
        success: false,
        error: 'Credenciais inválidas',
      });
    }

    // Verificar senha
    const passwordValid = await comparePassword(password, admin.password_hash);

    if (!passwordValid) {
      await logFailedLoginAttempt(email, 'Senha incorreta');
      return res.status(401).json({
        success: false,
        error: 'Credenciais inválidas',
      });
    }

    // Verificar se admin está ativo
    if (!admin.is_active) {
      await logFailedLoginAttempt(email, 'Admin inativo');
      return res.status(403).json({
        success: false,
        error: 'Conta desativada',
      });
    }

    // Gerar token
    const token = generateAdminToken({
      id: admin.id,
      email: admin.email,
      role: admin.role,
      permissions: admin.permissions,
    });

    // Registrar login bem-sucedido
    await logAdminAction(admin.id, 'LOGIN', { email }, true);

    res.json({
      success: true,
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error('Erro ao fazer login:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao fazer login',
    });
  }
});

/**
 * POST /api/admin/auth/logout
 * Logout de administrador
 */
router.post('/auth/logout', verifyAdminToken, async (req: Request, res: Response) => {
  try {
    if (req.admin) {
      await logAdminAction(req.admin.id, 'LOGOUT', {}, true);
    }

    res.json({
      success: true,
      message: 'Logout realizado com sucesso',
    });
  } catch (error) {
    console.error('Erro ao fazer logout:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao fazer logout',
    });
  }
});

/**
 * POST /api/admin/auth/change-password
 * Alterar senha
 */
router.post('/auth/change-password', verifyAdminToken, async (req: Request, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const adminId = req.admin?.id;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        error: 'Não autenticado',
      });
    }

    // Validar nova senha
    const validation = validatePasswordStrength(newPassword);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Senha fraca',
        details: validation.errors,
      });
    }

    // Buscar admin
    const admin = await findAdminById(adminId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        error: 'Admin não encontrado',
      });
    }

    // Verificar senha atual
    const passwordValid = await comparePassword(currentPassword, admin.password_hash);
    if (!passwordValid) {
      await logAdminAction(adminId, 'CHANGE_PASSWORD', { success: false }, false);
      return res.status(401).json({
        success: false,
        error: 'Senha atual incorreta',
      });
    }

    // Hash nova senha
    const newPasswordHash = await hashPassword(newPassword);

    // Atualizar no banco (simulado)
    await updateAdminPassword(adminId, newPasswordHash);

    await logAdminAction(adminId, 'CHANGE_PASSWORD', { success: true }, true);

    res.json({
      success: true,
      message: 'Senha alterada com sucesso',
    });
  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao alterar senha',
    });
  }
});

/**
 * GET /api/admin/auth/verify
 * Verificar token
 */
router.get('/auth/verify', verifyAdminToken, (req: Request, res: Response) => {
  res.json({
    success: true,
    admin: req.admin,
  });
});

/**
 * POST /api/admin/auth/refresh-token
 * Renovar token
 */
router.post('/auth/refresh-token', verifyAdminToken, (req: Request, res: Response) => {
  try {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: 'Não autenticado',
      });
    }

    const newToken = generateAdminToken(req.admin);

    res.json({
      success: true,
      token: newToken,
    });
  } catch (error) {
    console.error('Erro ao renovar token:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao renovar token',
    });
  }
});

/**
 * Funções auxiliares (simuladas - conectar ao banco real)
 */

async function findAdminByEmail(email: string) {
  // Simulado - conectar ao banco real
  return {
    id: 'admin-1',
    email: 'admin@tradingbot.com',
    name: 'Admin',
    password_hash: '$2a$10$...', // Hash bcrypt
    role: 'super_admin' as const,
    permissions: ['read:dashboard', 'write:settings', 'manage:users'],
    is_active: true,
  };
}

async function findAdminById(id: string) {
  // Simulado - conectar ao banco real
  return {
    id,
    email: 'admin@tradingbot.com',
    name: 'Admin',
    password_hash: '$2a$10$...', // Hash bcrypt
    role: 'super_admin' as const,
    permissions: ['read:dashboard', 'write:settings', 'manage:users'],
    is_active: true,
  };
}

async function updateAdminPassword(id: string, newHash: string) {
  // Simulado - conectar ao banco real
  console.log(`Senha atualizada para admin ${id}`);
}

export default router;

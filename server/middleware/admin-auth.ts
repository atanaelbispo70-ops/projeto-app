/**
 * Admin Authentication Middleware
 * Proteção segura para endpoints administrativos
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Interface para usuário admin
interface AdminUser {
  id: string;
  email: string;
  role: 'admin' | 'super_admin';
  permissions: string[];
}

// Interface para requisição autenticada
declare global {
  namespace Express {
    interface Request {
      admin?: AdminUser;
      adminToken?: string;
    }
  }
}

const JWT_SECRET = process.env.JWT_ADMIN_SECRET || 'your-super-secret-key-change-in-production';
const JWT_EXPIRY = '24h';

/**
 * Middleware: Verificar token JWT
 */
export function verifyAdminToken(req: Request, res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Token não fornecido',
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as AdminUser;
    req.admin = decoded;
    req.adminToken = token;

    next();
  } catch (error) {
    console.error('Erro ao verificar token:', error);
    return res.status(401).json({
      success: false,
      error: 'Token inválido ou expirado',
    });
  }
}

/**
 * Middleware: Verificar permissões específicas
 */
export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: 'Não autenticado',
      });
    }

    if (!req.admin.permissions.includes(permission) && req.admin.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        error: 'Permissão insuficiente',
      });
    }

    next();
  };
}

/**
 * Middleware: Apenas Super Admin
 */
export function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.admin) {
    return res.status(401).json({
      success: false,
      error: 'Não autenticado',
    });
  }

  if (req.admin.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      error: 'Apenas super admin pode acessar',
    });
  }

  next();
}

/**
 * Gerar token JWT
 */
export function generateAdminToken(admin: AdminUser): string {
  return jwt.sign(admin, JWT_SECRET, {
    expiresIn: JWT_EXPIRY,
  });
}

/**
 * Fazer hash de senha
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Comparar senha
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Extrair token do header
 */
function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Validar força da senha
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 12) {
    errors.push('Senha deve ter pelo menos 12 caracteres');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Senha deve conter letras maiúsculas');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Senha deve conter letras minúsculas');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Senha deve conter números');
  }

  if (!/[!@#$%^&*]/.test(password)) {
    errors.push('Senha deve conter caracteres especiais (!@#$%^&*)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Gerar senha temporária
 */
export function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';

  for (let i = 0; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return password;
}

/**
 * Registrar tentativa de login falhada
 */
export async function logFailedLoginAttempt(email: string, reason: string) {
  try {
    console.log(`[SECURITY] Failed login attempt for ${email}: ${reason}`);
    // Aqui você pode adicionar lógica para armazenar em banco de dados
    // para detectar ataques de força bruta
  } catch (error) {
    console.error('Erro ao registrar tentativa de login:', error);
  }
}

/**
 * Registrar ação administrativa
 */
export async function logAdminAction(
  adminId: string,
  action: string,
  details: Record<string, any>,
  success: boolean
) {
  try {
    console.log(`[ADMIN] ${adminId} - ${action} - ${success ? 'SUCCESS' : 'FAILED'}`);
    console.log('Details:', details);
    // Aqui você pode adicionar lógica para armazenar em banco de dados
  } catch (error) {
    console.error('Erro ao registrar ação:', error);
  }
}

export default {
  verifyAdminToken,
  requirePermission,
  requireSuperAdmin,
  generateAdminToken,
  hashPassword,
  comparePassword,
  validatePasswordStrength,
  generateTemporaryPassword,
  logFailedLoginAttempt,
  logAdminAction,
};

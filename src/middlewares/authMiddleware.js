import jwt from 'jsonwebtoken';

export function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ mensagem: 'Autenticação indisponível no momento.' });
  }

  const tokenMatch = typeof authHeader === 'string'
    ? authHeader.match(/^Bearer\s+([^\s]+)$/i)
    : null;

  if (!tokenMatch) {
    return res.status(401).json({ mensagem: 'Acesso negado. Token não fornecido.' });
  }

  try {
    const decoded = jwt.verify(tokenMatch[1], process.env.JWT_SECRET);
    req.usuario = decoded; // { id, email, tipo, perfil_id }
    return next();
  } catch {
    return res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
  }
}

export function tokenOpcional(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ mensagem: 'Autenticação indisponível no momento.' });
  }

  const tokenMatch = authHeader.match(/^Bearer\s+([^\s]+)$/i);
  if (!tokenMatch) {
    return res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
  }

  try {
    req.usuario = jwt.verify(tokenMatch[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
  }

  return next();
}

export function exigirTipo(...tiposPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !tiposPermitidos.includes(req.usuario.tipo)) {
      return res.status(403).json({ mensagem: 'Permissão insuficiente para este tipo de perfil.' });
    }
    return next();
  };
}
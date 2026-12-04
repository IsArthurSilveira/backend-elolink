import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';

function gerarToken(payload) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET precisa ter pelo menos 32 caracteres.');
  }
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
}

export async function register(req, res) {
  try {
    const {
      nome,
      email,
      senha,
      tipo, // 'startup' ou 'investidor'
      nome_fantasia,
      tipo_investidor,
      aceito_lgpd
    } = req.body;

    if (
      typeof nome !== 'string' ||
      !nome.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof senha !== 'string' ||
      !tipo
    ) {
      return res.status(400).json({ mensagem: 'Nome, e-mail, senha e tipo (startup ou investidor) são obrigatórios.' });
    }

    if (!['startup', 'investidor'].includes(tipo)) {
      return res.status(400).json({ mensagem: 'Tipo inválido. Use "startup" ou "investidor".' });
    }

    if (senha.length < 8) {
      return res.status(400).json({ mensagem: 'A senha deve ter pelo menos 8 caracteres.' });
    }

    if (aceito_lgpd !== true) {
      return res.status(400).json({ mensagem: 'É necessário aceitar os termos de uso e privacidade.' });
    }

    const emailNormalizado = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
      return res.status(400).json({ mensagem: 'Informe um e-mail válido.' });
    }

    const { data: existente, error: erroBusca } = await supabase
      .from('usuarios')
      .select('id')
      .eq('email', emailNormalizado)
      .maybeSingle();

    if (erroBusca) throw erroBusca;
    if (existente) {
      return res.status(409).json({ mensagem: 'Este e-mail já está cadastrado.' });
    }

    const senha_hash = await bcrypt.hash(senha, 10);

    const { data: usuario, error: erroUsuario } = await supabase
      .from('usuarios')
      .insert([{ nome: nome.trim(), email: emailNormalizado, senha_hash, tipo, status: 'ativo' }])
      .select('id, nome, email, tipo, status, criado_em')
      .single();

    if (erroUsuario) throw erroUsuario;

    let perfilId = null;

    if (tipo === 'startup') {
      const { data: startup, error: erroStartup } = await supabase
        .from('startups')
        .insert([{ usuario_id: usuario.id, nome_fantasia: nome_fantasia || nome }])
        .select('id')
        .single();

      if (erroStartup) {
        const { error: erroRollback } = await supabase.from('usuarios').delete().eq('id', usuario.id);
        if (erroRollback) console.error('Falha ao remover usuário após erro no cadastro:', erroRollback);
        throw erroStartup;
      }
      perfilId = startup.id;
    } else {
      const { data: investidor, error: erroInvestidor } = await supabase
        .from('investidores')
        .insert([{ usuario_id: usuario.id, tipo_investidor: tipo_investidor || 'anjo', perfil_publico: true }])
        .select('id')
        .single();

      if (erroInvestidor) {
        const { error: erroRollback } = await supabase.from('usuarios').delete().eq('id', usuario.id);
        if (erroRollback) console.error('Falha ao remover usuário após erro no cadastro:', erroRollback);
        throw erroInvestidor;
      }
      perfilId = investidor.id;
    }

    if (aceito_lgpd) {
      const { error: erroConsentimento } = await supabase.from('consentimentos_lgpd').insert([{
        usuario_id: usuario.id,
        tipo_consentimento: 'termos_uso_e_privacidade',
        versao_termo: '1.0',
        aceito: true
      }]);
      if (erroConsentimento) {
        const tabelaPerfil = tipo === 'startup' ? 'startups' : 'investidores';
        const { error: erroPerfilRollback } = await supabase
          .from(tabelaPerfil)
          .delete()
          .eq('usuario_id', usuario.id);
        const { error: erroUsuarioRollback } = await supabase
          .from('usuarios')
          .delete()
          .eq('id', usuario.id);
        if (erroPerfilRollback || erroUsuarioRollback) {
          console.error('Falha ao desfazer cadastro após erro no consentimento:', {
            erroPerfilRollback,
            erroUsuarioRollback
          });
        }
        throw erroConsentimento;
      }
    }

    const token = gerarToken({
      id: usuario.id,
      email: usuario.email,
      tipo: usuario.tipo,
      perfil_id: perfilId
    });

    return res.status(201).json({
      mensagem: 'Cadastro realizado com sucesso',
      user: { ...usuario, perfil_id: perfilId },
      token
    });

  } catch (err) {
    if (err?.code === '23505') {
      return res.status(409).json({ mensagem: 'Este e-mail já está cadastrado.' });
    }
    console.error('Erro ao cadastrar usuário:', err);
    return res.status(500).json({ mensagem: 'Erro ao cadastrar usuário.' });
  }
}

export async function login(req, res) {
  try {
    const { email, senha } = req.body;

    if (typeof email !== 'string' || !email.trim() || typeof senha !== 'string' || !senha) {
      return res.status(400).json({ mensagem: 'E-mail e senha são obrigatórios' });
    }

    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('id, nome, email, senha_hash, tipo, status')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();

    if (error) throw error;

    if (!usuario) {
      return res.status(401).json({ mensagem: 'E-mail ou senha incorretos. Faça o cadastro primeiro.' });
    }

    if (usuario.status !== 'ativo') {
      return res.status(403).json({ mensagem: 'Esta conta está inativa.' });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);

    if (!senhaValida) {
      return res.status(401).json({ mensagem: 'E-mail ou senha incorretos. Faça o cadastro primeiro.' });
    }

    const tabelaPerfil = usuario.tipo === 'startup' ? 'startups' : 'investidores';

    const { data: perfil, error: erroPerfil } = await supabase
      .from(tabelaPerfil)
      .select('id')
      .eq('usuario_id', usuario.id)
      .maybeSingle();
    if (erroPerfil) throw erroPerfil;

    const userSemSenha = {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      tipo: usuario.tipo,
      status: usuario.status,
      perfil_id: perfil?.id || null
    };

    const token = gerarToken({
      id: usuario.id,
      email: usuario.email,
      tipo: usuario.tipo,
      perfil_id: userSemSenha.perfil_id
    });

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso',
      user: userSemSenha,
      token
    });

  } catch (err) {
    console.error('Erro ao realizar login:', err);
    return res.status(500).json({ mensagem: 'Erro ao realizar login.' });
  }
}

export async function me(req, res) {
  try {
    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('id, nome, email, tipo, status, criado_em')
      .eq('id', req.usuario.id)
      .single();

    if (error) throw error;
    if (usuario.status !== 'ativo') {
      return res.status(403).json({ mensagem: 'Esta conta está inativa.' });
    }

    return res.status(200).json({
      user: { ...usuario, perfil_id: req.usuario.perfil_id }
    });

  } catch (err) {
    console.error('Erro ao buscar usuário logado:', err);
    return res.status(500).json({ mensagem: 'Erro ao buscar usuário logado.' });
  }
}

export async function atualizarMe(req, res) {
  try {
    const nome = req.body?.nome;
    if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 120) {
      return res.status(400).json({ mensagem: 'Informe um nome válido de até 120 caracteres.' });
    }

    const { data: usuario, error } = await supabase
      .from('usuarios')
      .update({ nome: nome.trim() })
      .eq('id', req.usuario.id)
      .eq('status', 'ativo')
      .select('id, nome, email, tipo, status, criado_em')
      .maybeSingle();

    if (error) throw error;
    if (!usuario) return res.status(404).json({ mensagem: 'Usuário não encontrado ou inativo.' });

    return res.status(200).json({
      user: { ...usuario, perfil_id: req.usuario.perfil_id }
    });
  } catch (err) {
    console.error('Erro ao atualizar usuário logado:', err);
    return res.status(500).json({ mensagem: 'Erro ao atualizar usuário.' });
  }
}
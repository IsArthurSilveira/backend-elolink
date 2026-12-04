import { supabase } from '../config/supabase.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const POST_SELECT = '*, usuarios(id, nome, tipo)';

function isValidImageUrl(value) {
  if (value == null || value === '') return true;
  if (typeof value !== 'string' || value.length > 2048) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasValidTitle(value) {
  return value == null || (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= 150
  );
}

function hasValidContent(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 5000;
}

async function obterPostExistente(id) {
  const { data, error } = await supabase
    .from('posts')
    .select('id, usuario_id')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

function usuarioPodeEditar(post, usuario) {
  return usuario.tipo === 'admin' || post.usuario_id === usuario.id;
}

export async function listarPosts(req, res) {
  try {
    const usuarioId = req.query.usuario_id;
    if (usuarioId != null && (typeof usuarioId !== 'string' || !UUID_PATTERN.test(usuarioId))) {
      return res.status(400).json({ mensagem: 'usuario_id inválido.' });
    }

    let query = supabase
      .from('posts')
      .select(POST_SELECT)
      .order('criado_em', { ascending: false });

    if (usuarioId) query = query.eq('usuario_id', usuarioId);

    const { data, error } = await query;
    if (error) throw error;

    return res.status(200).json(data || []);
  } catch (err) {
    console.error('Erro ao listar posts:', err);
    return res.status(500).json({ mensagem: 'Erro ao listar posts.' });
  }
}

export async function obterPostPorId(req, res) {
  try {
    const { id } = req.params;
    if (!UUID_PATTERN.test(id)) return res.status(400).json({ mensagem: 'ID do post inválido.' });

    const { data, error } = await supabase
      .from('posts')
      .select(POST_SELECT)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ mensagem: 'Post não encontrado.' });

    return res.status(200).json(data);
  } catch (err) {
    console.error('Erro ao buscar post:', err);
    return res.status(500).json({ mensagem: 'Erro ao buscar post.' });
  }
}

export async function criarPost(req, res) {
  try {
    const { titulo, conteudo, imagem_url } = req.body || {};
    if (!hasValidContent(conteudo)) {
      return res.status(400).json({ mensagem: 'O conteúdo é obrigatório e deve ter até 5000 caracteres.' });
    }
    if (!hasValidTitle(titulo)) {
      return res.status(400).json({ mensagem: 'O título deve ter até 150 caracteres.' });
    }
    if (!isValidImageUrl(imagem_url)) {
      return res.status(400).json({ mensagem: 'A imagem deve usar uma URL HTTP ou HTTPS válida.' });
    }

    const { data, error } = await supabase
      .from('posts')
      .insert([{
        usuario_id: req.usuario.id,
        titulo: typeof titulo === 'string' ? titulo.trim() : null,
        conteudo: conteudo.trim(),
        imagem_url: imagem_url || null
      }])
      .select(POST_SELECT)
      .single();

    if (error) throw error;

    return res.status(201).json({ mensagem: 'Post criado com sucesso.', data });
  } catch (err) {
    console.error('Erro ao criar post:', err);
    return res.status(500).json({ mensagem: 'Erro ao criar post.' });
  }
}

export async function atualizarPost(req, res) {
  try {
    const { id } = req.params;
    if (!UUID_PATTERN.test(id)) return res.status(400).json({ mensagem: 'ID do post inválido.' });

    const body = req.body || {};
    const fields = ['titulo', 'conteudo', 'imagem_url'];
    const providedFields = fields.filter((field) => Object.hasOwn(body, field));
    if (providedFields.length === 0 || Object.keys(body).some((field) => !fields.includes(field))) {
      return res.status(400).json({ mensagem: 'Informe ao menos um campo válido para atualizar.' });
    }
    if (Object.hasOwn(body, 'titulo') && !hasValidTitle(body.titulo)) {
      return res.status(400).json({ mensagem: 'O título deve ter até 150 caracteres.' });
    }
    if (Object.hasOwn(body, 'conteudo') && !hasValidContent(body.conteudo)) {
      return res.status(400).json({ mensagem: 'O conteúdo é obrigatório e deve ter até 5000 caracteres.' });
    }
    if (Object.hasOwn(body, 'imagem_url') && !isValidImageUrl(body.imagem_url)) {
      return res.status(400).json({ mensagem: 'A imagem deve usar uma URL HTTP ou HTTPS válida.' });
    }

    const post = await obterPostExistente(id);
    if (!post) return res.status(404).json({ mensagem: 'Post não encontrado.' });
    if (!usuarioPodeEditar(post, req.usuario)) {
      return res.status(403).json({ mensagem: 'Você não pode editar o post de outro usuário.' });
    }

    const updates = {};
    providedFields.forEach((field) => {
      const value = body[field];
      updates[field] = typeof value === 'string'
        ? (field === 'imagem_url' && value === '' ? null : value.trim())
        : value;
    });
    updates.atualizado_em = new Date().toISOString();

    const { data, error } = await supabase
      .from('posts')
      .update(updates)
      .eq('id', id)
      .select(POST_SELECT)
      .single();

    if (error) throw error;

    return res.status(200).json({ mensagem: 'Post atualizado com sucesso.', data });
  } catch (err) {
    console.error('Erro ao atualizar post:', err);
    return res.status(500).json({ mensagem: 'Erro ao atualizar post.' });
  }
}

export async function deletarPost(req, res) {
  try {
    const { id } = req.params;
    if (!UUID_PATTERN.test(id)) return res.status(400).json({ mensagem: 'ID do post inválido.' });

    const post = await obterPostExistente(id);
    if (!post) return res.status(404).json({ mensagem: 'Post não encontrado.' });
    if (!usuarioPodeEditar(post, req.usuario)) {
      return res.status(403).json({ mensagem: 'Você não pode remover o post de outro usuário.' });
    }

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return res.status(200).json({ mensagem: 'Post removido com sucesso.' });
  } catch (err) {
    console.error('Erro ao remover post:', err);
    return res.status(500).json({ mensagem: 'Erro ao remover post.' });
  }
}

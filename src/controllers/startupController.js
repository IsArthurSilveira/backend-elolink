import { supabase } from '../config/supabase.js';

function converterValorInvestimento(valor) {
  if (valor === undefined || valor === null || valor === '') return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;

  const texto = String(valor).trim().toLowerCase();
  const match = texto.match(/[\d.,]+/);
  if (!match) return null;

  let [numeroStr] = match;

  if (numeroStr.includes(',') && numeroStr.includes('.')) {
    numeroStr = numeroStr.replace(/\./g, '').replace(',', '.');
  } else if (numeroStr.includes(',')) {
    numeroStr = numeroStr.replace(',', '.');
  }

  const base = parseFloat(numeroStr);
  if (Number.isNaN(base)) return null;

  if (texto.includes('m')) return base * 1_000_000;
  if (texto.includes('k')) return base * 1_000;

  return base;
}

function formatarStartup(s) {
  const segmentoPrincipal = s.startup_segmentos?.find((item) => item.principal)?.segmentos?.nome || s.startup_segmentos?.[0]?.segmentos?.nome || null;

  return {
    ...s,
    name: s.nome_fantasia,
    companyName: s.nome_fantasia,
    stage: s.estagio,
    targetAsk: s.investimento_pretendido,
    setor: segmentoPrincipal,
    location: s.cidade ? `${s.cidade}${s.uf ? ` - ${s.uf}` : ''}` : null,
    bio: s.descricao
  };
}

export async function obterStartups(req, res) {
  try {
    const { data, error } = await supabase
      .from('startups')
      .select(`
        id,
        usuario_id,
        nome_fantasia,
        cnpj,
        descricao,
        estagio,
        investimento_pretendido,
        cidade,
        uf,
        criado_em,
        usuarios (
          id,
          nome
        ),
        startup_segmentos (
          principal,
          segmentos (
            id,
            nome
          )
        )
      `)
      .order('criado_em', { ascending: false });

    if (error) throw error;

    return res.status(200).json((data || []).map(formatarStartup));
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao listar startups', erro: err.message });
  }
}

export async function obterStartupPorId(req, res) {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('startups')
      .select(`
        id,
        usuario_id,
        nome_fantasia,
        cnpj,
        descricao,
        estagio,
        investimento_pretendido,
        cidade,
        uf,
        criado_em,
        usuarios (
          id,
          nome
        ),
        startup_segmentos (
          principal,
          segmentos (
            id,
            nome
          )
        )
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ mensagem: 'Startup não encontrada' });
    }

    return res.status(200).json(formatarStartup(data));
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao buscar startup', erro: err.message });
  }
}

export async function cadastrarStartup(req, res) {
  try {
    const {
      name,
      nome,
      companyName,
      nome_fantasia,
      cnpj,
      stage,
      estagio,
      targetAsk,
      investimento_pretendido,
      cidade,
      uf,
      bio,
      descricao
    } = req.body;

    const nomeUsuario = name || nome;
    const nomeFantasiaFinal = nome_fantasia || companyName || nomeUsuario;

    if (!nomeFantasiaFinal?.trim()) {
      return res.status(400).json({ mensagem: 'Nome Fantasia é obrigatório.' });
    }

    const investimentoNumerico = converterValorInvestimento(investimento_pretendido ?? targetAsk);

    const { data: startup, error: erroStartup } = await supabase
      .from('startups')
      .upsert([{
        usuario_id: req.usuario.id,
        nome_fantasia: nomeFantasiaFinal,
        cnpj: cnpj || null,
        descricao: descricao || bio || 'Nova startup cadastrada',
        estagio: estagio || stage || 'Pré-Semente',
        investimento_pretendido: investimentoNumerico,
        cidade: cidade || 'Recife',
        uf: uf || 'PE'
      }], { onConflict: 'usuario_id' })
      .select('*')
      .single();

    if (erroStartup) throw erroStartup;

    return res.status(201).json({
      mensagem: 'Perfil da startup atualizado com sucesso.',
      data: {
        ...startup,
        name: startup.nome_fantasia,
        companyName: startup.nome_fantasia,
        stage: startup.estagio,
        targetAsk: targetAsk || startup.investimento_pretendido,
        location: `${startup.cidade || 'Recife'} - ${startup.uf || 'PE'}`,
        bio: startup.descricao
      }
    });
  } catch (err) {
    console.error('Erro ao atualizar perfil de startup:', err);
    return res.status(500).json({ mensagem: 'Erro ao atualizar perfil de startup.' });
  }
}

export async function deletarStartup(req, res) {
  try {
    const { id } = req.params;

    let ownershipQuery = supabase.from('startups').select('id').eq('id', id);
    if (req.usuario.tipo !== 'admin') {
      ownershipQuery = ownershipQuery.eq('usuario_id', req.usuario.id);
    }
    const { data: ownedStartup, error: ownershipError } = await ownershipQuery.maybeSingle();
    if (ownershipError) throw ownershipError;
    if (!ownedStartup) {
      return res.status(404).json({ mensagem: 'Startup não encontrada.' });
    }

    const { data, error } = await supabase
      .from('startups')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) throw error;

    if (!data || data.length === 0) {
      return res.status(404).json({ mensagem: 'Startup não encontrada' });
    }

    return res.status(200).json({ mensagem: 'Startup removida com sucesso' });
  } catch (err) {
    console.error('Erro ao remover startup:', err);
    return res.status(500).json({ mensagem: 'Erro ao remover startup.' });
  }
}
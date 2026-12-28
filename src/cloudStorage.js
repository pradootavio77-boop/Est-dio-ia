import { supabase } from './supabase.js';

export async function buscarPersonagens(userId) {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, dados')
    .eq('user_id', userId);

  if (error) throw error;

  return (data || []).map(item => ({
    ...item.dados,
    id: item.id
  }));
}

export async function salvarPersonagens(userId, personagens) {
  if (!userId) throw new Error('Usuário não identificado.');

  const registros = personagens.map(personagem => ({
    id: String(personagem.id),
    user_id: userId,
    dados: personagem
  }));

  if (registros.length) {
    const { error } = await supabase
      .from('personagens')
      .upsert(registros, { onConflict: 'id' });

    if (error) throw error;
  }

  const ids = registros.map(item => item.id);

  let consulta = supabase
    .from('personagens')
    .delete()
    .eq('user_id', userId);

  if (ids.length) {
    const idsSeguros = ids
      .map(id => `"${String(id).replace(/"/g, '\\"')}"`)
      .join(',');
    consulta = consulta.not('id', 'in', `(${idsSeguros})`);
  }

  const { error } = await consulta;

  if (error) throw error;
}

export async function buscarProjetos(userId) {
  const { data, error } = await supabase
    .from('projetos')
    .select('*')
    .eq('user_id', userId)
    .order('atualizado_em', { ascending: false });

  if (error) throw error;

  return data || [];
}

export async function salvarProjeto(userId, titulo, dados) {
  const { data, error } = await supabase
    .from('projetos')
    .insert({
      user_id: userId,
      titulo,
      dados,
      atualizado_em: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

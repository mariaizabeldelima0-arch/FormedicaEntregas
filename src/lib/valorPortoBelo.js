// Regra de valor do Bruno em Porto Belo, sempre olhando o mesmo dia e período:
//  - tem entrega em Itapema no período        -> R$ 50
//  - sem Itapema e só 1 entrega em Porto Belo -> R$ 90
//  - sem Itapema e 2 ou mais em Porto Belo    -> R$ 50 cada (a confirmar com o Bruno)

export const VALOR_COM_ITAPEMA = 50;
export const VALOR_SEM_ITAPEMA = 90;
export const VALOR_VARIAS_EM_PORTO_BELO = 50; // a confirmar com o Bruno

// Entregas com data anterior a esta continuam na tabela antiga, para não
// mudar valores que já foram acertados com o Bruno
export const INICIO_DA_REGRA = '2026-12-30';

// Valores que o próprio sistema preenche (antigos e novos). Só estes são
// recalculados: um valor diferente foi digitado à mão e fica como está
const VALORES_DO_SISTEMA = [30, 60, VALOR_COM_ITAPEMA, VALOR_SEM_ITAPEMA, VALOR_VARIAS_EM_PORTO_BELO];

export const regraPortoBeloVale = (data) => !!data && data.slice(0, 10) >= INICIO_DA_REGRA;

// regioes: a região de cada entrega do Bruno no dia e período, contando a própria
export function valorPortoBelo(regioes) {
  if (regioes.includes('ITAPEMA')) return VALOR_COM_ITAPEMA;
  const emPortoBelo = regioes.filter(r => r === 'PORTO BELO').length;
  return emPortoBelo > 1 ? VALOR_VARIAS_EM_PORTO_BELO : VALOR_SEM_ITAPEMA;
}

// Corrige no banco o valor das entregas de Porto Belo de um dia e período.
// Chamar depois de criar, editar, excluir ou duplicar um romaneio do Bruno.
export async function ajustarPortoBelo(supabase, { motoboyId, data, periodo, ignorarId }) {
  if (!motoboyId || !periodo || !regraPortoBeloVale(data)) return;

  const { data: entregas, error } = await supabase
    .from('entregas')
    .select('id, regiao, valor')
    .eq('motoboy_id', motoboyId)
    .eq('data_entrega', data.slice(0, 10))
    .eq('periodo', periodo);
  if (error) throw error;

  const valor = valorPortoBelo((entregas || []).map(e => e.regiao));

  const aCorrigir = (entregas || []).filter(entrega =>
    entrega.regiao === 'PORTO BELO' && entrega.id !== ignorarId &&
    entrega.valor !== valor && VALORES_DO_SISTEMA.includes(entrega.valor)
  );

  const respostas = await Promise.all(aCorrigir.map(entrega =>
    supabase.from('entregas').update({ valor }).eq('id', entrega.id)
  ));
  const comErro = respostas.find(r => r.error);
  if (comErro) throw comErro.error;
}

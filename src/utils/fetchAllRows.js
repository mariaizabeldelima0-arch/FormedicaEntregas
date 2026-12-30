/**
 * Busca todas as linhas de uma query Supabase contornando o limite padrão de 1000 linhas.
 * @param {Function} builderFn - Função que recebe (from, to) e retorna a query Supabase com .range()
 * @returns {Promise<Array>} Todos os dados concatenados
 */
export async function fetchAllRows(builderFn) {
  const pageSize = 1000;
  let allData = [];
  let from = 0;

  while (true) {
    const { data, error } = await builderFn(from, from + pageSize - 1);
    if (error) throw error;
    allData = [...allData, ...(data || [])];
    if (!data || data.length < pageSize) break;
    from += pageSize;
  }

  return allData;
}

/**
 * Igual a fetchAllRows, mas pede várias páginas ao mesmo tempo.
 * A query precisa ter uma ordem sem empates (ex.: termine com .order('id')),
 * senão uma linha pode se repetir ou faltar entre as páginas.
 */
export async function fetchAllRowsParalelo(builderFn, simultaneas = 5) {
  const pageSize = 1000;
  let allData = [];
  let pagina = 0;

  while (true) {
    const respostas = await Promise.all(
      Array.from({ length: simultaneas }, (_, i) => {
        const from = (pagina + i) * pageSize;
        return builderFn(from, from + pageSize - 1);
      })
    );

    for (const { data, error } of respostas) {
      if (error) throw error;
      allData = allData.concat(data || []);
      if (!data || data.length < pageSize) return allData;
    }

    pagina += simultaneas;
  }
}

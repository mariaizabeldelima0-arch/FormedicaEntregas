import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/api/supabaseClient';
import { toast } from 'sonner';
import { CustomDropdown } from '@/components/CustomDropdown';
import { CustomDatePicker } from '@/components/CustomDatePicker';
import { CHAVE_PIX_CNPJ, romaneioAceitaPix } from '@/lib/pix';
import {
  ChevronLeft,
  Printer,
  Search,
  Calendar,
  Filter,
  X,
  FileText,
  Package,
  CheckSquare,
  Square,
  CheckCircle,
  Columns2,
  Files,
  Gift
} from 'lucide-react';

// Componente de impressão individual do romaneio (versão para tela)
function RomaneioCard({ romaneio, extraClass = '' }) {
  if (!romaneio) return null;

  const formatarData = (data) => {
    if (!data) return '-';
    const d = new Date(data + 'T12:00:00');
    return d.toLocaleDateString('pt-BR');
  };

  const isPago = romaneio.forma_pagamento !== 'Só Entregar' && (
    romaneio.pagamento_recebido || (romaneio.forma_pagamento &&
      romaneio.forma_pagamento.startsWith('Pago')
    )
  );

  return (
    <div className={`romaneio-card${extraClass}`} style={{ position: 'relative' }}>
      {/* Carimbo PAGO */}
      {isPago && (
        <div className="carimbo-pago" style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%) rotate(-25deg)',
          fontSize: '50px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          color: '#000',
          border: '5px solid #000',
          padding: '5px 25px',
          opacity: 0.2,
          pointerEvents: 'none',
          zIndex: 10,
          letterSpacing: '5px'
        }}>
          PAGO
        </div>
      )}

      {/* Logo e Titulo */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
        <img src={`${import.meta.env.BASE_URL}logo-formedica.png`} alt="Formédica" style={{ width: '100px', height: 'auto', marginBottom: '5px' }} />
        <h2 style={{ fontSize: '22px', fontWeight: 'bold', margin: 0 }}>ROMANEIO DE ENTREGA</h2>
      </div>

      {/* Layout de duas colunas */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>

        {/* Coluna esquerda: DADOS DA ENTREGA + ENDEREÇO DE ENTREGA */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ border: '1px solid #000', padding: '8px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '5px', borderBottom: '1px solid #000', paddingBottom: '3px' }}>DADOS DA ENTREGA</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', marginBottom: '3px' }}>
              <span>N. Requisição:</span>
              <span style={{ fontWeight: 'bold', textAlign: 'right' }}>#{romaneio.requisicao || '0000'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', marginBottom: '3px' }}>
              <span>Data:</span>
              <span style={{ textAlign: 'right' }}>{formatarData(romaneio.data_entrega)} - {romaneio.periodo || '-'}</span>
            </div>
            {(romaneio.horario_entrega || romaneio.observacoes?.match(/^\|\|H:(.*?)\|\|/)?.[1]) && (
              <div style={{ fontSize: '15px', marginBottom: '3px', fontWeight: 'bold', border: '2px solid #000', padding: '3px 8px', display: 'inline-block' }}>
                HORÁRIO: {(romaneio.horario_entrega || romaneio.observacoes.match(/^\|\|H:(.*?)\|\|/)[1]).toUpperCase()}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', marginBottom: '3px' }}>
              <span>Motoboy:</span>
              <span style={{ textAlign: 'right' }}>{romaneio.motoboy?.nome || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px' }}>
              <span>Atendente:</span>
              <span style={{ textAlign: 'right' }}>{romaneio.atendente_nome || '-'}</span>
            </div>
          </div>

          <div style={{ border: '1px solid #000', padding: '8px', flex: 1 }}>
            <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '5px', borderBottom: '1px solid #000', paddingBottom: '3px' }}>ENDERECO DE ENTREGA</div>
            <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '2px' }}>
              {romaneio.endereco?.logradouro || '-'}, {romaneio.endereco?.numero || 'S/N'}
            </div>
            <div style={{ fontSize: '15px', marginBottom: '2px' }}>
              {romaneio.endereco?.bairro || '-'} - {romaneio.endereco?.cidade || romaneio.regiao || '-'}
            </div>
            {romaneio.endereco?.complemento && (
              <div style={{ fontSize: '15px' }}>Compl.: {romaneio.endereco.complemento}</div>
            )}
          </div>
        </div>

        {/* Coluna direita: CLIENTE + PAGAMENTO + OBSERVAÇÕES */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ border: '1px solid #000', padding: '8px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '5px', borderBottom: '1px solid #000', paddingBottom: '3px' }}>CLIENTE{romaneio.clientesAdicionais?.length > 0 ? 'S' : ''}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', borderBottom: '1px solid #ccc', paddingBottom: '3px', marginBottom: '3px' }}>
              <span>Nome:</span>
              <span style={{ textAlign: 'right' }}>{romaneio.cliente?.nome || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', borderBottom: romaneio.clientesAdicionais?.length > 0 ? '1px solid #ccc' : 'none', paddingBottom: '3px', marginBottom: romaneio.clientesAdicionais?.length > 0 ? '3px' : '0' }}>
              <span>Telefone:</span>
              <span style={{ textAlign: 'right' }}>{romaneio.cliente?.telefone || '-'}</span>
            </div>
            {romaneio.clientesAdicionais?.length > 0 && romaneio.clientesAdicionais.map((cliente, idx) => (
              <div key={idx} style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px dashed #aaa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', borderBottom: '1px solid #ccc', paddingBottom: '3px', marginBottom: '3px' }}>
                  <span>Nome:</span>
                  <span style={{ textAlign: 'right' }}>{cliente.nome}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px' }}>
                  <span>Telefone:</span>
                  <span style={{ textAlign: 'right' }}>{cliente.telefone || '-'}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ border: '1px solid #000', padding: '8px', flex: 1 }}>
            <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '5px', borderBottom: '1px solid #000', paddingBottom: '3px' }}>PAGAMENTO</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px' }}>
              <span>Forma de Pagamento:</span>
              <span style={{ textAlign: 'right' }}>{romaneio.forma_pagamento || '-'}</span>
            </div>

            {/* PIX da farmacia — so quando o valor ainda vai ser recebido */}
            {romaneioAceitaPix(romaneio.forma_pagamento) && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginTop: '8px',
                paddingTop: '8px',
                borderTop: '1px dashed #000'
              }}>
                <img
                  src={`${import.meta.env.BASE_URL}pix-qrcode.png`}
                  alt="QR Code do PIX da Formédica"
                  style={{ width: '92px', height: '92px', flexShrink: 0 }}
                />
                <div style={{ fontSize: '13px', lineHeight: 1.35 }}>
                  <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '3px' }}>PAGUE COM PIX</div>
                  <div>Chave tipo CNPJ</div>
                  {/* nowrap: o CNPJ tem que sair inteiro numa linha so */}
                  <div style={{ fontWeight: 'bold', fontSize: '13px', whiteSpace: 'nowrap' }}>{CHAVE_PIX_CNPJ}</div>
                </div>
              </div>
            )}
          </div>

          {romaneio.observacoes?.replace(/^\|\|H:.*?\|\|\s*/, '') && (
            <div style={{ border: '1px solid #000', padding: '8px' }}>
              <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '5px', borderBottom: '1px solid #000', paddingBottom: '3px' }}>OBSERVAÇÕES</div>
              <div style={{ fontSize: '15px' }}>{romaneio.observacoes.replace(/^\|\|H:.*?\|\|\s*/, '')}</div>
            </div>
          )}
        </div>
      </div>

      {/* Item Geladeira, Reter Receita e Coleta */}
      {(romaneio.item_geladeira || romaneio.buscar_receita || romaneio.coleta) && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          {romaneio.item_geladeira && (
            <div style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '8px',
              fontSize: '18px',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              border: '2px solid #000',
              background: '#fff'
            }}>
              <span>❄</span>
              <span>ITEM DE GELADEIRA</span>
              <span>❄</span>
            </div>
          )}
          {romaneio.buscar_receita && (
            <div style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '8px',
              fontSize: '18px',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              border: '2px solid #000',
              background: '#fff'
            }}>
              <FileText size={20} />
              <span>RETER RECEITA</span>
              <FileText size={20} />
            </div>
          )}
          {romaneio.coleta && (
            <div style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '8px',
              fontSize: '18px',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              border: '2px solid #000',
              background: '#fff'
            }}>
              <Package size={20} />
              <span>COLETA</span>
              <Package size={20} />
            </div>
          )}
        </div>
      )}

      {/* Valor a Cobrar, Valor a ser Recebido e Mandar Troco - lado a lado */}
      {romaneio.valor_venda > 0 && ['Receber Dinheiro', 'Receber Máquina', 'Pagar MP'].includes(romaneio.forma_pagamento) && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          <div style={{ flex: 1, background: '#fff', border: '2px solid #000', padding: '8px', textAlign: 'center', fontSize: '16px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
            TOTAL: R$ {romaneio.valor_venda.toFixed(2).replace('.', ',')}
          </div>
          {romaneio.precisa_troco && romaneio.valor_troco > 0 && (
            <div style={{ flex: 1, background: '#fff', border: '2px solid #000', padding: '8px', textAlign: 'center', fontSize: '16px', fontWeight: 'bold' }}>
              RECEBER: R$ {romaneio.valor_troco.toFixed(2).replace('.', ',')}
            </div>
          )}
          {romaneio.precisa_troco && romaneio.valor_troco > 0 && romaneio.valor_venda > 0 && (
            <div style={{ flex: 1, background: '#fff', border: '2px solid #000', padding: '8px', textAlign: 'center', fontSize: '16px', fontWeight: 'bold' }}>
              TROCO: R$ {(romaneio.valor_troco - romaneio.valor_venda).toFixed(2).replace('.', ',')}
            </div>
          )}
        </div>
      )}

      {/* Brinde - separado por linha pontilhada para recorte */}
      {romaneio.enviar_brinde && (
        <div style={{ borderTop: '2px dashed #000', marginTop: '10px', paddingTop: '8px', textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '16px', fontWeight: 'bold', color: '#000' }}>
            <Gift size={18} />
            <span>BRINDE{romaneio.brinde_descricao ? `: ${romaneio.brinde_descricao}` : ''}</span>
            <Gift size={18} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function RomaneiosDoDia() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dataParam = searchParams.get('data');

  const [selectedDate, setSelectedDate] = useState(() => {
    if (dataParam) return dataParam;
    const saved = sessionStorage.getItem('romaneios_dia_data');
    if (saved) return saved;
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [romaneios, setRomaneios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState(() => {
    try {
      const saved = sessionStorage.getItem('romaneios_dia_filtros');
      return saved ? JSON.parse(saved) : { busca: '', motoboy: '', periodo: '', status: '' };
    } catch { return { busca: '', motoboy: '', periodo: '', status: '' }; }
  });
  const [showFiltros, setShowFiltros] = useState(false);
  const [modoImpressao, setModoImpressao] = useState(() => {
    // O padrao passou de "2 por pagina" para "pagina individual", que e o uso
    // mais frequente. Quem ja tinha mexido no botao tem a escolha antiga
    // guardada no navegador, e ela venceria o padrao novo — por isso ela e
    // limpa uma unica vez. Da proxima vez em diante, a escolha de cada pessoa
    // volta a ser respeitada normalmente.
    if (!localStorage.getItem('romaneios_modo_impressao_padrao_individual')) {
      localStorage.removeItem('romaneios_modo_impressao');
      localStorage.setItem('romaneios_modo_impressao_padrao_individual', '1');
    }
    return localStorage.getItem('romaneios_modo_impressao') || 'individual';
  });
  const [selecionados, setSelecionados] = useState(new Set());
  const [impressos, setImpressos] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('romaneios_impressos') || '[]'));
    } catch { return new Set(); }
  });

  // Carregar romaneios do dia
  const loadRomaneios = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('entregas')
        .select(`
          *,
          cliente:clientes(id, nome, telefone),
          endereco:enderecos(id, logradouro, numero, bairro, cidade, complemento),
          motoboy:motoboys(id, nome)
        `)
        .eq('tipo', 'moto')
        .eq('data_entrega', selectedDate)
        .order('periodo', { ascending: true });

      if (error) throw error;

      // Buscar os atendentes e os clientes adicionais de todas as entregas juntos
      const idsAtendentes = [...new Set((data || []).map(e => e.atendente_id).filter(Boolean))];
      const idsAdicionais = [...new Set((data || []).flatMap(e => e.clientes_adicionais || []))];
      const [resAtendentes, resAdicionais] = await Promise.all([
        idsAtendentes.length
          ? supabase.from('usuarios').select('id, usuario').in('id', idsAtendentes)
          : { data: [] },
        idsAdicionais.length
          ? supabase.from('clientes').select('id, nome, telefone').in('id', idsAdicionais)
          : { data: [] }
      ]);
      const atendentePorId = new Map((resAtendentes.data || []).map(u => [u.id, u.usuario]));
      const clientePorId = new Map((resAdicionais.data || []).map(c => [c.id, c]));

      // Processar dados
      const romaneiosProcessados = (data || []).map((entrega) => {
          // Priorizar snapshot de endereço
          const enderecoDisplay = entrega.endereco_logradouro
            ? {
                id: entrega.endereco_id,
                logradouro: entrega.endereco_logradouro,
                numero: entrega.endereco_numero,
                complemento: entrega.endereco_complemento,
                bairro: entrega.endereco_bairro,
                cidade: entrega.endereco_cidade
              }
            : entrega.endereco;

          const atendenteNome = atendentePorId.get(entrega.atendente_id) || entrega.atendente || null;

          const clientesAdicionais = (entrega.clientes_adicionais || [])
            .map(id => clientePorId.get(id))
            .filter(Boolean);

          return {
            ...entrega,
            endereco: enderecoDisplay,
            atendente_nome: atendenteNome,
            clientesAdicionais
          };
      });

      setRomaneios(romaneiosProcessados);
    } catch (error) {
      console.error('Erro ao carregar romaneios:', error);
      toast.error('Erro ao carregar romaneios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRomaneios();
  }, [selectedDate]);

  useEffect(() => {
    sessionStorage.setItem('romaneios_dia_data', selectedDate);
    sessionStorage.setItem('romaneios_dia_filtros', JSON.stringify(filtros));
  }, [selectedDate, filtros]);

  // Filtrar romaneios
  const romaneiosFiltrados = romaneios.filter(romaneio => {
    // Busca geral
    if (filtros.busca) {
      const busca = filtros.busca.toLowerCase();
      const matchCliente = romaneio.cliente?.nome?.toLowerCase().includes(busca);
      const matchRequisicao = romaneio.requisicao?.toLowerCase().includes(busca);
      const matchEndereco = romaneio.endereco?.logradouro?.toLowerCase().includes(busca) ||
                           romaneio.endereco?.bairro?.toLowerCase().includes(busca) ||
                           romaneio.endereco?.cidade?.toLowerCase().includes(busca) ||
                           romaneio.endereco?.complemento?.toLowerCase().includes(busca);
      const matchMotoboy = romaneio.motoboy?.nome?.toLowerCase().includes(busca);
      const matchAtendente = romaneio.atendente_nome?.toLowerCase().includes(busca);
      const matchTelefone = romaneio.cliente?.telefone?.toLowerCase().includes(busca);

      if (!matchCliente && !matchRequisicao && !matchEndereco && !matchMotoboy && !matchAtendente && !matchTelefone) {
        return false;
      }
    }

    // Filtro motoboy
    if (filtros.motoboy && romaneio.motoboy?.nome !== filtros.motoboy) {
      return false;
    }

    // Filtro período
    if (filtros.periodo && romaneio.periodo !== filtros.periodo) {
      return false;
    }

    // Filtro status
    if (filtros.status && romaneio.status !== filtros.status) {
      return false;
    }

    return true;
  });

  // Obter lista única de motoboys
  const motoboys = [...new Set(romaneios.map(r => r.motoboy?.nome).filter(Boolean))];

  // Seleção de romaneios
  const toggleSelecionado = (id) => {
    setSelecionados(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selecionarTodos = () => {
    setSelecionados(new Set(romaneiosFiltrados.map(r => r.id)));
  };

  const deselecionarTodos = () => {
    setSelecionados(new Set());
  };

  const alternarModoImpressao = () => {
    const novoModo = modoImpressao === 'duas-por-pagina' ? 'individual' : 'duas-por-pagina';
    setModoImpressao(novoModo);
    localStorage.setItem('romaneios_modo_impressao', novoModo);
  };

  // Imprimir selecionados (ou todos se nenhum selecionado)
  const handlePrint = () => {
    const idsParaImprimir = selecionados.size > 0
      ? [...selecionados]
      : romaneiosFiltrados.map(r => r.id);

    const marcarComoImpressos = async () => {
      const novosImpressos = new Set(impressos);
      idsParaImprimir.forEach(id => novosImpressos.add(id));
      setImpressos(novosImpressos);
      localStorage.setItem('romaneios_impressos', JSON.stringify([...novosImpressos]));

      await supabase
        .from('entregas')
        .update({ impresso: true, data_impressao: new Date().toISOString() })
        .in('id', idsParaImprimir);
    };

    const onAfterPrint = () => {
      window.removeEventListener('afterprint', onAfterPrint);
      setTimeout(async () => {
        if (window.confirm('A impressão foi realizada com sucesso?')) {
          await marcarComoImpressos();
          toast.success(`${idsParaImprimir.length} romaneio(s) marcado(s) como impresso(s)`);
        }
      }, 300);
    };

    window.addEventListener('afterprint', onAfterPrint);
    window.print();
  };

  // Formatar data para exibição
  const formatarDataExibicao = (data) => {
    const d = new Date(data + 'T12:00:00');
    return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  };

  return (
    <>
      {/* Estilos para impressão */}
      <style>{`
        @media print {
          @page {
            margin: 0;
          }
          .no-print {
            display: none !important;
          }
          .print-container {
            padding: 0 !important;
          }
          .romaneio-wrapper {
            break-inside: avoid;
          }
          .romaneio-wrapper.hide-print {
            display: none !important;
          }
          .romaneio-card {
            page-break-inside: avoid;
            border: 1px solid #000 !important;
            margin-bottom: 10px !important;
            padding: 10px !important;
            margin-left: 15px !important;
            margin-right: 15px !important;
          }
          .romaneio-card:first-child {
            margin-top: 15px !important;
          }
          .romaneios-grid {
            display: block !important;
          }
          .romaneios-grid > div {
            break-inside: avoid;
          }
          .checkbox-overlay {
            display: none !important;
          }
          ${modoImpressao === 'individual' ? `
          .romaneio-wrapper {
            page-break-after: always;
            break-after: page;
          }
          .romaneio-wrapper:last-child {
            page-break-after: auto;
            break-after: auto;
          }
          ` : ''}
        }

        @media screen {
          .romaneio-card {
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 15px;
            background: white;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          }
          .romaneio-card.impresso {
            border: 3px solid #457bba !important;
            box-shadow: 0 0 0 1px #457bba, 0 1px 3px rgba(0,0,0,0.1);
          }
          .romaneio-card.selecionado {
            outline: 3px solid #22c55e;
            outline-offset: 2px;
          }
        }
      `}</style>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        {/* Header */}
        <div className="no-print py-4 sm:py-8 shadow-sm" style={{
          background: 'linear-gradient(135deg, #457bba 0%, #890d5d 100%)'
        }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
              <div className="flex items-center gap-2 sm:gap-4">
                <button
                  onClick={() => navigate(-1)}
                  className="p-1.5 sm:p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </button>
                <div>
                  <h1 className="text-xl sm:text-3xl font-bold text-white">Romaneios do Dia</h1>
                  <p className="text-white/80 text-xs sm:text-sm mt-0.5 sm:mt-1">{formatarDataExibicao(selectedDate)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 pl-8 sm:pl-0">
                <button
                  onClick={alternarModoImpressao}
                  title={modoImpressao === 'duas-por-pagina' ? 'Modo atual: 2 romaneios por página. Clique para imprimir cada um em página individual.' : 'Modo atual: página individual por romaneio. Clique para imprimir 2 por página.'}
                  className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg font-semibold text-xs sm:text-sm text-white transition-colors"
                >
                  {modoImpressao === 'duas-por-pagina' ? (
                    <Columns2 size={16} className="sm:w-[18px] sm:h-[18px]" />
                  ) : (
                    <Files size={16} className="sm:w-[18px] sm:h-[18px]" />
                  )}
                  <span className="hidden sm:inline">
                    {modoImpressao === 'duas-por-pagina' ? '2 por página' : 'Página individual'}
                  </span>
                </button>
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white rounded-lg font-semibold text-xs sm:text-sm hover:bg-gray-100 transition-colors"
                  style={{ color: '#890d5d' }}
                >
                  <Printer size={16} className="sm:w-[18px] sm:h-[18px]" />
                  <span className="hidden sm:inline">
                    {selecionados.size > 0 ? `Imprimir Selecionados` : 'Imprimir Todos'}
                  </span>
                  <span className="sm:hidden">Imprimir</span>
                  <span>({selecionados.size > 0 ? selecionados.size : romaneiosFiltrados.length})</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="no-print max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              {/* Seletor de Data */}
              <div className="flex items-center gap-2">
                <CustomDatePicker
                  value={selectedDate}
                  onChange={setSelectedDate}
                  placeholder="Selecione a data"
                />
              </div>

              {/* Busca */}
              <div className="flex-1 relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={filtros.busca}
                  onChange={(e) => setFiltros({ ...filtros, busca: e.target.value })}
                  placeholder="Buscar requisição, atendente, telefone, cliente, endereço..."
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-2">
                {/* Botão Filtros */}
                <button
                  onClick={() => setShowFiltros(!showFiltros)}
                  className="flex items-center gap-2 px-3 sm:px-4 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                >
                  <Filter size={18} />
                  <span className="hidden sm:inline">Filtros</span>
                  {(filtros.motoboy || filtros.periodo || filtros.status) && (
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  )}
                </button>

                {/* Limpar Filtros */}
                {(filtros.busca || filtros.motoboy || filtros.periodo || filtros.status) && (
                  <button
                    onClick={() => setFiltros({ busca: '', motoboy: '', periodo: '', status: '' })}
                    className="flex items-center gap-1 px-3 py-2 text-sm text-slate-600 hover:text-slate-900"
                  >
                    <X size={16} />
                    <span className="hidden sm:inline">Limpar</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filtros Expandidos */}
            {showFiltros && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-4 pt-4 border-t border-slate-200">
                <CustomDropdown
                  options={[
                    { value: '', label: 'Todos Motoboys' },
                    ...motoboys.map(m => ({ value: m, label: m }))
                  ]}
                  value={filtros.motoboy}
                  onChange={(value) => setFiltros({ ...filtros, motoboy: value })}
                  placeholder="Todos Motoboys"
                />

                <CustomDropdown
                  options={[
                    { value: '', label: 'Todos Períodos' },
                    { value: 'Manhã', label: 'Manhã' },
                    { value: 'Tarde', label: 'Tarde' }
                  ]}
                  value={filtros.periodo}
                  onChange={(value) => setFiltros({ ...filtros, periodo: value })}
                  placeholder="Todos Períodos"
                />

                <CustomDropdown
                  options={[
                    { value: '', label: 'Todos Status' },
                    { value: 'Produzindo no Laboratório', label: 'Produção' },
                    { value: 'A Caminho', label: 'A Caminho' },
                    { value: 'Entregue', label: 'Entregue' }
                  ]}
                  value={filtros.status}
                  onChange={(value) => setFiltros({ ...filtros, status: value })}
                  placeholder="Todos Status"
                />
              </div>
            )}
          </div>
        </div>

        {/* Conteúdo */}
        <div className="print-container max-w-7xl mx-auto px-4 sm:px-6 pb-6 sm:pb-8">
          {loading ? (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
              <div className="inline-block w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-4"></div>
              <p className="text-slate-600">Carregando romaneios...</p>
            </div>
          ) : romaneiosFiltrados.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
              <FileText size={48} className="mx-auto mb-4 text-slate-300" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Nenhum romaneio encontrado</h3>
              <p className="text-slate-600">
                {filtros.busca || filtros.motoboy || filtros.periodo || filtros.status
                  ? 'Tente ajustar os filtros de busca'
                  : 'Não há romaneios para esta data'}
              </p>
            </div>
          ) : (
            <>
              {/* Filtro rápido por Motoboy */}
              <div className="no-print mb-3 flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-600 mr-1">Motoboy:</span>
                <button
                  onClick={() => setFiltros({ ...filtros, motoboy: '' })}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    !filtros.motoboy
                      ? 'bg-[#457bba] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Todos
                </button>
                {motoboys.map(m => (
                  <button
                    key={m}
                    onClick={() => setFiltros({ ...filtros, motoboy: filtros.motoboy === m ? '' : m })}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      filtros.motoboy === m
                        ? 'bg-[#457bba] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {/* Controles de seleção e contador */}
              <div className="no-print mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="text-sm text-slate-600">
                  Mostrando {romaneiosFiltrados.length} romaneio(s)
                  {selecionados.size > 0 && (
                    <span className="ml-2 text-green-600 font-medium">
                      • {selecionados.size} selecionado(s)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={selecionarTodos}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-slate-700"
                  >
                    <CheckSquare size={14} />
                    Selecionar Todos
                  </button>
                  {selecionados.size > 0 && (
                    <button
                      onClick={deselecionarTodos}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-slate-700"
                    >
                      <Square size={14} />
                      Limpar Seleção
                    </button>
                  )}
                </div>
              </div>

              {/* Grid de Romaneios - 2 por linha */}
              <div className="romaneios-grid" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '16px'
              }}>
                {romaneiosFiltrados.map((romaneio) => {
                  const isSelecionado = selecionados.has(romaneio.id);
                  const isImpresso = impressos.has(romaneio.id) || romaneio.impresso === true;
                  const hideOnPrint = selecionados.size > 0 && !isSelecionado;

                  return (
                    <div
                      key={romaneio.id}
                      className={`romaneio-wrapper${hideOnPrint ? ' hide-print' : ''}`}
                      style={{ position: 'relative', cursor: 'pointer' }}
                      onClick={() => toggleSelecionado(romaneio.id)}
                    >
                      {/* Checkbox overlay */}
                      <div className="checkbox-overlay no-print" style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        zIndex: 20,
                        background: 'white',
                        borderRadius: '4px',
                        padding: '2px'
                      }}>
                        {isSelecionado ? (
                          <CheckSquare size={24} className="text-green-500" />
                        ) : (
                          <Square size={24} className="text-slate-300" />
                        )}
                      </div>

                      {/* Badge impresso */}
                      {isImpresso && (
                        <div className="no-print" style={{
                          position: 'absolute',
                          top: '8px',
                          left: '8px',
                          zIndex: 20,
                          background: '#457bba',
                          color: 'white',
                          borderRadius: '4px',
                          padding: '2px 8px',
                          fontSize: '11px',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <CheckCircle size={12} />
                          Impresso
                        </div>
                      )}

                      <div className={`romaneio-card-inner`}>
                        <RomaneioCard
                          romaneio={romaneio}
                          extraClass={`${isSelecionado ? ' selecionado' : ''}${isImpresso ? ' impresso' : ''}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

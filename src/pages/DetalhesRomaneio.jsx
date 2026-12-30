import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { ajustarPortoBelo, regraPortoBeloVale } from '@/lib/valorPortoBelo';
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  Edit,
  Trash2,
  Clock,
  MapPin,
  Phone,
  User,
  DollarSign,
  Truck,
  FileText,
  Image as ImageIcon,
  Upload,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Package,
  Copy,
  Gift
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { comprimirImagem, extensaoDoArquivo } from '@/lib/comprimirImagem';
import { abrirAnexo, assinarUrls, caminhoDoAnexo } from '@/lib/anexoUrl';
import { useAuth } from '@/contexts/AuthContext';
import ImpressaoRomaneio from "@/components/ImpressaoRomaneio";
import { CustomDropdown } from "@/components/CustomDropdown";

export default function DetalhesRomaneio() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { userType } = useAuth();
  const { id } = useParams();
  const romaneioId = id || new URLSearchParams(window.location.search).get('id');

  // Estados para modal de upload/anexo
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [tipoAnexo, setTipoAnexo] = useState("");
  const [descricaoAnexo, setDescricaoAnexo] = useState("");
  const [nomeReceita, setNomeReceita] = useState("");
  const [arquivoSelecionado, setArquivoSelecionado] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Estados para edição de anexo
  const [editAnexoModal, setEditAnexoModal] = useState(false);
  const [editAnexo, setEditAnexo] = useState(null);
  const [editTipo, setEditTipo] = useState("");
  const [editDescricao, setEditDescricao] = useState("");
  const [editNomeReceita, setEditNomeReceita] = useState("");

  // Links temporários dos anexos (ver src/lib/anexoUrl.js).
  // Mapa: url gravada no banco -> link assinado, válido por uma hora.
  const [linksDosAnexos, setLinksDosAnexos] = useState(new Map());

  // Função para fazer upload do anexo
  const handleUploadAnexo = async () => {
    if (!arquivoSelecionado || !tipoAnexo) {
      toast.error('Por favor, preencha todos os campos obrigatórios');
      return;
    }
    if (tipoAnexo.toLowerCase() === 'receita' && !nomeReceita.trim()) {
      toast.error('Por favor, preencha o nome da receita');
      return;
    }

    setUploading(true);
    try {
      // Comprime no navegador antes de subir. Se falhar, sobe a original.
      const { arquivo: arquivoParaEnviar, comprimido } = await comprimirImagem(arquivoSelecionado);

      const fileExt = extensaoDoArquivo(arquivoSelecionado, comprimido);
      const fileName = `${romaneioId}_${tipoAnexo}_${Date.now()}.${fileExt}`;
      const filePath = `anexos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('entregas-anexos')
        .upload(filePath, arquivoParaEnviar, { contentType: arquivoParaEnviar.type });

      if (uploadError) throw uploadError;

      // O balde é privado: este endereço NÃO abre sozinho. Ele é só a forma
      // de identificar o arquivo, no mesmo formato das linhas antigas — quem
      // abre a imagem é o link assinado (src/lib/anexoUrl.js).
      const { data: { publicUrl } } = supabase.storage
        .from('entregas-anexos')
        .getPublicUrl(filePath);

      // Montar descricao: para receita, combinar nome + observação
      let descricaoFinal = null;
      if (tipoAnexo.toLowerCase() === 'receita') {
        descricaoFinal = nomeReceita.trim();
        if (descricaoAnexo.trim()) {
          descricaoFinal += ' — ' + descricaoAnexo.trim();
        }
      } else {
        descricaoFinal = descricaoAnexo.trim() || null;
      }

      const { error: insertError } = await supabase
        .from('anexos')
        .insert({
          entrega_id: romaneioId,
          tipo: tipoAnexo.toLowerCase(),
          url: publicUrl,
          descricao: descricaoFinal,
        });

      if (insertError) throw insertError;

      toast.success('Anexo enviado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['romaneio', romaneioId] });

      setUploadModalOpen(false);
      setTipoAnexo("");
      setDescricaoAnexo("");
      setNomeReceita("");
      setArquivoSelecionado(null);
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao enviar anexo: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  // Função para editar anexo
  const handleEditAnexo = async () => {
    if (!editAnexo || !editTipo) return;
    if (editTipo === 'receita' && !editNomeReceita.trim()) {
      toast.error('Por favor, preencha o nome da receita');
      return;
    }
    try {
      // Montar descricao: para receita, combinar nome + observação
      let descricaoFinal;
      if (editTipo === 'receita') {
        descricaoFinal = editNomeReceita.trim();
        if (editDescricao.trim()) {
          descricaoFinal += ' — ' + editDescricao.trim();
        }
      } else {
        descricaoFinal = editDescricao.trim() || null;
      }
      const updateData = {
        tipo: editTipo.toLowerCase(),
        descricao: descricaoFinal,
      };
      const { data, error } = await supabase
        .from('anexos')
        .update(updateData)
        .eq('id', editAnexo.id)
        .select();
      if (error) throw error;
      toast.success('Anexo atualizado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['romaneio', romaneioId] });
      setEditAnexoModal(false);
      setEditAnexo(null);
    } catch (error) {
      console.error('Erro ao atualizar anexo:', error);
      toast.error('Erro ao atualizar anexo: ' + error.message);
    }
  };

  // Função para excluir anexo
  const handleDeleteAnexo = async (anexo) => {
    if (!confirm('Tem certeza que deseja excluir este anexo?')) return;
    try {
      // Extrair path do arquivo da URL
      const caminho = caminhoDoAnexo(anexo.url);
      if (caminho) {
        await supabase.storage.from('entregas-anexos').remove([caminho]);
      }
      const { error } = await supabase.from('anexos').delete().eq('id', anexo.id);
      if (error) throw error;
      toast.success('Anexo excluído com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['romaneio', romaneioId] });
    } catch (error) {
      toast.error('Erro ao excluir anexo: ' + error.message);
    }
  };

  const { data: romaneio, isLoading, error: queryError } = useQuery({
    queryKey: ['romaneio', romaneioId],
    queryFn: async () => {

      if (!romaneioId) {
        console.error('❌ ID do romaneio não fornecido');
        throw new Error("ID do romaneio não fornecido");
      }

      const { data, error } = await supabase
        .from('entregas')
        .select(`
          *,
          cliente:clientes(id, nome, telefone, cpf, email),
          endereco:enderecos(id, logradouro, numero, bairro, cidade, complemento, cep, regiao),
          motoboy:motoboys(id, nome),
          anexos(id, tipo, url, descricao, created_at)
        `)
        .eq('id', romaneioId)
        .single();

      if (error) {
        console.error('❌ Erro ao buscar romaneio:', error);
        throw error;
      }


      // Buscar clientes adicionais se houver
      let clientesAdicionais = [];
      if (data.clientes_adicionais && data.clientes_adicionais.length > 0) {
        const { data: clientesData } = await supabase
          .from('clientes')
          .select('id, nome, telefone')
          .in('id', data.clientes_adicionais);
        clientesAdicionais = clientesData || [];
      }

      // Priorizar dados do snapshot de endereço
      const enderecoDisplay = data.endereco_logradouro
        ? {
            id: data.endereco_id,
            logradouro: data.endereco_logradouro,
            numero: data.endereco_numero,
            complemento: data.endereco_complemento,
            bairro: data.endereco_bairro,
            cidade: data.endereco_cidade,
            cep: data.endereco_cep,
            regiao: data.regiao
          }
        : data.endereco;

      // Buscar informações do atendente se houver
      let atendenteNome = data.atendente || null; // campo texto salvo na criação
      if (data.atendente_id) {
        const { data: atendenteData } = await supabase
          .from('usuarios')
          .select('id, usuario')
          .eq('id', data.atendente_id)
          .single();
        if (atendenteData) {
          atendenteNome = atendenteData.usuario;
        }
      }

      return {
        ...data,
        endereco: enderecoDisplay,
        clientesAdicionais,
        atendente_nome: atendenteNome
      };
    },
    enabled: !!romaneioId,
    // Sempre buscar dados atualizados ao abrir a tela (evita mostrar/imprimir dados antigos)
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // Log de debug para ver o que está acontecendo
  useEffect(() => {
    if (queryError) {
      console.error('❌ Erro na query:', queryError);
    }
  }, [queryError]);

  // Assina os anexos assim que o romaneio carrega, todos num pedido só, para
  // que o link já esteja pronto quando a pessoa clicar.
  const urlsDosAnexos = (romaneio?.anexos || []).map((a) => a.url).join('|');

  useEffect(() => {
    if (!urlsDosAnexos) {
      setLinksDosAnexos(new Map());
      return;
    }

    let cancelado = false;
    assinarUrls(urlsDosAnexos.split('|')).then((mapa) => {
      if (!cancelado) setLinksDosAnexos(mapa);
    });

    return () => { cancelado = true; };
  }, [urlsDosAnexos]);

  // Mutation para atualizar status de pagamento recebido
  const updatePagamentoMutation = useMutation({
    mutationFn: async ({ recebido }) => {
      const { error } = await supabase
        .from('entregas')
        .update({ pagamento_recebido: recebido })
        .eq('id', romaneioId);

      if (error) throw error;
    },
    onSuccess: (_, { recebido }) => {
      queryClient.invalidateQueries({ queryKey: ['romaneio', romaneioId] });
      queryClient.invalidateQueries({ queryKey: ['pagamentos'] });
      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      toast.success(recebido ? 'Pagamento marcado como recebido!' : 'Pagamento marcado como pendente!');
    },
    onError: (error) => {
      toast.error('Erro ao atualizar pagamento: ' + error.message);
    },
  });

  const handleImprimir = () => {
    const onAfterPrint = () => {
      window.removeEventListener('afterprint', onAfterPrint);
      setTimeout(async () => {
        if (window.confirm('A impressão foi realizada com sucesso?')) {
          if (!romaneio?.impresso) {
            await supabase.from('entregas').update({
              impresso: true,
              data_impressao: new Date().toISOString()
            }).eq('id', romaneioId);
            queryClient.invalidateQueries({ queryKey: ['romaneio', romaneioId] });
          }
          toast.success('Romaneio marcado como impresso');
        }
      }, 300);
    };

    window.addEventListener('afterprint', onAfterPrint);
    window.print();
  };

  const handleDuplicar = async () => {
    if (!confirm('Deseja duplicar este romaneio? Um novo romaneio será criado com os mesmos dados.')) return;

    try {
      const {
        id, created_at, data_criacao, impresso, data_impressao,
        pagamento_recebido, receita_recebida, cliente, endereco,
        motoboy, anexos, clientesAdicionais, atendente_nome,
        ...campos
      } = romaneio;

      const novoRomaneio = {
        ...campos,
        requisicao: campos.requisicao ? `${campos.requisicao} (cópia)` : '(cópia)',
        status: 'Pendente',
        impresso: false,
        data_impressao: null,
        pagamento_recebido: false,
        receita_recebida: false,
        data_criacao: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('entregas')
        .insert(novoRomaneio)
        .select('id')
        .single();

      if (error) throw error;

      // Porto Belo: a cópia conta como mais uma entrega do Bruno no período
      if (romaneio.motoboy?.nome === 'Bruno') {
        try {
          await ajustarPortoBelo(supabase, {
            motoboyId: romaneio.motoboy_id,
            data: romaneio.data_entrega,
            periodo: romaneio.periodo
          });
        } catch (err) {
          console.error('Erro ao ajustar valores de Porto Belo:', err);
          toast.warning('Confira o valor das entregas de Porto Belo deste período');
        }
      }

      toast.success('Romaneio duplicado com sucesso!');
      navigate(`/detalhes-romaneio?id=${data.id}`);
    } catch (error) {
      console.error('Erro ao duplicar romaneio:', error);
      toast.error('Erro ao duplicar romaneio: ' + error.message);
    }
  };

  // Verifica se a forma de pagamento requer cobrança (não começa com "Pago")
  const requerCobranca = (forma) => {
    if (!forma) return false;
    const f = forma.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Formas que requerem cobrança: Dinheiro, Máquina, Receber, etc.
    return f.includes('dinheiro') || f.includes('maquina') || f.includes('receber') || f.includes('cartao');
  };

  // Mutation para atualizar status de receita recebida
  const updateReceitaMutation = useMutation({
    mutationFn: async ({ recebida }) => {
      const { error } = await supabase
        .from('entregas')
        .update({ receita_recebida: recebida })
        .eq('id', romaneioId);

      if (error) throw error;
    },
    onSuccess: (_, { recebida }) => {
      queryClient.invalidateQueries({ queryKey: ['romaneio', romaneioId] });
      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      toast.success(recebida ? 'Receita marcada como recebida!' : 'Receita marcada como pendente!');
    },
    onError: (error) => {
      toast.error('Erro ao atualizar receita: ' + error.message);
    },
  });

  const VALORES_UNICA_BRUNO = {
    'BC': 12, 'NOVA ESPERANÇA': 15, 'CAMBORIÚ': 20, 'TABULEIRO': 15,
    'MONTE ALEGRE': 15, 'BARRA': 15, 'ESTALEIRO': 25, 'TAQUARAS': 25,
    'LARANJEIRAS': 25, 'ITAJAI': 25, 'ESPINHEIROS': 35, 'PRAIA DOS AMORES': 15,
    'PRAIA BRAVA': 15, 'ITAPEMA': 35, 'NAVEGANTES': 50, 'PENHA': 75,
    'PORTO BELO': 60, 'TIJUCAS': 87, 'PIÇARRAS': 80, 'BOMBINHAS': 90, 'CLINICA': 12
  };

  const VALORES_NORMAIS_BRUNO = {
    'BC': 7, 'NOVA ESPERANÇA': 9, 'CAMBORIÚ': 14, 'TABULEIRO': 9,
    'MONTE ALEGRE': 9, 'BARRA': 9, 'ESTALEIRO': 14, 'TAQUARAS': 14,
    'LARANJEIRAS': 14, 'ITAJAI': 17, 'ESPINHEIROS': 21, 'PRAIA DOS AMORES': 11.50,
    'PRAIA BRAVA': 11.50, 'ITAPEMA': 25, 'NAVEGANTES': 40, 'PENHA': 50,
    'PORTO BELO': 30, 'TIJUCAS': 50, 'PIÇARRAS': 50, 'BOMBINHAS': 50, 'CLINICA': 7
  };

  const handleDelete = async () => {
    if (!confirm('Tem certeza que deseja excluir este romaneio?')) return;

    try {
      // Guardar dados antes de excluir para verificar entrega única
      const motoboyNome = romaneio?.motoboy?.nome;
      const motoboyId = romaneio?.motoboy_id;
      const dataEntrega = romaneio?.data_entrega;

      const { error } = await supabase
        .from('entregas')
        .delete()
        .eq('id', romaneioId);

      if (error) throw error;

      // Após excluir, verificar se as entregas restantes do Bruno devem virar entrega única
      if (motoboyNome === 'Bruno' && motoboyId && dataEntrega) {
        try {
          const { count: countManha } = await supabase
            .from('entregas')
            .select('*', { count: 'exact', head: true })
            .eq('motoboy_id', motoboyId)
            .eq('data_entrega', dataEntrega)
            .eq('periodo', 'Manhã');

          const { count: countTarde } = await supabase
            .from('entregas')
            .select('*', { count: 'exact', head: true })
            .eq('motoboy_id', motoboyId)
            .eq('data_entrega', dataEntrega)
            .eq('periodo', 'Tarde');

          // Se ambos períodos têm no máximo 1 entrega, são entregas únicas
          if (countManha <= 1 && countTarde <= 1) {
            const { data: entregasRestantes } = await supabase
              .from('entregas')
              .select('id, regiao, valor')
              .eq('motoboy_id', motoboyId)
              .eq('data_entrega', dataEntrega);

            if (entregasRestantes) {
              for (const entrega of entregasRestantes) {
                const valorUnico = VALORES_UNICA_BRUNO[entrega.regiao];
                const valorNormal = VALORES_NORMAIS_BRUNO[entrega.regiao];
                // Porto Belo segue a regra própria, aplicada logo abaixo
                if (entrega.regiao === 'PORTO BELO' && regraPortoBeloVale(dataEntrega)) continue;
                if (valorUnico && valorNormal && entrega.valor === valorNormal) {
                  await supabase
                    .from('entregas')
                    .update({ valor: valorUnico })
                    .eq('id', entrega.id);
                }
              }
            }
          }
        } catch (err) {
          console.error('Erro ao atualizar entregas únicas do Bruno:', err);
        }

        // Porto Belo: excluir uma entrega (ex.: a de Itapema) pode mudar o valor
        try {
          await ajustarPortoBelo(supabase, {
            motoboyId, data: dataEntrega, periodo: romaneio.periodo
          });
        } catch (err) {
          console.error('Erro ao ajustar valores de Porto Belo:', err);
          toast.warning('Confira o valor das entregas de Porto Belo deste período');
        }
      }

      toast.success('Romaneio excluído com sucesso!');
      navigate('/');
    } catch (error) {
      console.error('Erro ao excluir:', error);
      toast.error('Erro ao excluir romaneio');
    }
  };

  const handleAlterarStatus = () => {
    // Implementar lógica de alteração de status
    toast.info('Funcionalidade em desenvolvimento');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="py-8 shadow-sm mb-6" style={{
          background: 'linear-gradient(135deg, #457bba 0%, #890d5d 100%)'
        }}>
          <div className="max-w-7xl mx-auto px-6">
            <h1 className="text-4xl font-bold text-white">Detalhes do Romaneio</h1>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
            <div className="text-xl text-slate-600">Carregando...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!romaneio && !isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="py-8 shadow-sm mb-6" style={{
          background: 'linear-gradient(135deg, #457bba 0%, #890d5d 100%)'
        }}>
          <div className="max-w-7xl mx-auto px-6">
            <h1 className="text-4xl font-bold text-white">Detalhes do Romaneio</h1>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12">
            <div className="text-2xl font-bold text-slate-900 mb-4">
              Romaneio não encontrado
            </div>
            <div className="text-sm text-slate-600 mb-4">
              ID buscado: {romaneioId || 'Nenhum ID fornecido'}
            </div>
            {queryError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
                <div className="text-sm text-red-600">
                  Erro: {queryError.message}
                </div>
              </div>
            )}
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-lg font-semibold text-sm"
              style={{ backgroundColor: '#376295', color: 'white' }}
            >
              Voltar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Formatar número de requisição (combinar se houver múltiplos clientes)
  const numeroRequisicao = romaneio.requisicao || '';

  // Todos os clientes (principal + adicionais)
  const todosClientes = [romaneio.cliente, ...(romaneio.clientesAdicionais || [])].filter(Boolean);
  const nomesClientes = todosClientes.map(c => c.nome).join(', ');
  const telefonesClientes = todosClientes.map(c => c.telefone).filter(Boolean).join(', ');

  // Cor do status
  const getStatusColor = (status) => {
    const colors = {
      'A Caminho': '#8b5cf6',
      'Produzindo no Laboratório': '#3b82f6',
      'Entregue': '#3dac38',
      'Não Entregue': '#ef4444',
      'Pendente': '#6b7280'
    };
    return colors[status] || '#6b7280';
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 pb-6 sm:pb-8">
        {/* Header Customizado */}
        <div className="py-4 sm:py-8 shadow-sm mb-4 sm:mb-6" style={{
          background: 'linear-gradient(135deg, #457bba 0%, #890d5d 100%)'
        }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => navigate(-1)}
                className="p-1.5 sm:p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </button>
              <div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white">Detalhes do Romaneio</h1>
                <p className="text-sm sm:text-base text-white opacity-90 mt-0.5 sm:mt-1">Visualização completa da entrega</p>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6">

          {/* Cabeçalho */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6 mb-4 sm:mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Romaneio #{numeroRequisicao}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Criado em {romaneio.data_criacao ? new Date(romaneio.data_criacao).toLocaleDateString('pt-BR') : '-'} às {romaneio.data_criacao ? new Date(romaneio.data_criacao).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '-'}
                </p>
              </div>

              {userType !== 'motoboy' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      if (romaneio?.impresso) {
                        const confirmar = window.confirm(
                          'Atenção: este romaneio já foi impresso.\n\nAo editá-lo, informe o setor de entregas sobre a alteração.\n\nDeseja continuar?'
                        );
                        if (!confirmar) return;
                      }
                      navigate(`/editar-romaneio?id=${romaneioId}`);
                    }}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-all"
                    style={{ backgroundColor: '#376295', color: 'white' }}
                    title="Editar"
                  >
                    <Edit size={14} className="sm:w-4 sm:h-4" />
                    <span className="hidden sm:inline">Editar</span>
                  </button>

                  <button
                    onClick={handleImprimir}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-all"
                    style={{ backgroundColor: '#890d5d', color: 'white' }}
                    title="Imprimir"
                  >
                    <Printer size={14} className="sm:w-4 sm:h-4" />
                    <span className="hidden sm:inline">Imprimir</span>
                  </button>

                  <button
                    onClick={handleDuplicar}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-all"
                    style={{ backgroundColor: '#457bba', color: 'white' }}
                    title="Duplicar"
                  >
                    <Copy size={14} className="sm:w-4 sm:h-4" />
                    <span className="hidden sm:inline">Duplicar</span>
                  </button>

                  <button
                    onClick={handleDelete}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-all"
                    style={{ backgroundColor: '#ef4444', color: 'white' }}
                    title="Excluir"
                  >
                    <Trash2 size={14} className="sm:w-4 sm:h-4" />
                    <span className="hidden sm:inline">Excluir</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Conteúdo Principal */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4 sm:gap-6">

            {/* Coluna Esquerda */}
            <div className="flex flex-col gap-4 sm:gap-6">

              {/* Informações do Romaneio */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-3 sm:mb-4" style={{ color: '#376295' }}>
                  <FileText size={18} />
                  <h2 className="text-base sm:text-lg font-bold">Informações do Romaneio</h2>
                </div>

                {romaneio.impresso && (
                  <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 print-hide">
                    <Printer size={14} className="text-amber-600 flex-shrink-0" />
                    <span className="text-xs font-semibold text-amber-700">
                      Impresso em {new Date(romaneio.data_impressao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                  <div>
                    <div className="text-xs text-slate-500 mb-2">
                      Número da Requisição
                    </div>
                    <div className="text-base font-semibold" style={{ color: '#376295' }}>
                      #{numeroRequisicao}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-500 mb-2">
                      Status
                    </div>
                    <div>
                      <span className="px-3 py-1 rounded text-xs font-medium" style={{
                        backgroundColor: romaneio.status === 'Entregue' ? '#E8F5E8' : romaneio.status === 'A Caminho' ? '#FEF3E8' : '#F5E8F5',
                        color: romaneio.status === 'Entregue' ? '#3dac38' : romaneio.status === 'A Caminho' ? '#f97316' : '#890d5d'
                      }}>
                        {romaneio.status === 'Produzindo no Laboratório' ? 'Produção' : romaneio.status}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-500 mb-2">
                      Data de Entrega Prevista
                    </div>
                    <div className="text-base font-semibold text-slate-900">
                      {romaneio.data_entrega ? new Date(romaneio.data_entrega + 'T12:00:00').toLocaleDateString('pt-BR') : '-'} - {romaneio.periodo}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-500 mb-2">
                      Valor da Entrega
                    </div>
                    <div className="text-2xl font-bold" style={{ color: '#376295' }}>
                      R$ {(romaneio.valor || 0).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Cliente */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-3 sm:mb-4" style={{ color: '#376295' }}>
                  <User size={18} />
                  <h2 className="text-base sm:text-lg font-bold">Cliente</h2>
                </div>

                <div>
                  <div className="text-base sm:text-lg font-bold text-slate-900 mb-2">
                    {nomesClientes}
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                    <Phone size={14} />
                    {telefonesClientes}
                  </div>
                </div>
              </div>

              {/* Endereço de Entrega */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-3 sm:mb-4" style={{ color: '#376295' }}>
                  <MapPin size={18} />
                  <h2 className="text-base sm:text-lg font-bold">Endereço de Entrega</h2>
                </div>

                <div className="text-xs sm:text-sm text-slate-600">
                  <div className="font-bold text-slate-900 mb-1">
                    {romaneio.endereco?.logradouro}, {romaneio.endereco?.numero}
                  </div>
                  <div className="mb-3">
                    {romaneio.endereco?.bairro} - {romaneio.endereco?.cidade}
                  </div>
                  {romaneio.endereco?.complemento && (
                    <div className="text-xs sm:text-sm text-slate-600">
                      Complemento: {romaneio.endereco.complemento}
                    </div>
                  )}
                </div>
              </div>

              {/* Observações */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-3 sm:mb-4" style={{ color: '#376295' }}>
                  <FileText size={18} />
                  <h2 className="text-base sm:text-lg font-bold">Observações</h2>
                </div>
                <div className="text-xs sm:text-sm text-slate-600">
                  {romaneio.observacoes?.replace(/^\|\|H:.*?\|\|\s*/, '') || 'Nenhuma observação'}
                </div>
              </div>

              {/* Imagens Anexadas */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2" style={{ color: '#376295' }}>
                    <ImageIcon size={18} />
                    <h2 className="text-lg font-bold">Anexos</h2>
                  </div>
                  <button
                    onClick={() => setUploadModalOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all hover:opacity-80"
                    style={{ backgroundColor: '#376295', color: 'white' }}
                  >
                    <Upload size={14} />
                    Anexar Imagens
                  </button>
                </div>

                {(() => {
                  const anexos = romaneio.anexos || [];
                  const receitas = anexos.filter(a => a.tipo === 'receita');
                  const pagamentos = anexos.filter(a => a.tipo === 'pagamento');
                  const outros = anexos.filter(a => a.tipo === 'outros');
                  const temAnexos = anexos.length > 0;

                  const tipoConfig = {
                    receita: { label: 'Receita', cor: 'text-blue-600' },
                    pagamento: { label: 'Pagamento', cor: 'text-green-600' },
                    outros: { label: 'Outros', cor: 'text-orange-600' },
                  };

                  const renderGrupo = (lista, tipo) => lista.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-700 mb-2">
                        {tipoConfig[tipo].label} ({lista.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {lista.map((anexo) => (
                          <div key={anexo.id} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                            <a
                              href={linksDosAnexos.get(anexo.url) || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                // Se o link ainda não ficou pronto (ou falhou),
                                // assina na hora em vez de deixar o clique cair no vazio.
                                if (linksDosAnexos.get(anexo.url)) return;
                                e.preventDefault();
                                abrirAnexo(anexo.url).then((abriu) => {
                                  if (!abriu) toast.error('Não foi possível abrir o anexo. Tente de novo.');
                                });
                              }}
                              className="flex items-center gap-3 flex-1 min-w-0"
                            >
                              <ImageIcon size={20} className={`${tipoConfig[tipo].cor} flex-shrink-0`} />
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-slate-900">
                                  {tipo === 'receita' && anexo.descricao ? (
                                    <>
                                      {anexo.descricao.split(' — ')[0]}
                                      {anexo.descricao.includes(' — ') && (
                                        <span className="font-normal text-slate-500 text-xs"> — {anexo.descricao.split(' — ').slice(1).join(' — ')}</span>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      {tipoConfig[tipo].label}
                                      {anexo.descricao && <span className="font-normal text-slate-600"> — {anexo.descricao}</span>}
                                    </>
                                  )}
                                </div>
                                <div className="text-xs text-slate-400">
                                  {new Date(anexo.created_at).toLocaleDateString('pt-BR')}
                                </div>
                              </div>
                              <ExternalLink size={14} className="text-slate-400 flex-shrink-0" />
                            </a>
                            {userType !== 'motoboy' && (
                              <div className="flex gap-1 flex-shrink-0">
                                <button
                                  onClick={() => {
                                    setEditAnexo(anexo);
                                    setEditTipo(anexo.tipo);
                                    if (anexo.tipo === 'receita' && anexo.descricao) {
                                      const parts = anexo.descricao.split(' — ');
                                      setEditNomeReceita(parts[0] || '');
                                      setEditDescricao(parts.slice(1).join(' — ') || '');
                                    } else {
                                      setEditNomeReceita('');
                                      setEditDescricao(anexo.descricao || '');
                                    }
                                    setEditAnexoModal(true);
                                  }}
                                  className="p-1.5 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
                                  title="Editar"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteAnexo(anexo)}
                                  className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                                  title="Excluir"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );

                  return temAnexos ? (
                    <div className="space-y-4">
                      {renderGrupo(receitas, 'receita')}
                      {renderGrupo(pagamentos, 'pagamento')}
                      {renderGrupo(outros, 'outros')}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-slate-300 rounded-lg text-slate-400">
                      <ImageIcon size={48} className="mb-2 opacity-30" />
                      <div className="text-sm">Nenhum anexo</div>
                    </div>
                  );
                })()}
              </div>

            </div>

            {/* Coluna Direita */}
            <div className="flex flex-col gap-6">

              {/* Informações */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center gap-2 mb-4" style={{ color: '#376295' }}>
                  <FileText size={20} />
                  <h2 className="text-xl font-bold">Informações</h2>
                </div>

                <div className="flex flex-col gap-5">
                  <div className="flex items-start gap-3">
                    <MapPin size={20} className="text-slate-500 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm text-slate-500 mb-1">Região</div>
                      <div className="text-base font-semibold" style={{ color: '#376295' }}>
                        {romaneio.regiao || romaneio.endereco?.regiao || '-'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <DollarSign size={20} className="text-slate-500 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm text-slate-500 mb-1">Pagamento</div>
                      <div className="text-base font-semibold text-slate-900">
                        <span style={romaneio.forma_pagamento?.includes('Aguardando') ? { backgroundColor: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: '4px' } : undefined}>{romaneio.forma_pagamento}</span>
                      </div>
                      {romaneio.valor_venda > 0 && requerCobranca(romaneio.forma_pagamento) ? (
                        <div style={{
                          marginTop: '0.5rem',
                          padding: '0.75rem',
                          background: romaneio.pagamento_recebido ? '#3dac38' : '#1b5e20',
                          borderRadius: '0.375rem',
                          textAlign: 'center'
                        }}>
                          <div style={{ color: 'white', fontSize: '0.75rem', fontWeight: '500' }}>
                            {romaneio.pagamento_recebido ? 'Valor Recebido:' :
                             romaneio.forma_pagamento?.includes('Máquina') ? 'Receber na Máquina:' :
                             romaneio.forma_pagamento === 'Pagar MP' ? 'Cobrar via MP:' : 'Valor a Receber:'}
                          </div>
                          <div style={{ color: 'white', fontSize: '1.25rem', fontWeight: '700' }}>
                            R$ {romaneio.valor_venda.toFixed(2).replace('.', ',')}
                          </div>
                        </div>
                      ) : (
                        <div className="text-lg font-bold mt-1" style={{ color: '#376295' }}>
                          R$ {(romaneio.valor || 0).toFixed(2)}
                        </div>
                      )}

                      {/* Botão de controle de pagamento - apenas para formas que requerem cobrança */}
                      {requerCobranca(romaneio.forma_pagamento) && (
                        <button
                          onClick={() => updatePagamentoMutation.mutate({ recebido: !romaneio.pagamento_recebido })}
                          disabled={updatePagamentoMutation.isPending}
                          style={{
                            marginTop: '0.75rem',
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            padding: '0.75rem 1rem',
                            borderRadius: '0.5rem',
                            fontWeight: '600',
                            fontSize: '0.875rem',
                            border: 'none',
                            cursor: updatePagamentoMutation.isPending ? 'not-allowed' : 'pointer',
                            backgroundColor: romaneio.pagamento_recebido ? '#fee2e2' : '#dcfce7',
                            color: romaneio.pagamento_recebido ? '#991b1b' : '#166534',
                            opacity: updatePagamentoMutation.isPending ? 0.7 : 1
                          }}
                        >
                          {romaneio.pagamento_recebido ? (
                            <>
                              <AlertCircle size={18} />
                              {updatePagamentoMutation.isPending ? 'Atualizando...' : 'Marcar como Pendente'}
                            </>
                          ) : (
                            <>
                              <CheckCircle size={18} />
                              {updatePagamentoMutation.isPending ? 'Atualizando...' : 'Marcar como Recebido'}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock size={20} className="text-slate-500 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm text-slate-500 mb-1">Período</div>
                      <div className="text-base font-semibold text-slate-900">
                        {romaneio.periodo}
                      </div>
                      {(romaneio.horario_entrega || romaneio.observacoes?.match(/^\|\|H:(.*?)\|\|/)?.[1]) && (
                        <div style={{ backgroundColor: '#dbeafe', color: '#1e40af', padding: '3px 8px', borderRadius: '4px', fontWeight: '700', fontSize: '0.8rem', display: 'inline-block', marginTop: '4px' }}>
                          {romaneio.horario_entrega || romaneio.observacoes.match(/^\|\|H:(.*?)\|\|/)[1]}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Truck size={20} className="text-slate-500 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm text-slate-500 mb-1">Motoboy</div>
                      <div className="text-base font-semibold text-slate-900">
                        {romaneio.motoboy?.nome || '-'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <User size={20} className="text-slate-500 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm text-slate-500 mb-1">Atendente</div>
                      <div className="text-base font-semibold text-slate-900">
                        {romaneio.atendente_nome || '-'}
                      </div>
                    </div>
                  </div>

                  {/* Item de Geladeira */}
                  {romaneio.item_geladeira && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '12px',
                      padding: '12px 15px',
                      fontSize: '14px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                      border: '2px solid #2196F3',
                      backgroundColor: '#E3F2FD',
                      color: '#1565C0',
                      borderRadius: '8px'
                    }}>
                      <span style={{ fontSize: '20px' }}>❄</span>
                      <span>ITEM DE GELADEIRA</span>
                      <span style={{ fontSize: '20px' }}>❄</span>
                    </div>
                  )}

                  {/* Reter Receita */}
                  {romaneio.buscar_receita && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        padding: '12px 15px',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        textTransform: 'uppercase',
                        border: romaneio.receita_recebida ? '2px solid #3dac38' : '2px solid #FF9800',
                        backgroundColor: romaneio.receita_recebida ? '#E8F5E8' : '#FFF3E0',
                        color: romaneio.receita_recebida ? '#3dac38' : '#E65100',
                        borderRadius: '8px'
                      }}>
                        <FileText size={20} />
                        <span>{romaneio.receita_recebida ? 'RECEITA RECEBIDA' : 'RETER RECEITA'}</span>
                        {romaneio.receita_recebida ? <CheckCircle size={20} /> : <FileText size={20} />}
                      </div>
                      <button
                        onClick={() => updateReceitaMutation.mutate({ recebida: !romaneio.receita_recebida })}
                        disabled={updateReceitaMutation.isPending}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem',
                          padding: '0.75rem 1rem',
                          borderRadius: '0.5rem',
                          fontWeight: '600',
                          fontSize: '0.875rem',
                          border: 'none',
                          cursor: updateReceitaMutation.isPending ? 'not-allowed' : 'pointer',
                          backgroundColor: romaneio.receita_recebida ? '#fef3c7' : '#dbeafe',
                          color: romaneio.receita_recebida ? '#92400e' : '#1e40af',
                          opacity: updateReceitaMutation.isPending ? 0.7 : 1
                        }}
                      >
                        {romaneio.receita_recebida ? (
                          <>
                            <AlertCircle size={18} />
                            {updateReceitaMutation.isPending ? 'Atualizando...' : 'Marcar como Pendente'}
                          </>
                        ) : (
                          <>
                            <CheckCircle size={18} />
                            {updateReceitaMutation.isPending ? 'Atualizando...' : 'Marcar Receita Recebida'}
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Coleta */}
                  {romaneio.coleta && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '12px',
                      padding: '12px 15px',
                      fontSize: '14px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                      border: '2px solid #4caf50',
                      backgroundColor: '#e8f5e9',
                      color: '#2e7d32',
                      borderRadius: '8px'
                    }}>
                      <Package size={20} />
                      <span>COLETA</span>
                      <Package size={20} />
                    </div>
                  )}

                  {/* Brinde */}
                  {romaneio.enviar_brinde && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '12px',
                      padding: '12px 15px',
                      fontSize: '14px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                      border: '2px solid #890d5d',
                      backgroundColor: '#F5E8F5',
                      color: '#890d5d',
                      borderRadius: '8px'
                    }}>
                      <Gift size={20} />
                      <span>BRINDE{romaneio.brinde_descricao ? `: ${romaneio.brinde_descricao}` : ''}</span>
                      <Gift size={20} />
                    </div>
                  )}

                </div>
              </div>

            </div>

          </div>

        </div>
      </div>

      {/* Modal de Upload de Anexo */}
      <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Anexar Imagens</DialogTitle>
            <DialogDescription>
              Envie fotos ou documentos relacionados a esta entrega.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Anexo *</label>
              <Select value={tipoAnexo} onValueChange={setTipoAnexo}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Receita">Receita</SelectItem>
                  <SelectItem value="Pagamento">Pagamento</SelectItem>
                  <SelectItem value="Outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Arquivo *</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setArquivoSelecionado(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg cursor-pointer focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              {arquivoSelecionado && (
                <p className="text-xs text-slate-500">
                  Arquivo selecionado: {arquivoSelecionado.name}
                </p>
              )}
            </div>

            {tipoAnexo.toLowerCase() === 'receita' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Nome da Receita *</label>
                <input
                  type="text"
                  placeholder="Ex: Receita do João, Receita Antibiótico..."
                  value={nomeReceita}
                  onChange={(e) => setNomeReceita(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">
                {tipoAnexo.toLowerCase() === 'receita' ? 'Observação (opcional)' : 'Descrição (opcional)'}
              </label>
              <Textarea
                placeholder={tipoAnexo.toLowerCase() === 'receita' ? 'Adicione observações sobre esta receita...' : 'Adicione informações adicionais sobre este anexo...'}
                value={descricaoAnexo}
                onChange={(e) => setDescricaoAnexo(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setUploadModalOpen(false);
                setTipoAnexo("");
                setDescricaoAnexo("");
                setNomeReceita("");
                setArquivoSelecionado(null);
              }}
              disabled={uploading}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleUploadAnexo}
              disabled={uploading || !arquivoSelecionado || !tipoAnexo || (tipoAnexo.toLowerCase() === 'receita' && !nomeReceita.trim())}
              style={{ background: uploading ? '#94a3b8' : '#376295' }}
              className="text-white"
            >
              {uploading ? 'Enviando...' : 'Enviar Anexo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição de Anexo */}
      <Dialog open={editAnexoModal} onOpenChange={setEditAnexoModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Anexo</DialogTitle>
            <DialogDescription>
              Altere o tipo ou a descrição do anexo.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Anexo *</label>
              <Select value={editTipo} onValueChange={setEditTipo}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="receita">Receita</SelectItem>
                  <SelectItem value="pagamento">Pagamento</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {editTipo === 'receita' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Nome da Receita *</label>
                <input
                  type="text"
                  placeholder="Ex: Receita do João, Receita Antibiótico..."
                  value={editNomeReceita}
                  onChange={(e) => setEditNomeReceita(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">
                {editTipo === 'receita' ? 'Observação (opcional)' : 'Descrição (opcional)'}
              </label>
              <Textarea
                placeholder={editTipo === 'receita' ? 'Adicione observações sobre esta receita...' : 'Adicione informações adicionais sobre este anexo...'}
                value={editDescricao}
                onChange={(e) => setEditDescricao(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => { setEditAnexoModal(false); setEditAnexo(null); }}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleEditAnexo}
              disabled={!editTipo || (editTipo === 'receita' && !editNomeReceita.trim())}
              style={{ background: '#376295' }}
              className="text-white"
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Componente de impressão (oculto na tela, visível na impressão) */}
      <ImpressaoRomaneio romaneio={romaneio} />
    </>
  );
}

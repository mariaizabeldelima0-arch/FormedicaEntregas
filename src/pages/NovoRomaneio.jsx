import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { theme } from '@/lib/theme';
import { supabase } from '@/api/supabaseClient';
import { ajustarPortoBelo, regraPortoBeloVale, valorPortoBelo } from '@/lib/valorPortoBelo';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, ChevronLeft } from 'lucide-react';
import { CustomDropdown, CustomDatePicker } from '@/components';
import { buscarCep, formatarCep } from '@/utils/buscarCep';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Tabela de valores por região e motoboy
const VALORES_ENTREGA = {
  Marcio: {
    'BC': 9,
    'NOVA ESPERANÇA': 11,
    'CAMBORIÚ': 16,
    'TABULEIRO': 11,
    'MONTE ALEGRE': 11,
    'BARRA': 11,
    'ESTALEIRO': 16,
    'TAQUARAS': 16,
    'LARANJEIRAS': 16,
    'ITAJAI': 19,
    'ESPINHEIROS': 23,
    'PRAIA DOS AMORES': 13.50,
    'PRAIA BRAVA': 13.50,
    'ITAPEMA': 27,
    'NAVEGANTES': 30,
    'PENHA': 52,
    'PORTO BELO': 52,
    'TIJUCAS': 52,
    'PIÇARRAS': 52,
    'BOMBINHAS': 72,
    'CLINICA': 9
  },
  Bruno: {
    'BC': 9,
    'NOVA ESPERANÇA': 11,
    'CAMBORIÚ': 16,
    'TABULEIRO': 11,
    'MONTE ALEGRE': 11,
    'BARRA': 11,
    'ESTALEIRO': 16,
    'TAQUARAS': 16,
    'LARANJEIRAS': 16,
    'ITAJAI': 19,
    'ESPINHEIROS': 23,
    'PRAIA DOS AMORES': 13.50,
    'PRAIA BRAVA': 13.50,
    'ITAPEMA': 27,
    'NAVEGANTES': 40,
    'PENHA': 52,
    'PORTO BELO': 30,
    'TIJUCAS': 52,
    'PIÇARRAS': 52,
    'BOMBINHAS': 50,
    'CLINICA': 9
  }
};

// Valores para entrega única do Bruno (quando só tem 1 entrega no período)
const VALORES_ENTREGA_UNICA_BRUNO = {
  'BC': 12,
  'NOVA ESPERANÇA': 15,
  'CAMBORIÚ': 20,
  'TABULEIRO': 15,
  'MONTE ALEGRE': 15,
  'BARRA': 15,
  'ESTALEIRO': 25,
  'TAQUARAS': 25,
  'LARANJEIRAS': 25,
  'ITAJAI': 25,
  'ESPINHEIROS': 35,
  'PRAIA DOS AMORES': 15,
  'PRAIA BRAVA': 15,
  'ITAPEMA': 35,
  'NAVEGANTES': 50,
  'PENHA': 75,
  'PORTO BELO': 60,
  'TIJUCAS': 87,
  'PIÇARRAS': 80,
  'BOMBINHAS': 90,
  'CLINICA': 12
};

// Motoboy automático por região
const MOTOBOY_POR_REGIAO = {
  'BC': 'Marcio',
  'NOVA ESPERANÇA': 'Marcio',
  'CAMBORIÚ': 'Marcio',
  'TABULEIRO': 'Marcio',
  'MONTE ALEGRE': 'Marcio',
  'BARRA': 'Marcio',
  'ESTALEIRO': 'Marcio',
  'CLINICA': 'Marcio',
  'TAQUARAS': 'Bruno',
  'LARANJEIRAS': 'Bruno',
  'ITAJAI': 'Bruno',
  'ESPINHEIROS': 'Bruno',
  'PRAIA DOS AMORES': 'Bruno',
  'PRAIA BRAVA': 'Bruno',
  'ITAPEMA': 'Bruno',
  'NAVEGANTES': 'Marcio',
  'PENHA': 'Bruno',
  'PORTO BELO': 'Bruno',
  'TIJUCAS': 'Bruno',
  'PIÇARRAS': 'Bruno',
  'BOMBINHAS': 'Bruno'
};

const REGIOES = [
  'BC', 'NOVA ESPERANÇA', 'CAMBORIÚ', 'TABULEIRO', 'MONTE ALEGRE', 
  'BARRA', 'ESTALEIRO', 'TAQUARAS', 'LARANJEIRAS', 'ITAJAI', 
  'ESPINHEIROS', 'PRAIA DOS AMORES', 'PRAIA BRAVA', 'ITAPEMA', 
  'NAVEGANTES', 'PENHA', 'PORTO BELO', 'TIJUCAS', 'PIÇARRAS', 
  'BOMBINHAS', 'CLINICA', 'OUTRO'
];

const FORMAS_PAGAMENTO = [
  'Aguardando',
  'Boleto',
  'Link Aguardando',
  'Pagar MP',
  'Pago Dinheiro',
  'Pago Link',
  'Pago Máquina',
  'Pago Pix',
  'Pix Aguardando',
  'Receber Dinheiro',
  'Receber Máquina',
  'Coleta',
  'Só Entregar',
  'Via na Pasta'
];

// Mapeamento de cidades/bairros para regiões
const MAPEAMENTO_REGIOES = {
  'balneário camboriú': {
    'centro': 'BC',
    'estados': 'BC',
    'pioneiros': 'BC',
    'nova esperança': 'NOVA ESPERANÇA',
    'nações': 'BC',
    'barra': 'BARRA',
    'barra sul': 'BARRA',
    'estaleiro': 'ESTALEIRO',
    'estaleirinho': 'ESTALEIRO',
    'taquaras': 'TAQUARAS',
    'laranjeiras': 'LARANJEIRAS',
    'praia dos amores': 'PRAIA DOS AMORES',
    'praia brava': 'PRAIA BRAVA',
    'tabuleiro': 'TABULEIRO',
    'monte alegre': 'MONTE ALEGRE',
    'default': 'BC'
  },
  'bc': {
    'default': 'BC'
  },
  'balneario camboriu': {
    'centro': 'BC',
    'estados': 'BC',
    'pioneiros': 'BC',
    'nova esperança': 'NOVA ESPERANÇA',
    'nova esperanca': 'NOVA ESPERANÇA',
    'nações': 'BC',
    'nacoes': 'BC',
    'barra': 'BARRA',
    'barra sul': 'BARRA',
    'estaleiro': 'ESTALEIRO',
    'estaleirinho': 'ESTALEIRO',
    'taquaras': 'TAQUARAS',
    'laranjeiras': 'LARANJEIRAS',
    'praia dos amores': 'PRAIA DOS AMORES',
    'praia brava': 'PRAIA BRAVA',
    'tabuleiro': 'TABULEIRO',
    'monte alegre': 'MONTE ALEGRE',
    'default': 'BC'
  },
  'camboriú': {
    'monte alegre': 'MONTE ALEGRE',
    'tabuleiro': 'TABULEIRO',
    'default': 'CAMBORIÚ'
  },
  'camboriu': {
    'monte alegre': 'MONTE ALEGRE',
    'tabuleiro': 'TABULEIRO',
    'default': 'CAMBORIÚ'
  },
  'itajaí': {
    'centro': 'ITAJAI',
    'vila real': 'ITAJAI',
    'espinheiros': 'ESPINHEIROS',
    'praia brava': 'PRAIA BRAVA',
    'default': 'ITAJAI'
  },
  'itajai': {
    'centro': 'ITAJAI',
    'vila real': 'ITAJAI',
    'espinheiros': 'ESPINHEIROS',
    'praia brava': 'PRAIA BRAVA',
    'default': 'ITAJAI'
  },
  'itapema': {
    'default': 'ITAPEMA'
  },
  'navegantes': {
    'default': 'NAVEGANTES'
  },
  'penha': {
    'default': 'PENHA'
  },
  'porto belo': {
    'default': 'PORTO BELO'
  },
  'tijucas': {
    'default': 'TIJUCAS'
  },
  'piçarras': {
    'default': 'PIÇARRAS'
  },
  'picarras': {
    'default': 'PIÇARRAS'
  },
  'bombinhas': {
    'default': 'BOMBINHAS'
  }
};

// Normalizar nome de cidade (substituir BC por Balneário Camboriú)
const normalizarCidade = (cidade) => {
  const cidadeTrim = cidade?.trim() || '';
  if (cidadeTrim.toUpperCase() === 'BC') {
    return 'Balneário Camboriú';
  }
  return cidadeTrim;
};

// Função para detectar região automaticamente
const detectarRegiao = (cidade, bairro) => {
  const cidadeLower = cidade?.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
  const bairroLower = bairro?.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';

  // Tentar encontrar a cidade no mapeamento (com e sem acento)
  const mapa = MAPEAMENTO_REGIOES[cidadeLower] ||
    MAPEAMENTO_REGIOES[cidade?.toLowerCase().trim() || ''];

  if (mapa) {
    // Se o bairro estiver mapeado, usar a região do bairro
    if (bairroLower && mapa[bairroLower]) {
      return mapa[bairroLower];
    }
    // Tentar também com acento original
    const bairroOriginal = bairro?.toLowerCase().trim() || '';
    if (bairroOriginal && mapa[bairroOriginal]) {
      return mapa[bairroOriginal];
    }
    // Busca parcial: "praia brava de itajaí" contém "praia brava"
    for (const [chave, regiao] of Object.entries(mapa)) {
      if (chave !== 'default' && bairroLower.includes(chave)) {
        return regiao;
      }
    }
    // Usar região padrão da cidade
    return mapa.default;
  }

  return '';
};

export default function NovoRomaneio() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user, userType } = useAuth();

  // Ler data da URL (se vier de Entregas Moto com data selecionada)
  const urlParams = new URLSearchParams(location.search);
  const dataUrl = urlParams.get('data');
  const [loading, setLoading] = useState(false);
  const [buscarCliente, setBuscarCliente] = useState('');
  const [clientesSugestoes, setClientesSugestoes] = useState([]);
  const [showCadastroCliente, setShowCadastroCliente] = useState(false);
  const [novoCliente, setNovoCliente] = useState({
    nome: '',
    cpf: '',
    telefone: '',
    email: '',
    enderecos: [{
      logradouro: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      cep: '',
      regiao: '',
      is_principal: true
    }]
  });

  // Lista de clientes selecionados
  const [clientesSelecionados, setClientesSelecionados] = useState([]);

  // Todos os endereços de todos os clientes (para seleção única)
  const [todosEnderecos, setTodosEnderecos] = useState([]);

  // Endereço único selecionado para o romaneio
  const [enderecoSelecionado, setEnderecoSelecionado] = useState(null);

  // Controle de navegação por teclado na busca
  const [indiceSelecionado, setIndiceSelecionado] = useState(-1);

  // Controle de busca e navegação para forma de pagamento
  const [buscaFormaPagamento, setBuscaFormaPagamento] = useState('');
  const [formasPagamentoFiltradas, setFormasPagamentoFiltradas] = useState([]);
  const [indicePagamentoSelecionado, setIndicePagamentoSelecionado] = useState(-1);
  const [mostrarSugestoesPagamento, setMostrarSugestoesPagamento] = useState(false);

  // Controle do formulário de novo endereço
  const [mostrarNovoEndereco, setMostrarNovoEndereco] = useState(null); // clienteId para quem mostrar
  const [novoEndereco, setNovoEndereco] = useState({
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    cep: '',
    regiao: ''
  });

  // Controle do formulário de edição de endereço
  const [enderecoEmEdicao, setEnderecoEmEdicao] = useState(null); // enderecoId sendo editado
  const [dadosEdicao, setDadosEdicao] = useState({
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    cep: '',
    regiao: ''
  });

  // Controle de entrega única para Bruno
  const [isEntregaUnica, setIsEntregaUnica] = useState(false);
  // Regiões das outras entregas do Bruno no mesmo dia e período (regra de Porto Belo)
  const [regioesDoPeriodo, setRegioesDoPeriodo] = useState([]);
  const [verificandoEntregaUnica, setVerificandoEntregaUnica] = useState(false);

  // Sábado: todas as entregas já nascem com Bruno + Manhã, mesmo vindo de link com data pré-selecionada
  const dataInicial = dataUrl || new Date().toISOString().split('T')[0];
  const ehSabadoInicial = new Date(dataInicial + 'T12:00:00').getDay() === 6;

  const [formData, setFormData] = useState({
    numero_requisicao: '',
    regiao: '',
    outra_cidade: '',
    data_entrega: dataInicial,
    periodo: ehSabadoInicial ? 'Manhã' : 'Tarde',
    forma_pagamento: '',
    motoboy: ehSabadoInicial ? 'Bruno' : '',
    motoboy_outro_nome: '',
    valor_entrega: 0,
    item_geladeira: false,
    buscar_receita: false,
    coleta: false,
    enviar_brinde: false,
    brinde_descricao: '',
    observacoes: '',
    precisa_troco: false,
    valor_troco: 0,
    valor_venda: 0,
    tipo_horario: '',
    hora1: '',
    hora2: ''
  });

  const [errors, setErrors] = useState({});

  // Buscar clientes
  const handleBuscarCliente = async (termo) => {
    setBuscarCliente(termo);
    setIndiceSelecionado(-1);

    if (termo.length < 2) {
      setClientesSugestoes([]);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('clientes')
        .select('*')
        .ilike('nome', `%${termo}%`)
        .limit(5);

      if (error) throw error;
      setClientesSugestoes(data || []);
    } catch (error) {
      console.error('Erro ao buscar clientes:', error);
    }
  };

  // Navegação por teclado na busca
  const handleKeyDown = (e) => {
    if (clientesSugestoes.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndiceSelecionado(prev =>
        prev < clientesSugestoes.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndiceSelecionado(prev => prev > 0 ? prev - 1 : -1);
    } else if (e.key === 'Enter' && indiceSelecionado >= 0) {
      e.preventDefault();
      adicionarCliente(clientesSugestoes[indiceSelecionado]);
    }
  };

  // Buscar forma de pagamento
  const handleBuscarFormaPagamento = (termo) => {
    setBuscaFormaPagamento(termo);
    setIndicePagamentoSelecionado(-1);
    setMostrarSugestoesPagamento(true);

    if (termo.length === 0) {
      setFormasPagamentoFiltradas(FORMAS_PAGAMENTO);
    } else {
      const filtradas = FORMAS_PAGAMENTO.filter(forma =>
        forma.toLowerCase().includes(termo.toLowerCase())
      );
      setFormasPagamentoFiltradas(filtradas);
    }
  };

  // Navegação por teclado na busca de forma de pagamento
  const handleKeyDownPagamento = (e) => {
    if (formasPagamentoFiltradas.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndicePagamentoSelecionado(prev =>
        prev < formasPagamentoFiltradas.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndicePagamentoSelecionado(prev =>
        prev > 0 ? prev - 1 : formasPagamentoFiltradas.length - 1
      );
    } else if (e.key === 'Enter' && indicePagamentoSelecionado >= 0) {
      e.preventDefault();
      selecionarFormaPagamento(formasPagamentoFiltradas[indicePagamentoSelecionado]);
    } else if (e.key === 'Escape') {
      setMostrarSugestoesPagamento(false);
    }
  };

  // Selecionar forma de pagamento
  const selecionarFormaPagamento = (forma) => {
    setFormData({...formData, forma_pagamento: forma});
    setBuscaFormaPagamento(forma);
    setMostrarSugestoesPagamento(false);
    setFormasPagamentoFiltradas([]);
    setIndicePagamentoSelecionado(-1);
  };

  // Adicionar cliente à lista
  const adicionarCliente = async (cliente) => {
    // Verificar se já foi adicionado
    if (clientesSelecionados.find(c => c.id === cliente.id)) {
      toast.error('Cliente já adicionado!');
      return;
    }

    // Buscar endereços do cliente
    try {
      const { data, error } = await supabase
        .from('enderecos')
        .select('*')
        .eq('cliente_id', cliente.id)
        .order('is_principal', { ascending: false });

      if (error) throw error;

      // Adicionar cliente à lista
      setClientesSelecionados([...clientesSelecionados, cliente]);

      // Adicionar endereços do cliente à lista global (com referência ao cliente)
      if (data && data.length > 0) {
        const enderecosComCliente = data.map(end => ({
          ...end,
          cliente_nome: cliente.nome
        }));

        setTodosEnderecos(prev => {
          const novosEnderecos = [...prev, ...enderecosComCliente];

          // Se é o primeiro endereço adicionado, seleciona automaticamente
          if (prev.length === 0 && enderecosComCliente.length > 0) {
            const primeiroEndereco = enderecosComCliente[0];
            setEnderecoSelecionado(primeiroEndereco);
            // Detectar região do endereço (salva ou por cidade/bairro)
            const regiao = primeiroEndereco.regiao || detectarRegiao(primeiroEndereco.cidade, primeiroEndereco.bairro);
            if (regiao) {
              handleRegiaoChange(regiao);
            }
          }

          return novosEnderecos;
        });
      }

      setBuscarCliente('');
      setClientesSugestoes([]);
      setIndiceSelecionado(-1);
      toast.success(`Cliente ${cliente.nome} adicionado!`);
    } catch (error) {
      console.error('Erro ao buscar endereços:', error);
      toast.error('Erro ao carregar endereços do cliente');
    }
  };

  // Remover cliente da lista
  const removerCliente = (clienteId) => {
    // Verificar se algum endereço em edição pertence a este cliente
    const enderecoEditadoDoCliente = todosEnderecos.find(
      e => e.id === enderecoEmEdicao && e.cliente_id === clienteId
    );
    if (enderecoEditadoDoCliente) {
      cancelarEdicaoEndereco();
    }

    // Remover cliente
    setClientesSelecionados(clientesSelecionados.filter(c => c.id !== clienteId));

    // Remover endereços do cliente
    const novosEnderecos = todosEnderecos.filter(e => e.cliente_id !== clienteId);
    setTodosEnderecos(novosEnderecos);

    // Se o endereço selecionado era desse cliente, limpar seleção
    if (enderecoSelecionado && enderecoSelecionado.cliente_id === clienteId) {
      setEnderecoSelecionado(null);
    }

    // Fechar formulário de novo endereço se estava aberto para este cliente
    if (mostrarNovoEndereco === clienteId) {
      setMostrarNovoEndereco(null);
    }
  };

  // Selecionar endereço único para o romaneio
  const selecionarEndereco = (endereco) => {
    setEnderecoSelecionado(endereco);

    // Detectar região automaticamente baseada no bairro ou cidade
    const regiaoDetectada = detectarRegiao(endereco.cidade, endereco.bairro);

    if (regiaoDetectada) {
      handleRegiaoChange(regiaoDetectada);
    } else if (endereco.regiao) {
      // Fallback: usar região salva no endereço (caso exista)
      handleRegiaoChange(endereco.regiao);
    }
  };

  // Salvar novo endereço
  const salvarNovoEndereco = async (clienteId) => {
    try {
      // Validação básica
      if (!novoEndereco.logradouro || !novoEndereco.numero || !novoEndereco.bairro || !novoEndereco.cidade) {
        toast.error('Preencha todos os campos obrigatórios do endereço');
        return;
      }

      // Detectar região automaticamente
      const regiaoDetectada = detectarRegiao(novoEndereco.cidade, novoEndereco.bairro);
      const regiaoFinal = regiaoDetectada || novoEndereco.regiao || '';

      const enderecoParaInserir = {
        cliente_id: clienteId,
        logradouro: novoEndereco.logradouro,
        numero: novoEndereco.numero,
        complemento: novoEndereco.complemento,
        bairro: novoEndereco.bairro,
        cidade: novoEndereco.cidade,
        cep: novoEndereco.cep,
        regiao: regiaoFinal,
        is_principal: false
      };

      const { data, error } = await supabase
        .from('enderecos')
        .insert([enderecoParaInserir])
        .select();

      if (error) throw error;

      if (data && data.length > 0) {
        const novoEnderecoSalvo = data[0];
        const cliente = clientesSelecionados.find(c => c.id === clienteId);

        // Adicionar à lista de endereços com nome do cliente
        const enderecoComCliente = {
          ...novoEnderecoSalvo,
          cliente_nome: cliente?.nome
        };

        setTodosEnderecos([...todosEnderecos, enderecoComCliente]);

        // Selecionar automaticamente o novo endereço
        setEnderecoSelecionado(enderecoComCliente);
        if (regiaoFinal) {
          handleRegiaoChange(regiaoFinal);
        }

        // Limpar formulário e fechar
        setNovoEndereco({
          logradouro: '',
          numero: '',
          complemento: '',
          bairro: '',
          cidade: '',
          cep: '',
          regiao: ''
        });
        setMostrarNovoEndereco(null);

        toast.success('Endereço cadastrado com sucesso!');
      }
    } catch (error) {
      console.error('Erro ao salvar endereço:', error);
      toast.error('Erro ao salvar endereço');
    }
  };

  // Iniciar edição de endereço
  const iniciarEdicaoEndereco = (endereco) => {
    setEnderecoEmEdicao(endereco.id);
    setDadosEdicao({
      logradouro: endereco.logradouro || '',
      numero: endereco.numero || '',
      complemento: endereco.complemento || '',
      bairro: endereco.bairro || '',
      cidade: endereco.cidade || '',
      cep: endereco.cep || '',
      regiao: endereco.regiao || ''
    });
    // Fechar formulário de novo endereço se estiver aberto
    setMostrarNovoEndereco(null);
  };

  // Cancelar edição de endereço
  const cancelarEdicaoEndereco = () => {
    setEnderecoEmEdicao(null);
    setDadosEdicao({
      logradouro: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      cep: '',
      regiao: ''
    });
  };

  // Salvar edição de endereço
  const salvarEdicaoEndereco = async () => {
    try {
      // Validação básica
      if (!dadosEdicao.logradouro || !dadosEdicao.numero || !dadosEdicao.bairro || !dadosEdicao.cidade) {
        toast.error('Preencha todos os campos obrigatórios do endereço');
        return;
      }

      // Detectar região automaticamente
      const regiaoDetectada = detectarRegiao(dadosEdicao.cidade, dadosEdicao.bairro);
      const regiaoFinal = regiaoDetectada || dadosEdicao.regiao || '';

      const enderecoAtualizado = {
        logradouro: dadosEdicao.logradouro,
        numero: dadosEdicao.numero,
        complemento: dadosEdicao.complemento,
        bairro: dadosEdicao.bairro,
        cidade: dadosEdicao.cidade,
        cep: dadosEdicao.cep,
        regiao: regiaoFinal
      };


      const { data, error } = await supabase
        .from('enderecos')
        .update(enderecoAtualizado)
        .eq('id', enderecoEmEdicao)
        .select();

      if (error) throw error;


      // Pegar o endereço antigo para manter o cliente_nome e outras propriedades
      const enderecoAntigo = todosEnderecos.find(e => e.id === enderecoEmEdicao);

      // Criar novo objeto completo com todas as propriedades
      const enderecoCompleto = {
        id: enderecoEmEdicao,
        cliente_id: enderecoAntigo?.cliente_id,
        cliente_nome: enderecoAntigo?.cliente_nome,
        logradouro: dadosEdicao.logradouro,
        numero: dadosEdicao.numero,
        complemento: dadosEdicao.complemento,
        bairro: dadosEdicao.bairro,
        cidade: dadosEdicao.cidade,
        cep: dadosEdicao.cep,
        regiao: regiaoFinal,
        is_principal: enderecoAntigo?.is_principal || false
      };


      // Atualizar a lista local de endereços
      const novosEnderecos = todosEnderecos.map(end => {
        if (end.id === enderecoEmEdicao) {
          return enderecoCompleto;
        }
        return end;
      });

      setTodosEnderecos(novosEnderecos);

      // Se o endereço editado estava selecionado, atualizar completamente
      if (enderecoSelecionado?.id === enderecoEmEdicao) {
        setEnderecoSelecionado(enderecoCompleto);
        if (regiaoFinal) {
          handleRegiaoChange(regiaoFinal);
        }
      }

      // Limpar estado de edição
      cancelarEdicaoEndereco();
      toast.success('Endereço atualizado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao atualizar endereço:', error);
      toast.error('Erro ao atualizar endereço');
    }
  };

  // Atualizar região do novo endereço quando cidade ou bairro mudam
  useEffect(() => {
    if (novoEndereco.cidade || novoEndereco.bairro) {
      const regiaoDetectada = detectarRegiao(novoEndereco.cidade, novoEndereco.bairro);
      if (regiaoDetectada) {
        setNovoEndereco(prev => ({ ...prev, regiao: regiaoDetectada }));
      }
    }
  }, [novoEndereco.cidade, novoEndereco.bairro]);

  // Limpar formulário quando fechar o formulário de novo endereço
  useEffect(() => {
    if (mostrarNovoEndereco === null) {
      setNovoEndereco({
        logradouro: '',
        numero: '',
        complemento: '',
        bairro: '',
        cidade: '',
        cep: '',
        regiao: ''
      });
    }
  }, [mostrarNovoEndereco]);

  // Atualizar região do endereço em edição quando cidade ou bairro mudam
  useEffect(() => {
    if (enderecoEmEdicao && (dadosEdicao.cidade || dadosEdicao.bairro)) {
      const regiaoDetectada = detectarRegiao(dadosEdicao.cidade, dadosEdicao.bairro);
      if (regiaoDetectada) {
        setDadosEdicao(prev => ({ ...prev, regiao: regiaoDetectada }));
      }
    }
  }, [dadosEdicao.cidade, dadosEdicao.bairro, enderecoEmEdicao]);

  // Sincronizar campo de busca de forma de pagamento com formData
  useEffect(() => {
    if (formData.forma_pagamento && formData.forma_pagamento !== buscaFormaPagamento) {
      setBuscaFormaPagamento(formData.forma_pagamento);
    }
  }, [formData.forma_pagamento]);

  // Resetar campos de troco quando forma de pagamento mudar
  useEffect(() => {
    if (formData.forma_pagamento !== 'Receber Dinheiro') {
      setFormData(prev => ({
        ...prev,
        precisa_troco: false,
        valor_troco: 0
      }));
    }
  }, [formData.forma_pagamento]);

  // Formas de pagamento que precisam informar valor da venda
  const formasPagamentoComValorVenda = ['Receber Dinheiro', 'Receber Máquina', 'Pagar MP'];

  // Resetar valor_venda quando forma de pagamento mudar para uma que não precisa
  useEffect(() => {
    if (!formasPagamentoComValorVenda.includes(formData.forma_pagamento)) {
      setFormData(prev => ({
        ...prev,
        valor_venda: 0
      }));
    }
  }, [formData.forma_pagamento]);

  // Verificar se Bruno terá entrega única no período (Manhã ou Tarde)
  const verificarEntregaUnicaBruno = async (data, periodo, motoboy) => {
    if (motoboy !== 'Bruno') {
      setIsEntregaUnica(false);
      return false;
    }

    setVerificandoEntregaUnica(true);
    try {
      // Buscar o ID do Bruno
      const { data: motoboyData } = await supabase
        .from('motoboys')
        .select('id')
        .eq('nome', 'Bruno')
        .single();

      if (!motoboyData) {
        setIsEntregaUnica(false);
        return false;
      }

      // Contar entregas do Bruno na data para o MESMO período
      const { data: entregasDoPeriodo } = await supabase
        .from('entregas')
        .select('regiao')
        .eq('motoboy_id', motoboyData.id)
        .eq('data_entrega', data)
        .eq('periodo', periodo);

      setRegioesDoPeriodo((entregasDoPeriodo || []).map(e => e.regiao));

      // Só é entrega única se não existe nenhuma entrega no período (a nova será a única)
      const isUnica = (entregasDoPeriodo || []).length === 0;
      setIsEntregaUnica(isUnica);
      return isUnica;
    } catch (error) {
      console.error('Erro ao verificar entrega única:', error);
      setIsEntregaUnica(false);
      return false;
    } finally {
      setVerificandoEntregaUnica(false);
    }
  };

  // Verificar entrega única quando motoboy, data ou período mudar
  useEffect(() => {
    if (formData.motoboy === 'Bruno' && formData.data_entrega && formData.periodo) {
      verificarEntregaUnicaBruno(formData.data_entrega, formData.periodo, formData.motoboy);
    } else {
      setIsEntregaUnica(false);
      setRegioesDoPeriodo([]);
    }
  }, [formData.motoboy, formData.data_entrega, formData.periodo]);

  // null = data anterior à regra nova, vale a tabela antiga
  const valorPortoBeloDoForm = regraPortoBeloVale(formData.data_entrega)
    ? valorPortoBelo([...regioesDoPeriodo, 'PORTO BELO'])
    : null;

  // Calcular valor automaticamente (considera entrega única para Bruno)
  const calcularValor = (regiao, motoboy, entregaUnica = isEntregaUnica) => {
    if (regiao === 'OUTRO' || !regiao || !motoboy) return 0;

    // Porto Belo com o Bruno tem regra própria (depende de Itapema no período)
    if (motoboy === 'Bruno' && regiao === 'PORTO BELO' && valorPortoBeloDoForm !== null) {
      return valorPortoBeloDoForm;
    }

    // Se for Bruno e entrega única, usar tabela especial
    if (motoboy === 'Bruno' && entregaUnica) {
      return VALORES_ENTREGA_UNICA_BRUNO[regiao] || 0;
    }

    // Motoboy "Outro": usa a mesma tabela de valores do Marcio
    if (motoboy === 'Outro') {
      return VALORES_ENTREGA.Marcio[regiao] || 0;
    }

    return VALORES_ENTREGA[motoboy]?.[regiao] || 0;
  };

  // Recalcular valor quando isEntregaUnica mudar
  useEffect(() => {
    if (formData.motoboy === 'Bruno' && formData.regiao && formData.regiao !== 'OUTRO') {
      const novoValor = calcularValor(formData.regiao, formData.motoboy, isEntregaUnica);
      setFormData(prev => ({
        ...prev,
        valor_entrega: novoValor
      }));
    }
  }, [isEntregaUnica, valorPortoBeloDoForm]);

  // Sábado: todas as entregas são do Bruno no período da Manhã
  const isSabado = (dateStr) => {
    if (!dateStr) return false;
    return new Date(dateStr + 'T12:00:00').getDay() === 6;
  };

  // Atualizar região
  const handleRegiaoChange = (regiao) => {

    setFormData(prevFormData => {
      // Sábado: sempre Bruno, independente da região
      const motoboy = isSabado(prevFormData.data_entrega)
        ? 'Bruno'
        : (regiao === 'OUTRO' ? prevFormData.motoboy : (MOTOBOY_POR_REGIAO[regiao] || 'Marcio'));
      const valor = calcularValor(regiao, motoboy, motoboy === 'Bruno' ? isEntregaUnica : false);


      return {
        ...prevFormData,
        regiao,
        motoboy,
        periodo: isSabado(prevFormData.data_entrega) ? 'Manhã' : prevFormData.periodo,
        valor_entrega: valor
      };
    });
  };

  const handleDataChange = (novaData) => {
    const prevEhSabado = isSabado(formData.data_entrega);
    const novoEhSabado = isSabado(novaData);

    if (novoEhSabado) {
      // Qualquer dia → Sábado: forçar Bruno + Manhã
      const novoValor = calcularValor(formData.regiao, 'Bruno', false);
      setFormData(prev => ({
        ...prev,
        data_entrega: novaData,
        motoboy: 'Bruno',
        periodo: 'Manhã',
        valor_entrega: novoValor
      }));
    } else if (prevEhSabado) {
      // Sábado → outro dia: reaplicar motoboy normal pela região
      const motoboyNormal = formData.regiao && formData.regiao !== 'OUTRO'
        ? (MOTOBOY_POR_REGIAO[formData.regiao] || 'Marcio')
        : formData.motoboy;
      const novoValor = calcularValor(formData.regiao, motoboyNormal);
      setFormData(prev => ({
        ...prev,
        data_entrega: novaData,
        motoboy: motoboyNormal,
        periodo: 'Tarde',
        valor_entrega: novoValor
      }));
    } else {
      setFormData(prev => ({ ...prev, data_entrega: novaData }));
    }
  };

  // Atualizar motoboy
  const handleMotoboyChange = (motoboy) => {
    const valor = calcularValor(formData.regiao, motoboy, motoboy === 'Bruno' ? isEntregaUnica : false);
    setFormData({
      ...formData,
      motoboy,
      motoboy_outro_nome: motoboy === 'Outro' ? formData.motoboy_outro_nome : '',
      valor_entrega: valor
    });
  };

  // Validar formulário
  const validarFormulario = () => {
    const novosErros = {};

    if (clientesSelecionados.length === 0) {
      novosErros.cliente = 'Adicione pelo menos um cliente';
    }

    if (!enderecoSelecionado) {
      novosErros.endereco = 'Selecione um endereço para a entrega';
    }

    if (!formData.numero_requisicao) novosErros.requisicao = 'Número de requisição obrigatório';
    if (!formData.regiao) novosErros.regiao = 'Selecione a região';
    if (formData.regiao === 'OUTRO' && !formData.outra_cidade) novosErros.outra_cidade = 'Informe a cidade';
    if (!formData.data_entrega) novosErros.data = 'Data obrigatória';
    if (!formData.forma_pagamento) novosErros.pagamento = 'Forma de pagamento obrigatória';
    if (!formData.motoboy) novosErros.motoboy = 'Selecione o motoboy';
    if (formData.motoboy === 'Outro' && !formData.motoboy_outro_nome.trim()) novosErros.motoboy_outro_nome = 'Informe o nome do motoboy';

    // Validar troco quando forma de pagamento é "Receber Dinheiro"
    if (formData.forma_pagamento === 'Receber Dinheiro' && formData.precisa_troco) {
      if (!formData.valor_troco || formData.valor_troco <= 0) {
        novosErros.valor_troco = 'Informe o valor do troco';
      }
    }

    // Validar valor da venda quando forma de pagamento exige
    if (formasPagamentoComValorVenda.includes(formData.forma_pagamento)) {
      if (!formData.valor_venda || formData.valor_venda <= 0) {
        novosErros.valor_venda = 'Informe o valor a cobrar';
      }
    }

    setErrors(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  // Funções para gerenciar endereços do novo cliente
  const addEnderecoNovoCliente = () => {
    setNovoCliente({
      ...novoCliente,
      enderecos: [
        ...novoCliente.enderecos,
        {
          logradouro: '',
          numero: '',
          complemento: '',
          bairro: '',
          cidade: '',
          cep: '',
          regiao: '',
          is_principal: false
        }
      ]
    });
  };

  const removeEnderecoNovoCliente = (index) => {
    if (novoCliente.enderecos.length === 1) {
      toast.error('É necessário pelo menos um endereço');
      return;
    }
    setNovoCliente({
      ...novoCliente,
      enderecos: novoCliente.enderecos.filter((_, i) => i !== index)
    });
  };

  const updateEnderecoNovoCliente = (index, field, value) => {
    const newEnderecos = [...novoCliente.enderecos];
    newEnderecos[index] = { ...newEnderecos[index], [field]: value };

    // Auto-detectar região quando cidade ou bairro mudam
    if (field === 'cidade' || field === 'bairro') {
      const cidade = field === 'cidade' ? value : newEnderecos[index].cidade;
      const bairro = field === 'bairro' ? value : newEnderecos[index].bairro;
      const regiaoDetectada = detectarRegiao(cidade, bairro);
      newEnderecos[index].regiao = regiaoDetectada || '';
    }

    setNovoCliente({ ...novoCliente, enderecos: newEnderecos });
  };

  const handleCepNovoCliente = async (index, value) => {
    const cepFormatado = formatarCep(value);
    updateEnderecoNovoCliente(index, 'cep', cepFormatado);
    const cepLimpo = value.replace(/\D/g, '');
    if (cepLimpo.length === 8) {
      const enderecoCep = await buscarCep(cepLimpo);
      if (enderecoCep) {
        setNovoCliente(prev => {
          const newEnderecos = [...prev.enderecos];
          newEnderecos[index] = {
            ...newEnderecos[index],
            cep: cepFormatado,
            logradouro: enderecoCep.logradouro || newEnderecos[index].logradouro,
            bairro: enderecoCep.bairro || newEnderecos[index].bairro,
            cidade: enderecoCep.cidade || newEnderecos[index].cidade,

          };
          const regiaoDetectada = detectarRegiao(newEnderecos[index].cidade, newEnderecos[index].bairro);
          if (regiaoDetectada) newEnderecos[index].regiao = regiaoDetectada;
          return { ...prev, enderecos: newEnderecos };
        });
        toast.success('Endereço preenchido pelo CEP');
      }
    }
  };

  // Cadastrar novo cliente
  const handleCadastrarCliente = async () => {
    if (!novoCliente.nome || !novoCliente.telefone) {
      toast.error('Preencha nome e telefone');
      return;
    }

    if (!novoCliente.enderecos.some(end => end.logradouro && end.numero && end.cidade)) {
      toast.error('Preencha pelo menos um endereço completo (Rua, Número e Cidade)');
      return;
    }

    const toastId = toast.loading('Cadastrando cliente...');

    try {
      // Verificar se já existe cliente com o mesmo nome
      const { data: clienteExistente } = await supabase
        .from('clientes')
        .select('id, nome')
        .ilike('nome', novoCliente.nome.trim())
        .limit(1);

      if (clienteExistente && clienteExistente.length > 0) {
        toast.error(`Já existe um cliente cadastrado com o nome "${clienteExistente[0].nome}"`, { id: toastId });
        return;
      }

      // 1. Criar cliente
      const { data: clienteData, error: clienteError } = await supabase
        .from('clientes')
        .insert([{
          nome: novoCliente.nome,
          cpf: novoCliente.cpf || null,
          telefone: novoCliente.telefone,
          email: novoCliente.email || null
        }])
        .select()
        .single();

      if (clienteError) throw clienteError;

      // 2. Criar endereços
      const enderecosParaInserir = novoCliente.enderecos
        .filter(end => end.logradouro && end.numero && end.cidade)
        .map((end, index) => {
          const regiaoDetectada = detectarRegiao(end.cidade, end.bairro);
          return {
            cliente_id: clienteData.id,
            logradouro: end.logradouro,
            numero: end.numero,
            complemento: end.complemento || null,
            bairro: end.bairro || null,
            cidade: end.cidade,
            cep: end.cep || null,
            regiao: regiaoDetectada || end.regiao || null,
            is_principal: index === 0
          };
        });

      if (enderecosParaInserir.length > 0) {
        const { error: enderecoError } = await supabase
          .from('enderecos')
          .insert(enderecosParaInserir);

        if (enderecoError) throw enderecoError;
      }

      toast.success('Cliente cadastrado com sucesso!', { id: toastId });

      // Adicionar cliente à lista de selecionados
      adicionarCliente(clienteData);

      // Limpar e fechar modal
      setNovoCliente({
        nome: '',
        cpf: '',
        telefone: '',
        email: '',
        enderecos: [{
          logradouro: '',
          numero: '',
          complemento: '',
          bairro: '',
          cidade: '',
          cep: '',
          regiao: '',
          is_principal: true
        }]
      });
      setShowCadastroCliente(false);
      setBuscarCliente('');
      setClientesSugestoes([]);
    } catch (error) {
      console.error('Erro ao cadastrar cliente:', error);
      toast.error('Erro ao cadastrar cliente: ' + error.message, { id: toastId });
    }
  };

  // Salvar romaneio
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validarFormulario()) {
      toast.error('Por favor, preencha todos os campos obrigatórios');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('Criando romaneio...');

    try {
      // Buscar ID do motoboy pelo nome (para "Outro", usa o nome digitado e cria o registro se necessário)
      let motoboyId = null;
      const nomeMotoboyFinal = formData.motoboy === 'Outro' ? formData.motoboy_outro_nome.trim() : formData.motoboy;
      if (nomeMotoboyFinal) {
        const { data: motoboyData } = await supabase
          .from('motoboys')
          .select('id')
          .eq('nome', nomeMotoboyFinal)
          .limit(1);

        motoboyId = motoboyData?.[0]?.id || null;

        if (!motoboyId && formData.motoboy === 'Outro') {
          const { data: novoMotoboy, error: novoMotoboyError } = await supabase
            .from('motoboys')
            .insert({ nome: nomeMotoboyFinal })
            .select('id')
            .single();

          if (novoMotoboyError) throw novoMotoboyError;
          motoboyId = novoMotoboy.id;
        }
      }

      const enderecoTexto = enderecoSelecionado.endereco_completo ||
        `${enderecoSelecionado.logradouro}, ${enderecoSelecionado.numero}${enderecoSelecionado.complemento ? ' - ' + enderecoSelecionado.complemento : ''} - ${enderecoSelecionado.bairro}, ${enderecoSelecionado.cidade}`;

      // Corrigir timezone: adicionar hora ao meio-dia para evitar mudança de dia
      const dataEntregaCorrigida = formData.data_entrega + 'T12:00:00';

      // Preparar array com IDs dos clientes adicionais (todos exceto o primeiro)
      const clientesAdicionais = clientesSelecionados.slice(1).map(c => c.id);

      // Criar apenas UMA entrega (usando o primeiro cliente como principal)
      const entregaParaInserir = {
        cliente_id: clientesSelecionados[0].id,
        endereco_id: enderecoSelecionado.id,
        requisicao: formData.numero_requisicao,
        endereco_destino: enderecoTexto,
        regiao: formData.regiao,
        outra_cidade: formData.regiao === 'OUTRO' ? formData.outra_cidade : null,
        tipo: 'moto',
        data_criacao: new Date().toISOString(),
        data_entrega: dataEntregaCorrigida,
        periodo: formData.periodo,
        status: 'Produzindo no Laboratório',
        motoboy_id: motoboyId,
        forma_pagamento: formData.forma_pagamento,
        valor: formData.valor_entrega,
        item_geladeira: formData.item_geladeira,
        buscar_receita: formData.buscar_receita,
        coleta: formData.coleta,
        enviar_brinde: formData.enviar_brinde,
        brinde_descricao: formData.enviar_brinde ? formData.brinde_descricao : null,
        horario_entrega: formData.tipo_horario ? (
          formData.tipo_horario === 'de_ate' ? `de ${formData.hora1} até ${formData.hora2}` :
          formData.tipo_horario === 'ate' ? `até ${formData.hora1}` :
          formData.tipo_horario === 'antes' ? `antes das ${formData.hora1}` :
          formData.tipo_horario === 'depois' ? `depois das ${formData.hora1}` : null
        ) : null,
        observacoes: formData.observacoes,
        atendente: user?.usuario || '',
        atendente_id: user?.id || null,
        clientes_adicionais: clientesAdicionais,
        precisa_troco: formData.forma_pagamento === 'Receber Dinheiro' ? formData.precisa_troco : false,
        valor_troco: formData.forma_pagamento === 'Receber Dinheiro' && formData.precisa_troco ? formData.valor_troco : 0,
        valor_venda: formasPagamentoComValorVenda.includes(formData.forma_pagamento) ? formData.valor_venda : 0,
        // Snapshot dos dados do endereço no momento da criação
        endereco_logradouro: enderecoSelecionado.logradouro,
        endereco_numero: enderecoSelecionado.numero,
        endereco_complemento: enderecoSelecionado.complemento,
        endereco_bairro: enderecoSelecionado.bairro,
        endereco_cidade: enderecoSelecionado.cidade,
        endereco_cep: enderecoSelecionado.cep
      };

      const { data: entregasCriadas, error } = await supabase
        .from('entregas')
        .insert([entregaParaInserir])
        .select();

      if (error) throw error;


      // Atualizar valores de entregas do Bruno que não são mais entrega única
      if (formData.motoboy === 'Bruno' && motoboyId) {
        try {
          // Contar entregas do Bruno no mesmo período
          const { count: countPeriodo } = await supabase
            .from('entregas')
            .select('*', { count: 'exact', head: true })
            .eq('motoboy_id', motoboyId)
            .eq('data_entrega', dataEntregaCorrigida)
            .eq('periodo', formData.periodo);

          // Se tem mais de 1 entrega no período, nenhuma desse período é "única"
          const naoEhMaisUnica = (countPeriodo || 0) > 1;

          if (naoEhMaisUnica) {
            // Buscar entregas do Bruno no mesmo período que têm valor de entrega única
            const { data: entregasParaAtualizar } = await supabase
              .from('entregas')
              .select('id, regiao, valor')
              .eq('motoboy_id', motoboyId)
              .eq('data_entrega', dataEntregaCorrigida)
              .eq('periodo', formData.periodo)
              .neq('id', entregasCriadas[0].id);

            if (entregasParaAtualizar && entregasParaAtualizar.length > 0) {
              for (const entrega of entregasParaAtualizar) {
                const valorUnico = VALORES_ENTREGA_UNICA_BRUNO[entrega.regiao];
                const valorNormal = VALORES_ENTREGA['Bruno']?.[entrega.regiao];
                // Porto Belo segue a regra própria, aplicada logo abaixo
                if (entrega.regiao === 'PORTO BELO' && regraPortoBeloVale(formData.data_entrega)) continue;
                // Só atualizar se o valor atual é o de entrega única
                if (valorUnico && valorNormal && entrega.valor === valorUnico) {
                  await supabase
                    .from('entregas')
                    .update({ valor: valorNormal })
                    .eq('id', entrega.id);
                }
              }
            }
          }
        } catch (err) {
          console.error('Erro ao atualizar entregas únicas do Bruno:', err);
        }

        // Porto Belo: a nova entrega (ex.: Itapema) pode mudar o valor das outras
        try {
          await ajustarPortoBelo(supabase, {
            motoboyId,
            data: formData.data_entrega,
            periodo: formData.periodo,
            ignorarId: entregasCriadas[0].id // fica o valor mostrado no formulário
          });
        } catch (err) {
          console.error('Erro ao ajustar valores de Porto Belo:', err);
          toast.warning('Confira o valor das entregas de Porto Belo deste período');
        }
      }

      // Invalidar queries relevantes
      await queryClient.invalidateQueries({ queryKey: ['entregas'] });
      await queryClient.invalidateQueries({ queryKey: ['receitas'] });
      await queryClient.refetchQueries({ queryKey: ['entregas'] });

      toast.success('Romaneio criado com sucesso!', { id: toastId });

      // Aguardar um pouco antes de navegar para o usuário ver o toast
      setTimeout(() => navigate(-1), 1000);
    } catch (error) {
      console.error('Erro ao criar romaneio:', error);
      toast.error('Erro ao criar romaneio: ' + error.message, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header Customizado */}
      <div className="py-4 sm:py-8 shadow-sm" style={{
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
              <h1 className="text-2xl sm:text-4xl font-bold text-white">Novo Romaneio</h1>
              <p className="text-sm sm:text-base text-white opacity-90 mt-0.5 sm:mt-1">Crie uma nova ordem de entrega</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <form onSubmit={handleSubmit}>
        {/* Informações do Romaneio */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6 mb-4 sm:mb-6">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-4 sm:mb-6">
            Informações do Romaneio
          </h3>

          {/* Cliente */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '500',
              color: theme.colors.text,
              marginBottom: '0.5rem'
            }}>
              Cliente(s) *
            </label>
            <input
              type="text"
              value={buscarCliente}
              onChange={(e) => handleBuscarCliente(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Buscar cliente por nome, CPF ou telefone..."
              style={{
                width: '100%',
                padding: '0.75rem',
                border: `1px solid ${errors.cliente ? theme.colors.danger : theme.colors.border}`,
                borderRadius: '0.5rem',
                fontSize: '0.875rem'
              }}
            />
            {clientesSugestoes.length > 0 && (
              <div style={{
                position: 'absolute',
                zIndex: 10,
                background: 'white',
                border: `1px solid ${theme.colors.border}`,
                borderRadius: '0.5rem',
                marginTop: '0.25rem',
                maxHeight: '200px',
                overflowY: 'auto',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                width: '100%'
              }}>
                {clientesSugestoes.map((cliente, index) => (
                  <div
                    key={cliente.id}
                    onClick={() => adicionarCliente(cliente)}
                    onMouseEnter={() => setIndiceSelecionado(index)}
                    style={{
                      padding: '0.75rem',
                      cursor: 'pointer',
                      borderBottom: index < clientesSugestoes.length - 1 ? `1px solid ${theme.colors.border}` : 'none',
                      background: index === indiceSelecionado ? '#e3f2fd' : 'white',
                      transition: 'background 0.15s'
                    }}
                  >
                    <p style={{ fontWeight: '500', margin: 0 }}>{cliente.nome}</p>
                    <p style={{ fontSize: '0.75rem', color: theme.colors.textLight, margin: 0 }}>
                      {cliente.telefone}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {buscarCliente.length >= 2 && clientesSugestoes.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setNovoCliente(prev => ({ ...prev, nome: buscarCliente }));
                  setShowCadastroCliente(true);
                }}
                style={{
                  marginTop: '0.5rem',
                  padding: '0.5rem 1rem',
                  background: theme.colors.primary,
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer'
                }}
              >
                + Cadastrar Novo Cliente
              </button>
            )}
            {errors.cliente && (
              <p style={{ color: theme.colors.danger, fontSize: '0.75rem', marginTop: '0.25rem' }}>
                {errors.cliente}
              </p>
            )}
          </div>

          {/* Clientes Selecionados */}
          {clientesSelecionados.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Clientes Selecionados ({clientesSelecionados.length})
              </label>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {clientesSelecionados.map((cliente) => (
                  <div
                    key={cliente.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.5rem 0.75rem',
                      background: '#e3f2fd',
                      borderRadius: '1rem',
                      fontSize: '0.875rem'
                    }}
                  >
                    <span>{cliente.nome}</span>
                    <button
                      type="button"
                      onClick={() => removerCliente(cliente.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: theme.colors.danger,
                        cursor: 'pointer',
                        padding: '0.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '1rem'
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seleção de Endereço - Agrupado por Cliente */}
          {clientesSelecionados.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Endereço de Entrega *
              </label>

              {clientesSelecionados.map((cliente) => {
                const enderecosDoCliente = todosEnderecos.filter(e => e.cliente_id === cliente.id);

                return (
                  <div key={cliente.id} style={{
                    marginBottom: '1.5rem',
                    padding: '1rem',
                    border: `1px solid ${theme.colors.border}`,
                    borderRadius: '0.5rem',
                    background: '#f8fafc'
                  }}>
                    {/* Nome do Cliente */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.75rem'
                    }}>
                      <h4 style={{
                        margin: 0,
                        fontSize: '0.875rem',
                        fontWeight: '600',
                        color: theme.colors.primary
                      }}>
                        {cliente.nome}
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          if (mostrarNovoEndereco === cliente.id) {
                            setMostrarNovoEndereco(null);
                          } else {
                            setMostrarNovoEndereco(cliente.id);
                            // Fechar edição se estiver aberta
                            if (enderecoEmEdicao) {
                              cancelarEdicaoEndereco();
                            }
                          }
                        }}
                        style={{
                          padding: '0.375rem 0.75rem',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: theme.colors.primary,
                          background: 'white',
                          border: `1px solid ${theme.colors.primary}`,
                          borderRadius: '0.5rem',
                          cursor: 'pointer'
                        }}
                      >
                        {mostrarNovoEndereco === cliente.id ? 'Cancelar' : '+ Novo Endereço'}
                      </button>
                    </div>

                    {/* Formulário de Novo Endereço */}
                    {mostrarNovoEndereco === cliente.id && (
                      <div style={{
                        padding: '1rem',
                        background: 'white',
                        borderRadius: '0.5rem',
                        marginBottom: '0.75rem',
                        border: `1px solid ${theme.colors.border}`
                      }}>
                        <h5 style={{
                          margin: '0 0 0.75rem 0',
                          fontSize: '0.8rem',
                          fontWeight: '600',
                          color: theme.colors.text
                        }}>
                          Cadastrar Novo Endereço
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                          <div>
                            <input
                              type="text"
                              placeholder="CEP"
                              value={novoEndereco.cep}
                              maxLength={9}
                              onChange={async (e) => {
                                const cepFormatado = formatarCep(e.target.value);
                                setNovoEndereco(prev => ({ ...prev, cep: cepFormatado }));
                                const cepLimpo = e.target.value.replace(/\D/g, '');
                                if (cepLimpo.length === 8) {
                                  const enderecoCep = await buscarCep(cepLimpo);
                                  if (enderecoCep) {
                                    setNovoEndereco(prev => ({
                                      ...prev,
                                      cep: cepFormatado,
                                      logradouro: enderecoCep.logradouro || prev.logradouro,
                                      bairro: enderecoCep.bairro || prev.bairro,
                                      cidade: enderecoCep.cidade || prev.cidade,

                                    }));
                                    toast.success('Endereço preenchido pelo CEP');
                                  }
                                }
                              }}
                              style={{
                                width: '100%',
                                padding: '0.5rem',
                                border: `1px solid ${theme.colors.border}`,
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem'
                              }}
                            />
                          </div>

                          <div>
                            <input
                              type="text"
                              placeholder="Região (auto-detectada)"
                              value={novoEndereco.regiao}
                              readOnly
                              style={{
                                width: '100%',
                                padding: '0.5rem',
                                border: `1px solid ${theme.colors.border}`,
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem',
                                background: '#f1f5f9'
                              }}
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <input
                              type="text"
                              placeholder="Rua *"
                              value={novoEndereco.logradouro}
                              onChange={(e) => setNovoEndereco({ ...novoEndereco, logradouro: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '0.5rem',
                                border: `1px solid ${theme.colors.border}`,
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem'
                              }}
                            />
                          </div>

                          <div>
                            <input
                              type="text"
                              placeholder="Número *"
                              value={novoEndereco.numero}
                              onChange={(e) => setNovoEndereco({ ...novoEndereco, numero: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '0.5rem',
                                border: `1px solid ${theme.colors.border}`,
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem'
                              }}
                            />
                          </div>

                          <div>
                            <input
                              type="text"
                              placeholder="Complemento"
                              value={novoEndereco.complemento}
                              onChange={(e) => setNovoEndereco({ ...novoEndereco, complemento: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '0.5rem',
                                border: `1px solid ${theme.colors.border}`,
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem'
                              }}
                            />
                          </div>

                          <div>
                            <input
                              type="text"
                              placeholder="Bairro *"
                              value={novoEndereco.bairro}
                              onChange={(e) => setNovoEndereco({ ...novoEndereco, bairro: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '0.5rem',
                                border: `1px solid ${theme.colors.border}`,
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem'
                              }}
                            />
                          </div>

                          <div>
                            <input
                              type="text"
                              placeholder="Cidade *"
                              value={novoEndereco.cidade}
                              onChange={(e) => setNovoEndereco({ ...novoEndereco, cidade: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '0.5rem',
                                border: `1px solid ${theme.colors.border}`,
                                borderRadius: '0.5rem',
                                fontSize: '0.75rem'
                              }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => salvarNovoEndereco(cliente.id)}
                          style={{
                            marginTop: '0.75rem',
                            padding: '0.5rem 1rem',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: 'white',
                            background: theme.colors.primary,
                            border: 'none',
                            borderRadius: '0.5rem',
                            cursor: 'pointer',
                            width: '100%'
                          }}
                        >
                          Salvar Endereço
                        </button>
                      </div>
                    )}

                    {/* Lista de Endereços do Cliente */}
                    {enderecosDoCliente.length > 0 ? (
                      enderecosDoCliente.map((endereco) => {
                        // Se este endereço está sendo editado, mostrar formulário de edição
                        if (enderecoEmEdicao === endereco.id) {
                          return (
                            <div
                              key={endereco.id}
                              style={{
                                padding: '1rem',
                                background: 'white',
                                borderRadius: '0.5rem',
                                marginBottom: '0.75rem',
                                border: `2px solid ${theme.colors.primary}`
                              }}
                            >
                              <h5 style={{
                                margin: '0 0 0.75rem 0',
                                fontSize: '0.8rem',
                                fontWeight: '600',
                                color: theme.colors.text
                              }}>
                                Editando Endereço
                              </h5>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                                <div>
                                  <input
                                    type="text"
                                    placeholder="CEP"
                                    value={dadosEdicao.cep}
                                    maxLength={9}
                                    onChange={async (e) => {
                                      const cepFormatado = formatarCep(e.target.value);
                                      setDadosEdicao(prev => ({ ...prev, cep: cepFormatado }));
                                      const cepLimpo = e.target.value.replace(/\D/g, '');
                                      if (cepLimpo.length === 8) {
                                        const enderecoCep = await buscarCep(cepLimpo);
                                        if (enderecoCep) {
                                          setDadosEdicao(prev => ({
                                            ...prev,
                                            cep: cepFormatado,
                                            logradouro: enderecoCep.logradouro || prev.logradouro,
                                            bairro: enderecoCep.bairro || prev.bairro,
                                            cidade: enderecoCep.cidade || prev.cidade,
      
                                          }));
                                          toast.success('Endereço preenchido pelo CEP');
                                        }
                                      }
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '0.5rem',
                                      border: `1px solid ${theme.colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.75rem'
                                    }}
                                  />
                                </div>

                                <div>
                                  <input
                                    type="text"
                                    placeholder="Região (auto-detectada)"
                                    value={dadosEdicao.regiao}
                                    readOnly
                                    style={{
                                      width: '100%',
                                      padding: '0.5rem',
                                      border: `1px solid ${theme.colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.75rem',
                                      background: '#f1f5f9'
                                    }}
                                  />
                                </div>

                                <div className="sm:col-span-2">
                                  <input
                                    type="text"
                                    placeholder="Rua *"
                                    value={dadosEdicao.logradouro}
                                    onChange={(e) => setDadosEdicao({ ...dadosEdicao, logradouro: e.target.value })}
                                    style={{
                                      width: '100%',
                                      padding: '0.5rem',
                                      border: `1px solid ${theme.colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.75rem'
                                    }}
                                  />
                                </div>

                                <div>
                                  <input
                                    type="text"
                                    placeholder="Número *"
                                    value={dadosEdicao.numero}
                                    onChange={(e) => setDadosEdicao({ ...dadosEdicao, numero: e.target.value })}
                                    style={{
                                      width: '100%',
                                      padding: '0.5rem',
                                      border: `1px solid ${theme.colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.75rem'
                                    }}
                                  />
                                </div>

                                <div>
                                  <input
                                    type="text"
                                    placeholder="Complemento"
                                    value={dadosEdicao.complemento}
                                    onChange={(e) => setDadosEdicao({ ...dadosEdicao, complemento: e.target.value })}
                                    style={{
                                      width: '100%',
                                      padding: '0.5rem',
                                      border: `1px solid ${theme.colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.75rem'
                                    }}
                                  />
                                </div>

                                <div>
                                  <input
                                    type="text"
                                    placeholder="Bairro *"
                                    value={dadosEdicao.bairro}
                                    onChange={(e) => setDadosEdicao({ ...dadosEdicao, bairro: e.target.value })}
                                    style={{
                                      width: '100%',
                                      padding: '0.5rem',
                                      border: `1px solid ${theme.colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.75rem'
                                    }}
                                  />
                                </div>

                                <div>
                                  <input
                                    type="text"
                                    placeholder="Cidade *"
                                    value={dadosEdicao.cidade}
                                    onChange={(e) => setDadosEdicao({ ...dadosEdicao, cidade: e.target.value })}
                                    style={{
                                      width: '100%',
                                      padding: '0.5rem',
                                      border: `1px solid ${theme.colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.75rem'
                                    }}
                                  />
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                                <button
                                  type="button"
                                  onClick={salvarEdicaoEndereco}
                                  style={{
                                    flex: 1,
                                    padding: '0.5rem 1rem',
                                    fontSize: '0.75rem',
                                    fontWeight: '500',
                                    color: 'white',
                                    background: theme.colors.primary,
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    cursor: 'pointer'
                                  }}
                                >
                                  Salvar
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelarEdicaoEndereco}
                                  style={{
                                    flex: 1,
                                    padding: '0.5rem 1rem',
                                    fontSize: '0.75rem',
                                    fontWeight: '500',
                                    color: theme.colors.text,
                                    background: 'white',
                                    border: `1px solid ${theme.colors.border}`,
                                    borderRadius: '0.5rem',
                                    cursor: 'pointer'
                                  }}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          );
                        }

                        // Caso contrário, mostrar endereço normal
                        return (
                          <div
                            key={endereco.id}
                            style={{
                              padding: '0.75rem',
                              border: `2px solid ${enderecoSelecionado?.id === endereco.id ? theme.colors.primary : theme.colors.border}`,
                              borderRadius: '0.5rem',
                              marginBottom: '0.5rem',
                              background: enderecoSelecionado?.id === endereco.id ? '#f0f9ff' : 'white',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem'
                            }}
                          >
                            <input
                              type="radio"
                              name="endereco"
                              checked={enderecoSelecionado?.id === endereco.id}
                              onChange={() => selecionarEndereco(endereco)}
                              style={{ cursor: 'pointer' }}
                            />
                            <div
                              onClick={() => selecionarEndereco(endereco)}
                              style={{ flex: 1, cursor: 'pointer' }}
                            >
                              <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: '500' }}>
                                {endereco.endereco_completo || `${endereco.logradouro}, ${endereco.numero}${endereco.complemento ? ' - ' + endereco.complemento : ''} - ${endereco.bairro}, ${endereco.cidade}`}
                              </p>
                              {endereco.regiao && (
                                <p style={{ margin: 0, fontSize: '0.75rem', color: theme.colors.textLight, marginTop: '0.25rem' }}>
                                  Região: {endereco.regiao}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                iniciarEdicaoEndereco(endereco);
                              }}
                              style={{
                                padding: '0.375rem 0.75rem',
                                fontSize: '0.7rem',
                                fontWeight: '500',
                                color: theme.colors.primary,
                                background: 'white',
                                border: `1px solid ${theme.colors.primary}`,
                                borderRadius: '0.5rem',
                                cursor: 'pointer'
                              }}
                            >
                              Editar
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <p style={{
                        margin: 0,
                        fontSize: '0.75rem',
                        color: theme.colors.textLight,
                        fontStyle: 'italic'
                      }}>
                        Nenhum endereço cadastrado. Clique em "+ Novo Endereço" para adicionar.
                      </p>
                    )}
                  </div>
                );
              })}

              {errors.endereco && (
                <p style={{ color: theme.colors.danger, fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  {errors.endereco}
                </p>
              )}
            </div>
          )}

          {/* Número da Requisição */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '500',
              color: theme.colors.text,
              marginBottom: '0.5rem'
            }}>
              Número da Requisição *
            </label>
            <input
              type="text"
              value={formData.numero_requisicao}
              onChange={(e) => setFormData({...formData, numero_requisicao: e.target.value})}
              placeholder="Ex: REQ-001"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: `1px solid ${errors.requisicao ? theme.colors.danger : theme.colors.border}`,
                borderRadius: '0.5rem',
                fontSize: '0.875rem'
              }}
            />
            {errors.requisicao && (
              <p style={{ color: theme.colors.danger, fontSize: '0.75rem', marginTop: '0.25rem' }}>
                {errors.requisicao}
              </p>
            )}
          </div>

          {/* Grid: Região e Data */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
            <CustomDropdown
              label="Cidade/Região *"
              options={REGIOES.map(regiao => ({ value: regiao, label: regiao }))}
              value={formData.regiao}
              onChange={handleRegiaoChange}
              placeholder="Selecione a cidade"
              error={errors.regiao}
            />

            <CustomDatePicker
              label="Data de Entrega *"
              value={formData.data_entrega}
              onChange={handleDataChange}
              placeholder="Selecione a data"
            />
          </div>

          {/* Outra Cidade (se OUTRO) */}
          {formData.regiao === 'OUTRO' && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Nome da Cidade *
              </label>
              <input
                type="text"
                value={formData.outra_cidade}
                onChange={(e) => setFormData({...formData, outra_cidade: e.target.value})}
                placeholder="Digite o nome da cidade"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `1px solid ${errors.outra_cidade ? theme.colors.danger : theme.colors.border}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem'
                }}
              />
            </div>
          )}

          {/* Grid: Período e Forma de Pagamento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
            <CustomDropdown
              label="Período de Entrega *"
              options={[
                { value: 'Manhã', label: 'Manhã' },
                { value: 'Tarde', label: 'Tarde' }
              ]}
              value={formData.periodo}
              onChange={(value) => setFormData({...formData, periodo: value})}
              placeholder="Selecione o período"
            />

            <div style={{ position: 'relative' }}>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Forma de Pagamento *
              </label>
              <input
                type="text"
                value={buscaFormaPagamento}
                onChange={(e) => handleBuscarFormaPagamento(e.target.value)}
                onKeyDown={handleKeyDownPagamento}
                onFocus={() => {
                  setMostrarSugestoesPagamento(true);
                  if (formasPagamentoFiltradas.length === 0) {
                    setFormasPagamentoFiltradas(FORMAS_PAGAMENTO);
                  }
                }}
                onBlur={() => {
                  // Delay para permitir clique na sugestão
                  setTimeout(() => setMostrarSugestoesPagamento(false), 200);
                }}
                placeholder="Digite ou selecione a forma de pagamento..."
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `1px solid ${errors.pagamento ? theme.colors.danger : theme.colors.border}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem'
                }}
              />
              {mostrarSugestoesPagamento && formasPagamentoFiltradas.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'white',
                  border: `1px solid ${theme.colors.border}`,
                  borderRadius: '0.5rem',
                  marginTop: '0.25rem',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  zIndex: 1000
                }}>
                  {formasPagamentoFiltradas.map((forma, index) => (
                    <div
                      key={forma}
                      onClick={() => selecionarFormaPagamento(forma)}
                      onMouseEnter={() => setIndicePagamentoSelecionado(index)}
                      style={{
                        padding: '0.75rem',
                        cursor: 'pointer',
                        borderBottom: index < formasPagamentoFiltradas.length - 1 ? `1px solid ${theme.colors.border}` : 'none',
                        background: index === indicePagamentoSelecionado ? '#e3f2fd' : 'white',
                        transition: 'background 0.15s'
                      }}
                    >
                      <p style={{ margin: 0, fontSize: '0.875rem' }}>{forma}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Valor a Cobrar - aparece para Receber Dinheiro, Receber Máquina e Pagar MP */}
          {formasPagamentoComValorVenda.includes(formData.forma_pagamento) && (
            <div style={{
              marginBottom: '1rem',
              padding: '1rem',
              background: '#e8f5e9',
              border: '2px solid #4caf50',
              borderRadius: '0.5rem'
            }}>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '600',
                color: '#2e7d32',
                marginBottom: '0.5rem'
              }}>
                Valor a Cobrar (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.valor_venda || ''}
                onChange={(e) => setFormData({...formData, valor_venda: parseFloat(e.target.value) || 0})}
                onWheel={(e) => e.target.blur()}
                placeholder="Ex: 150.00"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `2px solid ${errors.valor_venda ? theme.colors.danger : '#4caf50'}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  background: 'white'
                }}
              />
              {errors.valor_venda && (
                <p style={{ color: theme.colors.danger, fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  {errors.valor_venda}
                </p>
              )}
              {!errors.valor_venda && formData.valor_venda > 0 && (
                <div style={{
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  background: '#1b5e20',
                  borderRadius: '0.5rem',
                  textAlign: 'center'
                }}>
                  <p style={{ margin: 0, color: 'white', fontSize: '0.875rem', fontWeight: '500' }}>
                    {formData.forma_pagamento === 'Receber Máquina' ? 'Receber na Máquina:' :
                     formData.forma_pagamento === 'Pagar MP' ? 'Cobrar via MP:' : 'Valor a Receber:'}
                  </p>
                  <p style={{ margin: '0.25rem 0 0 0', color: 'white', fontSize: '1.5rem', fontWeight: '700' }}>
                    R$ {formData.valor_venda.toFixed(2).replace('.', ',')}
                  </p>
                </div>
              )}
              {!formData.valor_venda && (
                <p style={{
                  fontSize: '0.75rem',
                  color: '#2e7d32',
                  marginTop: '0.25rem',
                  fontWeight: '500'
                }}>
                  Informe o valor a ser cobrado nesta entrega.
                </p>
              )}
            </div>
          )}

          {/* Pergunta de Troco - aparece apenas quando forma de pagamento é "Receber Dinheiro" */}
          {formData.forma_pagamento === 'Receber Dinheiro' && (
            <div style={{
              marginBottom: '1rem',
              padding: '1rem',
              background: '#fff9e6',
              border: '2px solid #ffc107',
              borderRadius: '0.5rem'
            }}>
              <div style={{ marginBottom: '0.75rem' }}>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: '#f57c00',
                  marginBottom: '0.5rem'
                }}>
                  Precisa de troco?
                </label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    cursor: 'pointer',
                    fontSize: '0.875rem'
                  }}>
                    <input
                      type="radio"
                      name="precisa_troco"
                      checked={formData.precisa_troco === true}
                      onChange={() => setFormData({...formData, precisa_troco: true})}
                      style={{ marginRight: '0.5rem' }}
                    />
                    Sim
                  </label>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    cursor: 'pointer',
                    fontSize: '0.875rem'
                  }}>
                    <input
                      type="radio"
                      name="precisa_troco"
                      checked={formData.precisa_troco === false}
                      onChange={() => setFormData({...formData, precisa_troco: false, valor_troco: 0})}
                      style={{ marginRight: '0.5rem' }}
                    />
                    Não
                  </label>
                </div>
              </div>

              {formData.precisa_troco && (
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    color: '#f57c00',
                    marginBottom: '0.5rem'
                  }}>
                    Valor a ser pago (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.valor_troco || ''}
                    onChange={(e) => setFormData({...formData, valor_troco: parseFloat(e.target.value) || 0})}
                    placeholder="Ex: 50.00"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: `2px solid ${errors.valor_troco ? theme.colors.danger : '#ffc107'}`,
                      borderRadius: '0.5rem',
                      fontSize: '0.875rem',
                      background: 'white'
                    }}
                  />
                  <p style={{
                    fontSize: '0.75rem',
                    color: '#f57c00',
                    marginTop: '0.25rem',
                    fontWeight: '500'
                  }}>
                    Valor que o cliente vai entregar ao motoboy.
                  </p>
                  <div style={{ marginTop: '0.75rem' }}>
                    <label style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      color: '#f57c00',
                      marginBottom: '0.5rem'
                    }}>
                      Mandar troco (R$)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={
                        formData.valor_troco && formData.valor_venda
                          ? `R$ ${(formData.valor_troco - formData.valor_venda).toFixed(2)}`
                          : '—'
                      }
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '2px solid #ffc107',
                        borderRadius: '0.5rem',
                        fontSize: '0.875rem',
                        background: '#fff9e6',
                        color: '#f57c00',
                        fontWeight: '700',
                        cursor: 'default'
                      }}
                    />
                    <p style={{ fontSize: '0.75rem', color: '#f57c00', marginTop: '0.25rem', fontWeight: '500' }}>
                      Valor a ser pago − Valor a Cobrar
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Grid: Motoboy e Valor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div>
              <CustomDropdown
                label="Motoboy *"
                options={[
                  { value: 'Marcio', label: 'Marcio' },
                  { value: 'Bruno', label: 'Bruno' },
                  { value: 'Outro', label: 'Outro' }
                ]}
                value={formData.motoboy}
                onChange={handleMotoboyChange}
                placeholder="Selecione o motoboy"
                error={errors.motoboy}
              />
              <p style={{ fontSize: '0.75rem', color: theme.colors.textLight, marginTop: '0.25rem' }}>
                Valor calculado automaticamente
              </p>
            </div>

            <div>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Valor da Entrega (R$)
                {formData.motoboy === 'Bruno' && isEntregaUnica && (
                  <span style={{
                    marginLeft: '0.5rem',
                    padding: '2px 8px',
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    fontSize: '0.7rem',
                    fontWeight: 'bold',
                    borderRadius: '4px',
                    border: '1px solid #fbbf24'
                  }}>
                    ENTREGA ÚNICA
                  </span>
                )}
                {verificandoEntregaUnica && (
                  <span style={{
                    marginLeft: '0.5rem',
                    fontSize: '0.7rem',
                    color: theme.colors.muted
                  }}>
                    verificando...
                  </span>
                )}
              </label>
              {userType === 'admin' ? (
                <input
                  type="number"
                  step="0.01"
                  value={formData.valor_entrega}
                  onChange={(e) => setFormData({...formData, valor_entrega: parseFloat(e.target.value) || 0})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: `1px solid ${isEntregaUnica && formData.motoboy === 'Bruno' ? '#fbbf24' : theme.colors.border}`,
                    borderRadius: '0.5rem',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    color: theme.colors.primary,
                    backgroundColor: isEntregaUnica && formData.motoboy === 'Bruno' ? '#fffbeb' : 'white'
                  }}
                />
              ) : (
                <div style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `1px solid ${theme.colors.border}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: theme.colors.primary,
                  backgroundColor: '#f8fafc'
                }}>
                  R$ {Number(formData.valor_entrega).toFixed(2).replace('.', ',')}
                </div>
              )}
            </div>
          </div>

          {/* Nome do Outro Motoboy */}
          {formData.motoboy === 'Outro' && (
            <div className="mb-3 sm:mb-4">
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Nome do Motoboy *
              </label>
              <input
                type="text"
                value={formData.motoboy_outro_nome}
                onChange={(e) => setFormData({...formData, motoboy_outro_nome: e.target.value})}
                placeholder="Digite o nome do motoboy"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `1px solid ${errors.motoboy_outro_nome ? theme.colors.danger : theme.colors.border}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem'
                }}
              />
              {errors.motoboy_outro_nome && (
                <p style={{ color: theme.colors.danger, fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  {errors.motoboy_outro_nome}
                </p>
              )}
            </div>
          )}

          {/* Horário de Entrega */}
          <div className="mb-3 sm:mb-4" style={{ padding: '0.75rem', border: formData.tipo_horario ? '2px solid #2563eb' : '1px solid #e2e8f0', borderRadius: '0.5rem', backgroundColor: formData.tipo_horario ? '#eff6ff' : 'white' }}>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>
              Horário de Entrega (opcional)
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: formData.tipo_horario ? '0.75rem' : 0 }}>
              {[
                { value: 'de_ate', label: 'de H até H' },
                { value: 'ate', label: 'até H' },
                { value: 'antes', label: 'antes das H' },
                { value: 'depois', label: 'depois das H' }
              ].map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setFormData(prev => ({
                    ...prev,
                    tipo_horario: prev.tipo_horario === opt.value ? '' : opt.value,
                    hora1: prev.tipo_horario === opt.value ? '' : prev.hora1,
                    hora2: prev.tipo_horario === opt.value ? '' : prev.hora2
                  }))}
                  style={{
                    padding: '0.4rem 0.75rem',
                    border: formData.tipo_horario === opt.value ? '2px solid #2563eb' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: formData.tipo_horario === opt.value ? '#dbeafe' : 'white',
                    color: formData.tipo_horario === opt.value ? '#1e40af' : '#64748b',
                    fontWeight: formData.tipo_horario === opt.value ? '600' : '400',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  {opt.label}
                </button>
              ))}
              {formData.tipo_horario && (
                <button type="button"
                  onClick={() => setFormData(prev => ({ ...prev, tipo_horario: '', hora1: '', hora2: '' }))}
                  style={{ padding: '0.4rem 0.75rem', border: '2px solid #fca5a5', borderRadius: '0.5rem', background: '#fef2f2', color: '#dc2626', fontWeight: '500', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  Limpar
                </button>
              )}
            </div>
            {formData.tipo_horario && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {formData.tipo_horario === 'de_ate' && <span style={{ fontSize: '0.875rem', color: '#1e40af', fontWeight: '500' }}>de</span>}
                {formData.tipo_horario === 'ate' && <span style={{ fontSize: '0.875rem', color: '#1e40af', fontWeight: '500' }}>até</span>}
                {formData.tipo_horario === 'antes' && <span style={{ fontSize: '0.875rem', color: '#1e40af', fontWeight: '500' }}>antes das</span>}
                {formData.tipo_horario === 'depois' && <span style={{ fontSize: '0.875rem', color: '#1e40af', fontWeight: '500' }}>depois das</span>}
                <input
                  type="text"
                  value={formData.hora1}
                  onChange={e => setFormData(prev => ({ ...prev, hora1: e.target.value }))}
                  placeholder="ex: 8H"
                  style={{ padding: '0.4rem 0.5rem', border: '2px solid #2563eb', borderRadius: '0.375rem', fontSize: '0.875rem', fontWeight: '600', color: '#1e40af', background: 'white', width: '70px' }}
                />
                {formData.tipo_horario === 'de_ate' && (
                  <>
                    <span style={{ fontSize: '0.875rem', color: '#1e40af', fontWeight: '500' }}>até</span>
                    <input
                      type="text"
                      value={formData.hora2}
                      onChange={e => setFormData(prev => ({ ...prev, hora2: e.target.value }))}
                      placeholder="ex: 12H"
                      style={{ padding: '0.4rem 0.5rem', border: '2px solid #2563eb', borderRadius: '0.375rem', fontSize: '0.875rem', fontWeight: '600', color: '#1e40af', background: 'white', width: '70px' }}
                    />
                  </>
                )}
              </div>
            )}
          </div>

          {/* Grid: Item de Geladeira, Buscar Receita, Coleta e Brinde */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-4 mb-3 sm:mb-4">
            {/* Item de Geladeira */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Item de Geladeira? *
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, item_geladeira: true})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: formData.item_geladeira ? '2px solid #0891b2' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: formData.item_geladeira ? '#cffafe' : 'white',
                    color: formData.item_geladeira ? '#0891b2' : '#64748b',
                    fontWeight: formData.item_geladeira ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, item_geladeira: false})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: !formData.item_geladeira ? '2px solid #64748b' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: !formData.item_geladeira ? '#f1f5f9' : 'white',
                    color: !formData.item_geladeira ? '#1e293b' : '#64748b',
                    fontWeight: !formData.item_geladeira ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Não
                </button>
              </div>
            </div>

            {/* Buscar Receita */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Reter Receita? *
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, buscar_receita: true})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: formData.buscar_receita ? '2px solid #f97316' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: formData.buscar_receita ? '#ffedd5' : 'white',
                    color: formData.buscar_receita ? '#c2410c' : '#64748b',
                    fontWeight: formData.buscar_receita ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, buscar_receita: false})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: !formData.buscar_receita ? '2px solid #64748b' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: !formData.buscar_receita ? '#f1f5f9' : 'white',
                    color: !formData.buscar_receita ? '#1e293b' : '#64748b',
                    fontWeight: !formData.buscar_receita ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Não
                </button>
              </div>
            </div>

            {/* Coleta */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Coleta? *
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, coleta: true})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: formData.coleta ? '2px solid #4caf50' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: formData.coleta ? '#e8f5e9' : 'white',
                    color: formData.coleta ? '#2e7d32' : '#64748b',
                    fontWeight: formData.coleta ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, coleta: false})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: !formData.coleta ? '2px solid #64748b' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: !formData.coleta ? '#f1f5f9' : 'white',
                    color: !formData.coleta ? '#1e293b' : '#64748b',
                    fontWeight: !formData.coleta ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Não
                </button>
              </div>
            </div>

            {/* Enviar Brinde */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                Enviar Brinde? *
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, enviar_brinde: true})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: formData.enviar_brinde ? '2px solid #d946ef' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: formData.enviar_brinde ? '#fae8ff' : 'white',
                    color: formData.enviar_brinde ? '#a21caf' : '#64748b',
                    fontWeight: formData.enviar_brinde ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, enviar_brinde: false, brinde_descricao: ''})}
                  style={{
                    padding: '0.5rem 1.5rem',
                    border: !formData.enviar_brinde ? '2px solid #64748b' : '2px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    background: !formData.enviar_brinde ? '#f1f5f9' : 'white',
                    color: !formData.enviar_brinde ? '#1e293b' : '#64748b',
                    fontWeight: !formData.enviar_brinde ? '600' : '400',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  Não
                </button>
              </div>
            </div>
          </div>

          {/* Descrição do Brinde */}
          {formData.enviar_brinde && (
            <div className="mb-3 sm:mb-4">
              <label style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: theme.colors.text,
                marginBottom: '0.5rem'
              }}>
                O que é o brinde? *
              </label>
              <input
                type="text"
                value={formData.brinde_descricao}
                onChange={(e) => setFormData({...formData, brinde_descricao: e.target.value})}
                placeholder="Ex: Amostra grátis, brinde promocional..."
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `1px solid ${theme.colors.border}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem'
                }}
              />
            </div>
          )}

          {/* Observações */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '500',
              color: theme.colors.text,
              marginBottom: '0.5rem'
            }}>
              Observações
            </label>
            <textarea
              value={formData.observacoes}
              onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
              placeholder="Informações adicionais sobre a entrega"
              rows={4}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: `1px solid ${theme.colors.border}`,
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                resize: 'vertical'
              }}
            />
          </div>
        </div>

        {/* Botões */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full sm:w-auto"
            style={{
              padding: '0.75rem 1.5rem',
              background: 'white',
              color: theme.colors.text,
              border: `1px solid ${theme.colors.border}`,
              borderRadius: '0.5rem',
              fontSize: '0.9375rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto"
            style={{
              padding: '0.75rem 1.5rem',
              background: loading ? theme.colors.textLight : theme.colors.primary,
              color: 'white',
              border: 'none',
              borderRadius: '0.5rem',
              fontSize: '0.9375rem',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Criando...' : 'Criar Romaneio'}
          </button>
        </div>
      </form>
      </div>

      {/* Modal de Cadastro de Cliente */}
      <Dialog open={showCadastroCliente} onOpenChange={setShowCadastroCliente}>
        <DialogContent style={{ maxWidth: '900px', maxHeight: '90vh', overflowY: 'auto' }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#376295' }}>Cadastrar Novo Cliente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Informações Básicas */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={novoCliente.nome}
                  onChange={(e) => setNovoCliente({ ...novoCliente, nome: e.target.value })}
                  placeholder="Digite o nome completo"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    CPF
                  </label>
                  <input
                    type="text"
                    value={novoCliente.cpf}
                    onChange={(e) => setNovoCliente({ ...novoCliente, cpf: e.target.value })}
                    placeholder="000.000.000-00"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Telefone *
                  </label>
                  <input
                    type="text"
                    value={novoCliente.telefone}
                    onChange={(e) => setNovoCliente({ ...novoCliente, telefone: e.target.value })}
                    placeholder="(00) 00000-0000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  E-mail
                </label>
                <input
                  type="email"
                  value={novoCliente.email}
                  onChange={(e) => setNovoCliente({ ...novoCliente, email: e.target.value })}
                  placeholder="cliente@email.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* Seção de Endereços */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex justify-between items-center pt-2">
                <h3 className="text-sm font-semibold text-slate-700">Endereços</h3>
                <button
                  type="button"
                  onClick={addEnderecoNovoCliente}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar Endereço
                </button>
              </div>

              {novoCliente.enderecos.map((endereco, index) => (
                <div key={`endereco-${index}`} className="bg-slate-50 rounded-lg border border-slate-200 p-4">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-sm font-semibold text-slate-700">
                      Endereço {index + 1} {index === 0 && "(Principal)"}
                    </h4>
                    {novoCliente.enderecos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEnderecoNovoCliente(index)}
                        className="p-1.5 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        CEP
                      </label>
                      <input
                        type="text"
                        value={endereco.cep || ""}
                        onChange={(e) => handleCepNovoCliente(index, e.target.value)}
                        placeholder="00000-000"
                        maxLength={9}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div className="grid grid-cols-[2fr_1fr] gap-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Rua/Logradouro *
                        </label>
                        <input
                          type="text"
                          value={endereco.logradouro}
                          onChange={(e) => updateEnderecoNovoCliente(index, 'logradouro', e.target.value)}
                          placeholder="Nome da rua"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Número *
                        </label>
                        <input
                          type="text"
                          value={endereco.numero}
                          onChange={(e) => updateEnderecoNovoCliente(index, 'numero', e.target.value)}
                          placeholder="123"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Bairro
                        </label>
                        <input
                          type="text"
                          value={endereco.bairro}
                          onChange={(e) => updateEnderecoNovoCliente(index, 'bairro', e.target.value)}
                          placeholder="Nome do bairro"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Cidade *
                        </label>
                        <input
                          type="text"
                          value={endereco.cidade}
                          onChange={(e) => updateEnderecoNovoCliente(index, 'cidade', e.target.value)}
                          placeholder="Ex: Balneário Camboriú"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Complemento
                      </label>
                      <input
                        type="text"
                        value={endereco.complemento}
                        onChange={(e) => updateEnderecoNovoCliente(index, 'complemento', e.target.value)}
                        placeholder="Apto, Bloco, etc."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Região (auto-detectada)
                      </label>
                      <input
                        type="text"
                        value={endereco.regiao || ''}
                        readOnly
                        placeholder="Preencha cidade e bairro"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 text-slate-600"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Botões de Ação */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowCadastroCliente(false);
                  setNovoCliente({
                    nome: '',
                    cpf: '',
                    telefone: '',
                    email: '',
                    enderecos: [{
                      logradouro: '',
                      numero: '',
                      complemento: '',
                      bairro: '',
                      cidade: '',
                      cep: '',
                      regiao: '',
                      is_principal: true
                    }]
                  });
                }}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCadastrarCliente}
                className="flex-1 px-4 py-2 rounded-lg font-medium text-white transition-colors"
                style={{ backgroundColor: '#376295' }}
              >
                Cadastrar
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
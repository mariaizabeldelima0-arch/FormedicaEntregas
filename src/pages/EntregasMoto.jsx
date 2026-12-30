import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { theme } from '@/lib/theme';
import { supabase } from '@/api/supabaseClient';
import { toast } from 'sonner';
import { fetchAllRows, fetchAllRowsParalelo } from '@/utils/fetchAllRows';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Package,
  Truck,
  Check,
  Search,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Banknote,
  Phone,
  Snowflake,
  FileText,
  Sunrise,
  Sun,
  MapPin,
  User,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Paperclip
} from 'lucide-react';
import { PageHeader, LoadingState, EmptyState } from '@/components';

// Componente de Dropdown Customizado
function CustomDropdown({ options, value, onChange, placeholder }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);
  const displayText = selectedOption ? selectedOption.label : placeholder;

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', textAlign: 'left' }}
      >
        <span className="text-sm text-slate-700">{displayText}</span>
        <svg
          className={`w-4 h-4 text-slate-500 transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="absolute z-50 w-full mt-1 bg-white shadow-lg overflow-hidden"
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: '0.5rem',
            maxHeight: '200px',
            overflowY: 'auto'
          }}
        >
          {options.map((option, index) => (
            <div
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className="px-3 py-3 cursor-pointer transition-colors text-sm text-slate-700"
              style={{
                backgroundColor: value === option.value ? '#e3f2fd' : 'white',
                fontWeight: value === option.value ? '500' : 'normal',
                borderBottom: index < options.length - 1 ? '1px solid #e2e8f0' : 'none'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#e3f2fd'}
              onMouseLeave={(e) => e.target.style.backgroundColor = value === option.value ? '#e3f2fd' : 'white'}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Guarda a última lista de "Todos": ao voltar para ela, aparece na hora
let todasGuardadas = null;

// Página de entregas por moto
export default function EntregasMoto() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState(() => sessionStorage.getItem('entregas_moto_view') || 'day');
  const [selectedDate, setSelectedDate] = useState(() => {
    const saved = sessionStorage.getItem('entregas_moto_data');
    return saved ? new Date(saved + 'T00:00:00') : new Date();
  });
  const [currentMonthDate, setCurrentMonthDate] = useState(() => {
    const saved = sessionStorage.getItem('entregas_moto_data');
    return saved ? new Date(saved + 'T00:00:00') : new Date();
  });
  const [entregas, setEntregas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(() => sessionStorage.getItem('entregas_moto_search') || '');
  const [filtroStatus, setFiltroStatus] = useState(() => sessionStorage.getItem('entregas_moto_status') || '');
  const [cardSelecionado, setCardSelecionado] = useState('total');
  const [filtros, setFiltros] = useState(() => {
    try {
      const saved = sessionStorage.getItem('entregas_moto_filtros');
      return saved ? JSON.parse(saved) : { status: '', atendente: '', motoboy: '', regiao: '', periodo: '' };
    } catch { return { status: '', atendente: '', motoboy: '', regiao: '', periodo: '' }; }
  });

  // Persistir filtros no sessionStorage
  useEffect(() => {
    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const dd = String(selectedDate.getDate()).padStart(2, '0');
    sessionStorage.setItem('entregas_moto_data', `${yyyy}-${mm}-${dd}`);
    sessionStorage.setItem('entregas_moto_view', viewMode);
    sessionStorage.setItem('entregas_moto_search', searchTerm);
    sessionStorage.setItem('entregas_moto_status', filtroStatus);
    sessionStorage.setItem('entregas_moto_filtros', JSON.stringify(filtros));
  }, [selectedDate, viewMode, searchTerm, filtroStatus, filtros]);

  // Estados para modals
  const [detalhesOpen, setDetalhesOpen] = useState(false);
  const [entregaSelecionada, setEntregaSelecionada] = useState(null);

  // Estado para lista de usuários (atendentes/admins)
  const [usuarios, setUsuarios] = useState([]);

  // Query client para invalidar cache
  const queryClient = useQueryClient();

  // Mutation para atualizar receita recebida
  const updateReceitaMutation = useMutation({
    mutationFn: async ({ entregaId, recebida }) => {
      const { error } = await supabase
        .from('entregas')
        .update({ receita_recebida: recebida })
        .eq('id', entregaId);

      if (error) throw error;
    },
    onSuccess: (_, { recebida }) => {
      // Recarregar entregas
      loadEntregas({ silencioso: true });
      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      toast.success(recebida ? 'Receita marcada como recebida!' : 'Receita marcada como pendente!');
    },
    onError: (error) => {
      toast.error('Erro ao atualizar receita: ' + error.message);
    },
  });

  // Função para gerar dias do mês
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push({ day: '', isCurrentMonth: false });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const dayDate = new Date(year, month, i);
      days.push({
        day: i,
        isCurrentMonth: true,
        isSelected: i === selectedDate.getDate() &&
                   month === selectedDate.getMonth() &&
                   year === selectedDate.getFullYear(),
        date: dayDate
      });
    }

    return days;
  };

  // Em "Por Dia" busca só o dia escolhido; em "Todos" (null) busca o histórico inteiro
  const dataBuscada = viewMode === 'day' ? selectedDate.toISOString().split('T')[0] : null;
  const ultimaBuscaRef = React.useRef(0);

  // Carregar entregas (com dados de exemplo)
  const loadEntregas = async ({ silencioso = false } = {}) => {
    // Se a pessoa trocar de dia antes da resposta chegar, a resposta antiga é ignorada
    const numeroDaBusca = ++ultimaBuscaRef.current;
    if (!silencioso) {
      if (!dataBuscada && todasGuardadas) {
        // Mostra a lista guardada e atualiza por trás
        setEntregas(todasGuardadas);
        setLoading(false);
      } else {
        setLoading(true);
      }
    }
    try {
      // Em "Todos" são muitas páginas, então vêm várias ao mesmo tempo
      const buscar = dataBuscada ? fetchAllRows : fetchAllRowsParalelo;
      const data = await buscar((from, to) => {
        let query = supabase
          .from('entregas')
          .select(`
            *,
            cliente:clientes(id, nome, telefone, cpf),
            endereco:enderecos(id, logradouro, numero, bairro, cidade, complemento, cep),
            motoboy:motoboys(id, nome),
            anexos(id, tipo)
          `)
          .eq('tipo', 'moto');

        if (dataBuscada) query = query.eq('data_entrega', dataBuscada);

        return query
          .order('data_entrega', { ascending: true })
          .order('id')
          .range(from, to);
      });

      // Buscar os clientes adicionais de todas as entregas juntos (em lotes de 100)
      const idsAdicionais = [...new Set((data || []).flatMap(e => e.clientes_adicionais || []))];
      const lotes = [];
      for (let i = 0; i < idsAdicionais.length; i += 100) {
        lotes.push(idsAdicionais.slice(i, i + 100));
      }
      const respostas = await Promise.all(lotes.map(ids =>
        supabase.from('clientes').select('id, nome, telefone').in('id', ids)
      ));
      const clientesPorId = new Map(
        respostas.flatMap(r => r.data || []).map(c => [c.id, c])
      );

      // Juntar os clientes adicionais e processar snapshot de endereço
      const entregasComClientesAdicionais = (data || []).map((entrega) => {
          const clientesAdicionaisData = (entrega.clientes_adicionais || [])
            .map(id => clientesPorId.get(id))
            .filter(Boolean);

          // Priorizar dados do snapshot de endereço
          const enderecoDisplay = entrega.endereco_logradouro
            ? {
                // Usar snapshot se existir
                id: entrega.endereco_id,
                logradouro: entrega.endereco_logradouro,
                numero: entrega.endereco_numero,
                complemento: entrega.endereco_complemento,
                bairro: entrega.endereco_bairro,
                cidade: entrega.endereco_cidade,
                cep: entrega.endereco_cep
              }
            : entrega.endereco; // Usar dados da relação se snapshot não existir

          return {
            ...entrega,
            endereco: enderecoDisplay,
            clientes_adicionais_data: clientesAdicionaisData
          };
      });

      // Usar dados reais do banco
      const entregasReais = entregasComClientesAdicionais || [];
      const exemplos = [
        {
          id: 'exemplo-1',
          status: 'A Caminho',
          requisicao: '12345',
          atendente: 'Maria Isabel',
          data_entrega: selectedDate.toISOString(),
          regiao: 'Centro',
          periodo: 'Manhã',
          valor: 45.50,
          forma_pagamento: 'Dinheiro',
          cliente: {
            nome: 'Maria Silva Santos',
            telefone: '(11) 98765-4321'
          },
          endereco: {
            logradouro: 'Rua das Flores',
            numero: '123',
            complemento: 'Apto 45',
            bairro: 'Jardim Paulista',
            cidade: 'São Paulo'
          },
          motoboy: {
            nome: 'Marcio'
          }
        },
        {
          id: 'exemplo-2',
          status: 'Produzindo no Laboratório',
          requisicao: '12346',
          atendente: 'João Silva',
          data_entrega: selectedDate.toISOString(),
          regiao: 'Zona Sul',
          periodo: 'Tarde',
          valor: 32.00,
          forma_pagamento: 'Cartão',
          cliente: {
            nome: 'Carlos Eduardo Oliveira',
            telefone: '(11) 97654-3210'
          },
          endereco: {
            logradouro: 'Avenida Paulista',
            numero: '1578',
            complemento: 'Sala 201',
            bairro: 'Bela Vista',
            cidade: 'São Paulo'
          },
          motoboy: {
            nome: 'Bruno'
          }
        },
        {
          id: 'exemplo-3',
          status: 'Entregue',
          requisicao: '12347',
          atendente: 'Ana Paula',
          data_entrega: selectedDate.toISOString(),
          regiao: 'Zona Norte',
          periodo: 'Manhã',
          valor: 28.75,
          forma_pagamento: 'Pix',
          cliente: {
            nome: 'Ana Paula Costa',
            telefone: '(11) 96543-2109'
          },
          endereco: {
            logradouro: 'Rua Augusta',
            numero: '789',
            bairro: 'Consolação',
            cidade: 'São Paulo'
          },
          motoboy: {
            nome: 'Marcio'
          }
        },
        {
          id: 'exemplo-4',
          status: 'A Caminho',
          requisicao: 'REQ-001',
          atendente: 'Carlos Santos',
          data_entrega: selectedDate.toISOString(),
          regiao: 'ITAJAÍ',
          periodo: 'Tarde',
          valor: 52.00,
          forma_pagamento: 'Boleto',
          item_geladeira: true,
          cliente: {
            nome: 'Roberto Santos Silva',
            telefone: '(47) 99876-5432'
          },
          endereco: {
            logradouro: 'Rua das Acácias',
            numero: '456',
            complemento: 'Casa',
            bairro: 'Centro',
            cidade: 'Itajaí'
          },
          motoboy: {
            nome: 'Marcio'
          }
        },
        {
          id: 'exemplo-5',
          status: 'Produzindo no Laboratório',
          requisicao: 'REQ-002',
          atendente: 'Maria Isabel',
          data_entrega: selectedDate.toISOString(),
          regiao: 'PRAIA BRAVA',
          periodo: 'Manhã',
          valor: 65.00,
          forma_pagamento: 'Pix - Aguardando',
          buscar_receita: true,
          cliente: {
            nome: 'Fernanda Lima Costa',
            telefone: '(47) 98888-7777'
          },
          endereco: {
            logradouro: 'Avenida Atlântica',
            numero: '2000',
            complemento: 'Apto 302',
            bairro: 'Praia Brava',
            cidade: 'Balneário Camboriú'
          },
          motoboy: {
            nome: 'Bruno'
          }
        },
        {
          id: 'exemplo-6',
          status: 'A Caminho',
          requisicao: 'REQ-003',
          atendente: 'João Silva',
          data_entrega: selectedDate.toISOString(),
          regiao: 'Centro',
          periodo: 'Tarde',
          valor: 38.00,
          forma_pagamento: 'Cartão',
          cliente: {
            nome: 'Pedro Henrique Alves',
            telefone: '(11) 99123-4567'
          },
          endereco: {
            logradouro: 'Rua Oscar Freire',
            numero: '500',
            bairro: 'Jardins',
            cidade: 'São Paulo'
          },
          motoboy: {
            nome: 'Bruno'
          }
        },
        {
          id: 'exemplo-7',
          status: 'Entregue',
          requisicao: 'REQ-004',
          atendente: 'Ana Paula',
          data_entrega: selectedDate.toISOString(),
          regiao: 'Zona Norte',
          periodo: 'Manhã',
          valor: 42.50,
          forma_pagamento: 'Pix',
          item_geladeira: true,
          cliente: {
            nome: 'Juliana Martins',
            telefone: '(11) 98234-5678'
          },
          endereco: {
            logradouro: 'Avenida Pacaembu',
            numero: '1200',
            complemento: 'Bloco A',
            bairro: 'Pacaembu',
            cidade: 'São Paulo'
          },
          motoboy: {
            nome: 'Marcio'
          }
        },
        {
          id: 'exemplo-8',
          status: 'Produzindo no Laboratório',
          requisicao: 'REQ-005',
          atendente: 'Carlos Santos',
          data_entrega: selectedDate.toISOString(),
          regiao: 'ITAJAÍ',
          periodo: 'Tarde',
          valor: 55.00,
          forma_pagamento: 'Dinheiro',
          buscar_receita: true,
          cliente: {
            nome: 'Ricardo Souza Lima',
            telefone: '(47) 99345-6789'
          },
          endereco: {
            logradouro: 'Rua Alberto Werner',
            numero: '800',
            bairro: 'São João',
            cidade: 'Itajaí'
          },
          motoboy: {
            nome: 'Bruno'
          }
        },
        {
          id: 'exemplo-9',
          status: 'A Caminho',
          requisicao: 'REQ-006',
          atendente: 'Maria Isabel',
          data_entrega: selectedDate.toISOString(),
          regiao: 'PRAIA BRAVA',
          periodo: 'Manhã',
          valor: 72.00,
          forma_pagamento: 'Pix',
          item_geladeira: true,
          buscar_receita: true,
          cliente: {
            nome: 'Beatriz Oliveira Santos',
            telefone: '(47) 98456-7890'
          },
          endereco: {
            logradouro: 'Avenida Central',
            numero: '3500',
            complemento: 'Apto 1502',
            bairro: 'Praia Brava',
            cidade: 'Balneário Camboriú'
          },
          motoboy: {
            nome: 'Marcio'
          }
        },
        {
          id: 'exemplo-10',
          status: 'Entregue',
          requisicao: 'REQ-007',
          atendente: 'João Silva',
          data_entrega: selectedDate.toISOString(),
          regiao: 'Zona Sul',
          periodo: 'Tarde',
          valor: 31.50,
          forma_pagamento: 'Boleto',
          cliente: {
            nome: 'Gustavo Ferreira Costa',
            telefone: '(11) 97567-8901'
          },
          endereco: {
            logradouro: 'Avenida Ibirapuera',
            numero: '2500',
            bairro: 'Moema',
            cidade: 'São Paulo'
          },
          motoboy: {
            nome: 'Bruno'
          }
        }
      ];

      // Usar apenas dados reais do banco (sem exemplos)
      if (numeroDaBusca === ultimaBuscaRef.current) {
        if (!dataBuscada) todasGuardadas = entregasReais;
        setEntregas(entregasReais);
      }
    } catch (error) {
      console.error('Erro ao carregar entregas:', error);
      toast.error('Erro ao carregar entregas');
    } finally {
      if (numeroDaBusca === ultimaBuscaRef.current) setLoading(false);
    }
  };

  // Carregar usuários (atendentes e admins)
  const loadUsuarios = async () => {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('id, usuario, tipo_usuario')
        .in('tipo_usuario', ['admin', 'atendente'])
        .order('usuario');

      if (error) throw error;
      setUsuarios(data || []);
    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
    }
  };

  useEffect(() => {
    loadUsuarios();
  }, []);

  // Recarrega quando muda o dia ou a visão (Por Dia / Todos)
  useEffect(() => {
    loadEntregas();
  }, [dataBuscada]);

  // Função para ordenar entregas
  const ordenarEntregas = (entregas) => {
    return entregas.sort((a, b) => {
      // 1. Ordenar por motoboy
      const motoboyA = a.motoboy?.nome || '';
      const motoboyB = b.motoboy?.nome || '';
      if (motoboyA !== motoboyB) {
        return motoboyA.localeCompare(motoboyB);
      }

      // 2. Ordenar por status (ordem: Produzindo -> A Caminho -> Entregue)
      const statusOrder = {
        'Produzindo no Laboratório': 1,
        'A Caminho': 2,
        'Entregue': 3
      };
      const statusA = statusOrder[a.status] || 999;
      const statusB = statusOrder[b.status] || 999;
      if (statusA !== statusB) {
        return statusA - statusB;
      }

      // 3. Ordenar por nome do cliente (alfabética)
      const nomeA = a.cliente?.nome || '';
      const nomeB = b.cliente?.nome || '';
      return nomeA.localeCompare(nomeB);
    });
  };

  // Função helper para obter todos os nomes de clientes
  const getTodosClientes = (entrega) => {
    const clientes = [entrega.cliente?.nome || 'Cliente não informado'];

    if (entrega.clientes_adicionais_data && entrega.clientes_adicionais_data.length > 0) {
      entrega.clientes_adicionais_data.forEach(c => {
        clientes.push(c.nome);
      });
    }

    return clientes;
  };

  // Função helper para formatar nomes de clientes
  const formatarNomesClientes = (entrega) => {
    const clientes = getTodosClientes(entrega);

    if (clientes.length === 1) {
      return clientes[0];
    }

    return clientes.join(', ');
  };

  // Filtrar entregas
  const entregasFiltradas = entregas.filter(entrega => {
    // Filtro de data (se viewMode === 'day')
    if (viewMode === 'day') {
      if (!entrega.data_entrega) {
        return false;
      }
      // Extrair apenas a data (YYYY-MM-DD) ignorando timezone
      const entregaDateStr = entrega.data_entrega.split('T')[0];
      const selectedDateStr = selectedDate.toISOString().split('T')[0];

      if (entregaDateStr !== selectedDateStr) {
        return false;
      }
    }

    // Filtro de status (considera "A Caminho" e "Em Rota" como equivalentes)
    if (filtroStatus) {
      if (filtroStatus === 'A Caminho') {
        if (entrega.status !== 'A Caminho' && entrega.status !== 'Em Rota') {
          return false;
        }
      } else if (entrega.status !== filtroStatus) {
        return false;
      }
    }

    // Filtro de busca
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const searchClean = searchTerm.replace(/\D/g, ''); // Apenas números para CPF/CEP

      // Buscar em todos os clientes (principal + adicionais)
      const todosClientes = getTodosClientes(entrega);
      const matchCliente = todosClientes.some(nome =>
        nome.toLowerCase().includes(searchLower)
      );

      const matchRequisicao = entrega.requisicao?.toLowerCase().includes(searchLower);
      const matchTelefone = entrega.cliente?.telefone?.includes(searchTerm);

      // Busca por CPF do cliente (remove formatação para comparar)
      const cpfCliente = entrega.cliente?.cpf?.replace(/\D/g, '') || '';
      const matchCpf = searchClean.length >= 3 && cpfCliente.includes(searchClean);

      // Busca por CEP do endereço (snapshot ou relação)
      const cepEndereco = (entrega.endereco_cep || entrega.endereco?.cep || '').replace(/\D/g, '');
      const matchCep = searchClean.length >= 3 && cepEndereco.includes(searchClean);

      if (!matchCliente && !matchRequisicao && !matchTelefone && !matchCpf && !matchCep) {
        return false;
      }
    }

    // Filtros adicionais
    if (filtros.atendente && entrega.atendente !== filtros.atendente) {
      return false;
    }

    if (filtros.motoboy && entrega.motoboy?.nome !== filtros.motoboy) {
      return false;
    }

    if (filtros.regiao && entrega.regiao !== filtros.regiao) {
      return false;
    }

    if (filtros.periodo && entrega.periodo !== filtros.periodo) {
      return false;
    }

    return true;
  });

  // Desenha a lista aos poucos, para a tela não travar com muitos cartões
  const [limite, setLimite] = useState({ manha: 50, tarde: 50 });
  useEffect(() => {
    setLimite({ manha: 50, tarde: 50 });
  }, [dataBuscada, searchTerm, filtroStatus, filtros]);

  // Separar e ordenar entregas por período
  const entregasManha = ordenarEntregas(entregasFiltradas.filter(e => e.periodo === 'Manhã'));
  const entregasTarde = ordenarEntregas(entregasFiltradas.filter(e => e.periodo === 'Tarde'));

  // Estatísticas (baseadas apenas no viewMode, sem outros filtros)
  const entregasPorData = entregas.filter(entrega => {
    // Filtro de data (se viewMode === 'day')
    if (viewMode === 'day') {
      if (!entrega.data_entrega) {
        return false;
      }
      // Extrair apenas a data (YYYY-MM-DD) ignorando timezone
      const entregaDateStr = entrega.data_entrega.split('T')[0];
      const selectedDateStr = selectedDate.toISOString().split('T')[0];

      if (entregaDateStr !== selectedDateStr) {
        return false;
      }
    }
    // Quando viewMode === 'all', não filtra por data
    return true;
  });

  const stats = {
    total: entregasPorData.length,
    producao: entregasPorData.filter(e => e.status === 'Produzindo no Laboratório').length,
    caminho: entregasPorData.filter(e => e.status === 'A Caminho' || e.status === 'Em Rota').length,
    entregues: entregasPorData.filter(e => e.status === 'Entregue').length,
    iniciar: entregasPorData.filter(e => e.status === 'Iniciar').length,
    pendente: entregasPorData.filter(e => e.status === 'Pendente').length,
    voltou: entregasPorData.filter(e => e.status === 'Voltou p/ Farmácia').length,
    receitasPendentes: entregasPorData.filter(e => e.buscar_receita && !e.receita_recebida).length,
    receitasRecebidas: entregasPorData.filter(e => e.buscar_receita && e.receita_recebida).length,
  };

  // Formatação de data
  const formatDate = (date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(date);
  };

  const formatMonthYear = (date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric'
    }).format(date);
  };

  // Mudar status da entrega
  const handleMudarStatus = async (entrega, novoStatus) => {
    const toastId = toast.loading('Alterando status...');

    try {
      const { error } = await supabase
        .from('entregas')
        .update({ status: novoStatus })
        .eq('id', entrega.id);

      if (error) throw error;

      toast.success('Status alterado com sucesso!', { id: toastId });
      loadEntregas({ silencioso: true });
      setDetalhesOpen(false);
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      toast.error('Erro ao alterar status', { id: toastId });
    }
  };

  const visualizarDetalhes = (entrega) => {
    navigate(`/detalhes-romaneio?id=${entrega.id}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header Customizado */}
      <div className="py-8 shadow-sm" style={{
        background: 'linear-gradient(135deg, #457bba 0%, #890d5d 100%)'
      }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-white" />
            </button>
            <div>
              <h1 className="text-4xl font-bold text-white">Entregas Moto</h1>
              <p className="text-base text-white opacity-90 mt-1">Olá, {user?.usuario || 'Usuário'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* Sidebar Esquerda - Calendário */}
        <div className="w-full lg:w-80 flex-shrink-0">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sticky top-6">
            {/* Botões Por Dia / Todos */}
            <div className="flex items-center gap-2 mb-4">
              <button
                onClick={() => setViewMode('day')}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all"
                style={{
                  backgroundColor: viewMode === 'day' ? '#376295' : 'white',
                  color: viewMode === 'day' ? 'white' : '#64748b',
                  border: viewMode === 'day' ? 'none' : '1px solid #e2e8f0'
                }}
              >
                <Calendar className="w-4 h-4" />
                Por Dia
              </button>

              <button
                onClick={() => {
                  setViewMode('all');
                  setFiltroStatus('');
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all"
                style={{
                  backgroundColor: viewMode === 'all' ? '#376295' : 'white',
                  color: viewMode === 'all' ? 'white' : '#64748b',
                  border: viewMode === 'all' ? 'none' : '1px solid #e2e8f0'
                }}
              >
                <ClipboardList className="w-4 h-4" />
                Todos
              </button>
            </div>

            {/* Calendário com borda */}
            <div className="border rounded-xl p-3 mb-4">
              {/* Navegação do Calendário */}
              <div className="flex items-center justify-between mb-3">
                <button
                  onClick={() => {
                    const newDate = new Date(currentMonthDate);
                    newDate.setMonth(newDate.getMonth() - 1);
                    setCurrentMonthDate(newDate);
                  }}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-slate-600" />
                </button>

                <span className="text-sm font-semibold text-slate-700">
                  {currentMonthDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase())}
                </span>

                <button
                  onClick={() => {
                    const newDate = new Date(currentMonthDate);
                    newDate.setMonth(newDate.getMonth() + 1);
                    setCurrentMonthDate(newDate);
                  }}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-slate-600" />
                </button>
              </div>

              {/* Grid do Calendário */}
              <div className="grid grid-cols-7 gap-1">
                {/* Dias da Semana */}
                {['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((dia) => (
                  <div key={dia} className="text-center text-xs font-semibold text-slate-500 py-2">
                    {dia}
                  </div>
                ))}

                {/* Dias do Mês */}
                {getDaysInMonth(currentMonthDate).map((dayInfo, index) => {
                  if (!dayInfo.isCurrentMonth) {
                    return <div key={index} className="aspect-square" />;
                  }

                  const isSelected = dayInfo.isSelected;
                  const isToday = dayInfo.date?.toDateString() === new Date().toDateString();

                  return (
                    <button
                      key={index}
                      onClick={() => {
                        setSelectedDate(dayInfo.date);
                        setViewMode('day');
                      }}
                      className="aspect-square rounded-lg text-sm font-medium transition-all flex items-center justify-center hover:bg-blue-50"
                      style={{
                        backgroundColor: isSelected ? '#376295' : 'transparent',
                        color: isSelected ? 'white' : isToday ? '#376295' : '#1e293b',
                        fontWeight: isToday || isSelected ? 'bold' : 'normal'
                      }}
                    >
                      {dayInfo.day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Data Selecionada */}
            <div className="text-center pt-4 border-t border-slate-200">
              <div className="text-base font-semibold text-slate-700">
                {selectedDate.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}
              </div>
              <div className="text-sm text-slate-500">
                {stats.total} entregas
              </div>
            </div>

            {/* Botão Romaneios do Dia */}
            <button
              onClick={() => {
                const dataFormatada = selectedDate.toISOString().split('T')[0];
                navigate(`/romaneios-do-dia?data=${dataFormatada}`);
              }}
              className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              style={{ borderColor: '#890d5d' }}
            >
              <FileText className="w-4 h-4" style={{ color: '#890d5d' }} />
              <span className="text-sm font-medium" style={{ color: '#890d5d' }}>Romaneios do Dia</span>
            </button>
          </div>
        </div>

        {/* Conteúdo Principal */}
        <div className="flex-1">
          {/* Cards de Estatísticas */}
          <div className="space-y-3 mb-6">
            {/* Linha 1: Cards principais - Responsivo */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {/* Card Total */}
              <div
                onClick={() => { setFiltroStatus(''); setCardSelecionado('total'); }}
                className="bg-white rounded-xl shadow-sm p-3 sm:p-5 cursor-pointer transition-all hover:shadow-md"
                style={{
                  border: cardSelecionado === 'total' ? '2px solid #376295' : '2px solid transparent'
                }}
              >
                <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                  <div className="p-1.5 sm:p-2 rounded-lg" style={{ backgroundColor: '#E8F0F8' }}>
                    <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#376295' }} />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-700">Total</span>
                </div>
                <div className="text-2xl sm:text-4xl font-bold text-center" style={{ color: '#376295' }}>
                  {stats.total}
                </div>
              </div>

              {/* Card Produção */}
              <div
                onClick={() => { setFiltroStatus('Produzindo no Laboratório'); setCardSelecionado('producao'); }}
                className="bg-white rounded-xl shadow-sm p-3 sm:p-5 cursor-pointer transition-all hover:shadow-md"
                style={{
                  border: cardSelecionado === 'producao' ? '2px solid #890d5d' : '2px solid transparent'
                }}
              >
                <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                  <div className="p-1.5 sm:p-2 rounded-lg" style={{ backgroundColor: '#F5E8F5' }}>
                    <Package className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#890d5d' }} />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-700">Produção</span>
                </div>
                <div className="text-2xl sm:text-4xl font-bold text-center" style={{ color: '#890d5d' }}>
                  {stats.producao}
                </div>
              </div>

              {/* Card A Caminho */}
              <div
                onClick={() => { setFiltroStatus('A Caminho'); setCardSelecionado('caminho'); }}
                className="bg-white rounded-xl shadow-sm p-3 sm:p-5 cursor-pointer transition-all hover:shadow-md"
                style={{
                  border: cardSelecionado === 'caminho' ? '2px solid #f97316' : '2px solid transparent'
                }}
              >
                <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                  <div className="p-1.5 sm:p-2 rounded-lg" style={{ backgroundColor: '#FEF3E8' }}>
                    <Truck className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#f97316' }} />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-700">A Caminho</span>
                </div>
                <div className="text-2xl sm:text-4xl font-bold text-center" style={{ color: '#f97316' }}>
                  {stats.caminho}
                </div>
              </div>

              {/* Card Entregues */}
              <div
                onClick={() => { setFiltroStatus('Entregue'); setCardSelecionado('entregues'); }}
                className="bg-white rounded-xl shadow-sm p-3 sm:p-5 cursor-pointer transition-all hover:shadow-md"
                style={{
                  border: cardSelecionado === 'entregues' ? '2px solid #3dac38' : '2px solid transparent'
                }}
              >
                <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                  <div className="p-1.5 sm:p-2 rounded-lg" style={{ backgroundColor: '#E8F5E8' }}>
                    <Check className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: '#3dac38' }} />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-700">Entregues</span>
                </div>
                <div className="text-2xl sm:text-4xl font-bold text-center" style={{ color: '#3dac38' }}>
                  {stats.entregues}
                </div>
              </div>

              {/* Card Novo Romaneio */}
              <div
                onClick={() => {
                  const dataFormatada = selectedDate.toISOString().split('T')[0];
                  navigate(`/novo-romaneio?data=${dataFormatada}`);
                }}
                className="bg-white rounded-xl shadow-sm p-3 sm:p-5 cursor-pointer transition-all hover:shadow-md flex flex-col items-center justify-center text-center col-span-2 sm:col-span-1"
                style={{
                  background: 'linear-gradient(135deg, #890d5d 0%, #6E0A4A 100%)'
                }}
              >
                <div className="mb-1">
                  <span className="text-xs sm:text-sm font-bold text-white uppercase">Novo Romaneio</span>
                </div>
                <div className="text-3xl sm:text-5xl font-bold text-white">+</div>
              </div>
            </div>

            {/* Linha 2: Cards menores - Filtros Motoboy - Responsivo */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {/* Card Filtros Motoboy - Informativo */}
              <div
                className="rounded-lg shadow-sm px-3 py-2 sm:px-4 sm:py-3 flex items-center justify-center gap-1 sm:gap-2 col-span-2 sm:col-span-1"
                style={{ backgroundColor: '#e2e8f0' }}
              >
                <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" />
                <span className="text-xs sm:text-sm font-semibold text-slate-600">Filtros Motoboy</span>
              </div>

              {/* Card Iniciar */}
              <div
                onClick={() => { setFiltroStatus('Iniciar'); setCardSelecionado('iniciar'); }}
                className="bg-white rounded-lg shadow-sm px-2 py-2 sm:px-4 sm:py-3 cursor-pointer transition-all hover:shadow-md flex items-center justify-center gap-1 sm:gap-2"
                style={{
                  border: cardSelecionado === 'iniciar' ? '2px solid #ca8a04' : '2px solid transparent'
                }}
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: '#ca8a04' }} />
                <span className="text-xs sm:text-sm font-semibold text-slate-700">Iniciar</span>
                <span className="text-base sm:text-lg font-bold" style={{ color: '#ca8a04' }}>{stats.iniciar}</span>
              </div>

              {/* Card Pendente */}
              <div
                onClick={() => { setFiltroStatus('Pendente'); setCardSelecionado('pendente'); }}
                className="bg-white rounded-lg shadow-sm px-2 py-2 sm:px-4 sm:py-3 cursor-pointer transition-all hover:shadow-md flex items-center justify-center gap-1 sm:gap-2"
                style={{
                  border: cardSelecionado === 'pendente' ? '2px solid #c2410c' : '2px solid transparent'
                }}
              >
                <Pause className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: '#c2410c' }} />
                <span className="text-xs sm:text-sm font-semibold text-slate-700">Pendente</span>
                <span className="text-base sm:text-lg font-bold" style={{ color: '#c2410c' }}>{stats.pendente}</span>
              </div>

              {/* Card Voltou */}
              <div
                onClick={() => { setFiltroStatus('Voltou p/ Farmácia'); setCardSelecionado('voltou'); }}
                className="bg-white rounded-lg shadow-sm px-2 py-2 sm:px-4 sm:py-3 cursor-pointer transition-all hover:shadow-md flex items-center justify-center gap-1 sm:gap-2"
                style={{
                  border: cardSelecionado === 'voltou' ? '2px solid #b91c1c' : '2px solid transparent'
                }}
              >
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: '#b91c1c' }} />
                <span className="text-xs sm:text-sm font-semibold text-slate-700">Voltou</span>
                <span className="text-base sm:text-lg font-bold" style={{ color: '#b91c1c' }}>{stats.voltou}</span>
              </div>
            </div>
          </div>

          {/* Seção Buscar e Filtrar */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Buscar e Filtrar</h2>

              {/* Botão Limpar Filtros */}
              {(searchTerm || filtroStatus || filtros.motoboy || filtros.regiao || filtros.periodo || filtros.atendente) && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setFiltroStatus('');
                    setCardSelecionado('total');
                    setFiltros({
                      status: '',
                      atendente: '',
                      motoboy: '',
                      regiao: '',
                      periodo: ''
                    });
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Limpar Filtros
                </button>
              )}
            </div>

            {/* Filtros Ativos */}
            {(searchTerm || filtroStatus || filtros.motoboy || filtros.regiao || filtros.periodo || filtros.atendente) && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-600">Filtros ativos:</span>

                {searchTerm && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-100 text-blue-700 rounded text-sm font-medium">
                    <Search className="w-3.5 h-3.5" />
                    Busca: "{searchTerm}"
                    <button
                      onClick={() => setSearchTerm('')}
                      className="ml-1 hover:bg-blue-200 rounded p-0.5 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                )}

                {filtroStatus && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium"
                    style={{
                      backgroundColor:
                        filtroStatus === 'Entregue' ? '#E8F5E8' :
                        filtroStatus === 'A Caminho' ? '#FEF3E8' : '#F5E8F5',
                      color:
                        filtroStatus === 'Entregue' ? '#3dac38' :
                        filtroStatus === 'A Caminho' ? '#f97316' : '#890d5d'
                    }}
                  >
                    Status: {filtroStatus === 'Produzindo no Laboratório' ? 'Produção' : filtroStatus}
                    <button
                      onClick={() => {
                        setFiltroStatus('');
                        setCardSelecionado('total');
                      }}
                      className="ml-1 hover:opacity-70 rounded p-0.5 transition-opacity"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                )}

                {filtros.motoboy && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 text-orange-700 rounded text-sm font-medium">
                    <Truck className="w-3.5 h-3.5" />
                    Motoboy: {filtros.motoboy}
                    <button
                      onClick={() => setFiltros({ ...filtros, motoboy: '' })}
                      className="ml-1 hover:bg-orange-200 rounded p-0.5 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                )}

                {filtros.regiao && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium" style={{ backgroundColor: '#F5E8F5', color: '#890d5d' }}>
                    <MapPin className="w-3.5 h-3.5" />
                    Região: {filtros.regiao}
                    <button
                      onClick={() => setFiltros({ ...filtros, regiao: '' })}
                      className="ml-1 hover:opacity-70 rounded p-0.5 transition-opacity"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                )}

                {filtros.periodo && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 text-amber-700 rounded text-sm font-medium">
                    <Clock className="w-3.5 h-3.5" />
                    Período: {filtros.periodo}
                    <button
                      onClick={() => setFiltros({ ...filtros, periodo: '' })}
                      className="ml-1 hover:bg-amber-200 rounded p-0.5 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                )}

                {filtros.atendente && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 text-green-700 rounded text-sm font-medium">
                    <User className="w-3.5 h-3.5" />
                    Atendente: {filtros.atendente}
                    <button
                      onClick={() => setFiltros({ ...filtros, atendente: '' })}
                      className="ml-1 hover:bg-green-200 rounded p-0.5 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                )}
              </div>
            )}

            <div className="space-y-4">
              {/* Campo de Busca */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por cliente, requisição, telefone, CPF ou CEP..."
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>

              {/* Filtros em Linha - Responsivo */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-4">
                <CustomDropdown
                  options={[
                    { value: '', label: 'Status' },
                    { value: 'Iniciar', label: 'Iniciar' },
                    { value: 'Pendente', label: 'Pendente' },
                    { value: 'Produzindo no Laboratório', label: 'Produção' },
                    { value: 'Preparando no Setor de Entregas', label: 'Preparando' },
                    { value: 'Em Rota', label: 'Em Rota' },
                    { value: 'Entregue', label: 'Entregue' },
                    { value: 'Voltou p/ Farmácia', label: 'Voltou' },
                    { value: 'Cancelado', label: 'Cancelado' }
                  ]}
                  value={filtroStatus}
                  onChange={(value) => { setFiltroStatus(value); setCardSelecionado(''); }}
                  placeholder="Status"
                />

                <CustomDropdown
                  options={(() => {
                    const nomeAtual = user?.usuario;
                    const lista = usuarios.map(u => ({ value: u.usuario, label: u.usuario }));
                    const ordenados = nomeAtual
                      ? [
                          { value: nomeAtual, label: nomeAtual },
                          ...lista.filter(u => u.value !== nomeAtual)
                        ]
                      : lista;
                    return [{ value: '', label: 'Atendentes' }, ...ordenados];
                  })()}
                  value={filtros.atendente}
                  onChange={(value) => setFiltros({ ...filtros, atendente: value })}
                  placeholder="Atendentes"
                />

                <CustomDropdown
                  options={[
                    { value: '', label: 'Motoboys' },
                    ...Array.from(new Set([...entregas.map(e => e.motoboy?.nome), filtros.motoboy].filter(Boolean))).map(nome => ({
                      value: nome,
                      label: nome
                    }))
                  ]}
                  value={filtros.motoboy}
                  onChange={(value) => setFiltros({ ...filtros, motoboy: value })}
                  placeholder="Motoboys"
                />

                <CustomDropdown
                  options={[
                    { value: '', label: 'Regiões' },
                    ...Array.from(new Set([...entregas.map(e => e.regiao), filtros.regiao].filter(Boolean))).map(regiao => ({
                      value: regiao,
                      label: regiao
                    }))
                  ]}
                  value={filtros.regiao}
                  onChange={(value) => setFiltros({ ...filtros, regiao: value })}
                  placeholder="Regiões"
                />

                <CustomDropdown
                  options={[
                    { value: '', label: 'Períodos' },
                    { value: 'Manhã', label: 'Manhã' },
                    { value: 'Tarde', label: 'Tarde' }
                  ]}
                  value={filtros.periodo}
                  onChange={(value) => setFiltros({ ...filtros, periodo: value })}
                  placeholder="Períodos"
                />
              </div>
            </div>
          </div>

          {/* Seção de Entregas */}
          <div className="space-y-6">
            {loading ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="py-24 text-center">
                  <div className="inline-block w-8 h-8 border-4 border-slate-200 border-t-4 rounded-full animate-spin mb-4"
                    style={{ borderTopColor: '#376295' }}
                  />
                  <p className="text-slate-600">Carregando entregas...</p>
                </div>
              </div>
            ) : entregasFiltradas.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="py-24 text-center">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    Nenhuma entrega encontrada
                  </h3>
                  <p className="text-sm text-slate-600">
                    {searchTerm || filtros.motoboy || filtros.regiao || filtros.periodo
                      ? 'Tente ajustar os filtros de busca'
                      : viewMode === 'day'
                      ? 'Não há entregas para esta data'
                      : 'Não há entregas cadastradas'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Entregas da Manhã */}
                {entregasManha.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border-2 border-slate-300 p-6">
                    <div className="mb-6">
                      <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <Sunrise className="w-7 h-7" style={{ color: '#eab308' }} />
                        Entregas da Manhã
                        <span className="text-lg font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                          {entregasManha.length}
                        </span>
                      </h2>
                    </div>
                    {entregasManha.slice(0, limite.manha).map((entrega) => (
                      <div
                        key={entrega.id}
                        onClick={() => visualizarDetalhes(entrega)}
                        className="p-3 sm:p-5 mb-3 sm:mb-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-all cursor-pointer hover:shadow-md last:mb-0"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-6">
                          {/* Lado Esquerdo - Informações */}
                          <div className="flex-1 min-w-0">
                            {/* Linha 1: Requisição + Nome do Cliente + Status */}
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
                              <span className="text-sm sm:text-base font-semibold" style={{ color: '#376295' }}>
                                #{entrega.requisicao}
                              </span>
                              <span className="text-slate-400 hidden sm:inline">•</span>
                              <span className="text-base sm:text-lg font-bold text-slate-900 break-words">
                                {formatarNomesClientes(entrega)}
                              </span>
                            </div>

                            {/* Status e Anexos em linha separada no mobile */}
                            <div className="flex flex-wrap items-center gap-1.5 mb-2">
                              <span
                                className="px-2 sm:px-3 py-0.5 sm:py-1 rounded text-xs font-medium"
                                style={{
                                  backgroundColor:
                                    entrega.status === 'Entregue'
                                      ? '#E8F5E8'
                                      : entrega.status === 'A Caminho'
                                      ? '#FEF3E8'
                                      : '#F5E8F5',
                                  color:
                                    entrega.status === 'Entregue'
                                      ? '#3dac38'
                                      : entrega.status === 'A Caminho'
                                      ? '#f97316'
                                      : '#890d5d'
                                }}
                              >
                                {entrega.status === 'Produzindo no Laboratório' ? 'Produção' : entrega.status}
                              </span>
                              {entrega.anexos?.length > 0 && (
                                <span className="flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded text-xs font-medium" style={{ backgroundColor: '#E0F2FE', color: '#0369A1' }}>
                                  <Paperclip className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                  {entrega.anexos.length}
                                </span>
                              )}
                            </div>

                            {/* Linha 2: Atendente */}
                            {entrega.atendente && (
                              <div className="text-xs sm:text-sm text-slate-500 mb-2 flex items-center gap-1.5">
                                <User className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                {entrega.atendente}
                              </div>
                            )}

                            {/* Linha 3: Endereço */}
                            <div className="mb-2 sm:mb-3 text-xs sm:text-sm text-slate-600">
                              <span className="break-words">
                                {entrega.endereco
                                  ? `${entrega.endereco.logradouro}, ${entrega.endereco.numero} - ${entrega.endereco.bairro} - ${entrega.endereco.cidade}`
                                  : entrega.endereco_destino || 'Endereço não informado'}
                              </span>
                            </div>

                            {/* Linha 4: Informações com ícones */}
                            <div className="flex flex-wrap gap-2 sm:gap-4 text-xs sm:text-sm text-slate-900">
                              {entrega.motoboy && (
                                <div className="flex items-center gap-1 sm:gap-1.5">
                                  <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span>{entrega.motoboy.nome}</span>
                                </div>
                              )}
                              {entrega.periodo && (
                                <div className="flex items-center gap-1 sm:gap-1.5">
                                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span>{entrega.periodo}</span>
                                </div>
                              )}
                              {(entrega.horario_entrega || entrega.observacoes?.match(/^\|\|H:(.*?)\|\|/)?.[1]) && (
                                <span style={{ backgroundColor: '#dbeafe', color: '#1e40af', padding: '2px 6px', borderRadius: '4px', fontWeight: '700', fontSize: '0.7rem' }}>
                                  {entrega.horario_entrega || entrega.observacoes.match(/^\|\|H:(.*?)\|\|/)[1]}
                                </span>
                              )}
                              {entrega.forma_pagamento && (
                                <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                                  <Banknote className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span style={entrega.forma_pagamento?.includes('Aguardando') ? { backgroundColor: '#fef3c7', color: '#92400e', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' } : undefined}>{entrega.forma_pagamento}</span>
                                  {entrega.valor_venda > 0 && ['Receber Dinheiro', 'Receber Máquina', 'Pagar MP'].includes(entrega.forma_pagamento) && (
                                    <span style={{
                                      backgroundColor: '#e8f5e9',
                                      color: '#1b5e20',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      fontSize: '0.65rem',
                                      fontWeight: 'bold',
                                      border: '1px solid #4caf50',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '2px'
                                    }}>
                                      R$ {entrega.valor_venda.toFixed(2)}
                                    </span>
                                  )}
                                  {entrega.precisa_troco && entrega.valor_troco > 0 && (
                                    <span style={{
                                      backgroundColor: '#fff3e0',
                                      color: '#e65100',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      fontSize: '0.65rem',
                                      fontWeight: 'bold',
                                      border: '1px solid #ff9800',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '2px'
                                    }}>
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      R$ {entrega.valor_troco.toFixed(2)}
                                    </span>
                                  )}
                                </div>
                              )}
                              {entrega.cliente?.telefone && (
                                <div className="flex items-center gap-1 sm:gap-1.5">
                                  <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span className="text-xs">{entrega.cliente.telefone}</span>
                                </div>
                              )}
                            </div>

                            {/* Linha 5: Observações */}
                            {entrega.observacoes?.replace(/^\|\|H:.*?\|\|\s*/, '') && (
                              <div className="mt-2 text-xs sm:text-sm text-slate-600 italic bg-slate-50 p-2 rounded">
                                <span className="font-medium">Obs:</span> {entrega.observacoes.replace(/^\|\|H:.*?\|\|\s*/, '')}
                              </div>
                            )}
                          </div>

                          {/* Lado Direito - Badges + Valor + Região + Ações */}
                          <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 sm:gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                            {/* Badges Geladeira, Reter Receita e Coleta */}
                            {(entrega.item_geladeira || entrega.buscar_receita || entrega.coleta) && (
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                {entrega.item_geladeira && (
                                  <span className="px-2 sm:px-4 py-1 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-2" style={{ backgroundColor: '#cffafe', color: '#0c4a6e' }}>
                                    <Snowflake className="w-4 h-4 sm:w-5 sm:h-5" />
                                    <span className="hidden sm:inline">Geladeira</span>
                                  </span>
                                )}
                                {entrega.buscar_receita && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateReceitaMutation.mutate({ entregaId: entrega.id, recebida: !entrega.receita_recebida });
                                    }}
                                    disabled={updateReceitaMutation.isPending}
                                    className="px-2 sm:px-4 py-1 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-2 transition-all hover:opacity-80"
                                    style={{
                                      backgroundColor: entrega.receita_recebida ? '#dcfce7' : '#fef3c7',
                                      color: entrega.receita_recebida ? '#166534' : '#92400e',
                                      border: entrega.receita_recebida ? '2px solid #22c55e' : '2px solid #f59e0b',
                                      cursor: updateReceitaMutation.isPending ? 'not-allowed' : 'pointer'
                                    }}
                                  >
                                    {entrega.receita_recebida ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : <FileText className="w-4 h-4 sm:w-5 sm:h-5" />}
                                    <span className="hidden sm:inline">{entrega.receita_recebida ? 'Receita OK' : 'Reter Receita'}</span>
                                  </button>
                                )}
                                {entrega.coleta && (
                                  <span className="px-2 sm:px-4 py-1 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-2" style={{ backgroundColor: '#e8f5e9', color: '#2e7d32', border: '2px solid #4caf50' }}>
                                    <Package className="w-4 h-4 sm:w-5 sm:h-5" />
                                    <span className="hidden sm:inline">Coleta</span>
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Valor e Região */}
                            <div className="text-right">
                              <div className="text-lg sm:text-2xl font-bold" style={{ color: '#376295' }}>
                                R$ {entrega.valor?.toFixed(2) || '0.00'}
                              </div>
                              <div className="text-xs sm:text-sm font-medium" style={{ color: '#376295' }}>
                                {entrega.regiao}
                              </div>
                              <div className="text-xs sm:text-sm text-slate-500">
                                {entrega.data_entrega ? new Date(entrega.data_entrega + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {entregasManha.length > limite.manha && (
                      <button
                        type="button"
                        onClick={() => setLimite(l => ({ ...l, manha: l.manha + 50 }))}
                        className="w-full mt-3 py-3 border border-slate-300 rounded-lg hover:bg-slate-50 text-sm font-medium text-slate-700"
                      >
                        Mostrar mais (vendo {limite.manha} de {entregasManha.length})
                      </button>
                    )}
                  </div>
                )}

                {/* Entregas da Tarde */}
                {entregasTarde.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="mb-6">
                      <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <Sun className="w-7 h-7" style={{ color: '#f97316' }} />
                        Entregas da Tarde
                        <span className="text-lg font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                          {entregasTarde.length}
                        </span>
                      </h2>
                    </div>
                    {entregasTarde.slice(0, limite.tarde).map((entrega) => (
                      <div
                        key={entrega.id}
                        onClick={() => visualizarDetalhes(entrega)}
                        className="p-3 sm:p-5 mb-3 sm:mb-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-all cursor-pointer hover:shadow-md last:mb-0"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-6">
                          {/* Lado Esquerdo - Informações */}
                          <div className="flex-1 min-w-0">
                            {/* Linha 1: Requisição + Nome do Cliente + Status */}
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
                              <span className="text-sm sm:text-base font-semibold" style={{ color: '#376295' }}>
                                #{entrega.requisicao}
                              </span>
                              <span className="text-slate-400 hidden sm:inline">•</span>
                              <span className="text-base sm:text-lg font-bold text-slate-900 break-words">
                                {formatarNomesClientes(entrega)}
                              </span>
                            </div>

                            {/* Status e Anexos em linha separada no mobile */}
                            <div className="flex flex-wrap items-center gap-1.5 mb-2">
                              <span
                                className="px-2 sm:px-3 py-0.5 sm:py-1 rounded text-xs font-medium"
                                style={{
                                  backgroundColor:
                                    entrega.status === 'Entregue'
                                      ? '#E8F5E8'
                                      : entrega.status === 'A Caminho'
                                      ? '#FEF3E8'
                                      : '#F5E8F5',
                                  color:
                                    entrega.status === 'Entregue'
                                      ? '#3dac38'
                                      : entrega.status === 'A Caminho'
                                      ? '#f97316'
                                      : '#890d5d'
                                }}
                              >
                                {entrega.status === 'Produzindo no Laboratório' ? 'Produção' : entrega.status}
                              </span>
                              {entrega.anexos?.length > 0 && (
                                <span className="flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded text-xs font-medium" style={{ backgroundColor: '#E0F2FE', color: '#0369A1' }}>
                                  <Paperclip className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                  {entrega.anexos.length}
                                </span>
                              )}
                            </div>

                            {/* Linha 2: Atendente */}
                            {entrega.atendente && (
                              <div className="text-xs sm:text-sm text-slate-500 mb-2 flex items-center gap-1.5">
                                <User className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                {entrega.atendente}
                              </div>
                            )}

                            {/* Linha 3: Endereço */}
                            <div className="mb-2 sm:mb-3 text-xs sm:text-sm text-slate-600">
                              <span className="break-words">
                                {entrega.endereco
                                  ? `${entrega.endereco.logradouro}, ${entrega.endereco.numero} - ${entrega.endereco.bairro} - ${entrega.endereco.cidade}`
                                  : entrega.endereco_destino || 'Endereço não informado'}
                              </span>
                            </div>

                            {/* Linha 4: Informações com ícones */}
                            <div className="flex flex-wrap gap-2 sm:gap-4 text-xs sm:text-sm text-slate-900">
                              {entrega.motoboy && (
                                <div className="flex items-center gap-1 sm:gap-1.5">
                                  <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span>{entrega.motoboy.nome}</span>
                                </div>
                              )}
                              {entrega.periodo && (
                                <div className="flex items-center gap-1 sm:gap-1.5">
                                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span>{entrega.periodo}</span>
                                </div>
                              )}
                              {(entrega.horario_entrega || entrega.observacoes?.match(/^\|\|H:(.*?)\|\|/)?.[1]) && (
                                <span style={{ backgroundColor: '#dbeafe', color: '#1e40af', padding: '2px 6px', borderRadius: '4px', fontWeight: '700', fontSize: '0.7rem' }}>
                                  {entrega.horario_entrega || entrega.observacoes.match(/^\|\|H:(.*?)\|\|/)[1]}
                                </span>
                              )}
                              {entrega.forma_pagamento && (
                                <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                                  <Banknote className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span style={entrega.forma_pagamento?.includes('Aguardando') ? { backgroundColor: '#fef3c7', color: '#92400e', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' } : undefined}>{entrega.forma_pagamento}</span>
                                  {entrega.valor_venda > 0 && ['Receber Dinheiro', 'Receber Máquina', 'Pagar MP'].includes(entrega.forma_pagamento) && (
                                    <span style={{
                                      backgroundColor: '#e8f5e9',
                                      color: '#1b5e20',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      fontSize: '0.65rem',
                                      fontWeight: 'bold',
                                      border: '1px solid #4caf50',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '2px'
                                    }}>
                                      R$ {entrega.valor_venda.toFixed(2)}
                                    </span>
                                  )}
                                  {entrega.precisa_troco && entrega.valor_troco > 0 && (
                                    <span style={{
                                      backgroundColor: '#fff3e0',
                                      color: '#e65100',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      fontSize: '0.65rem',
                                      fontWeight: 'bold',
                                      border: '1px solid #ff9800',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '2px'
                                    }}>
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      R$ {entrega.valor_troco.toFixed(2)}
                                    </span>
                                  )}
                                </div>
                              )}
                              {entrega.cliente?.telefone && (
                                <div className="flex items-center gap-1 sm:gap-1.5">
                                  <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#1e293b' }} />
                                  <span className="text-xs">{entrega.cliente.telefone}</span>
                                </div>
                              )}
                            </div>

                            {/* Linha 5: Observações */}
                            {entrega.observacoes?.replace(/^\|\|H:.*?\|\|\s*/, '') && (
                              <div className="mt-2 text-xs sm:text-sm text-slate-600 italic bg-slate-50 p-2 rounded">
                                <span className="font-medium">Obs:</span> {entrega.observacoes.replace(/^\|\|H:.*?\|\|\s*/, '')}
                              </div>
                            )}
                          </div>

                          {/* Lado Direito - Badges + Valor + Região + Ações */}
                          <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 sm:gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                            {/* Badges Geladeira, Reter Receita e Coleta */}
                            {(entrega.item_geladeira || entrega.buscar_receita || entrega.coleta) && (
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                {entrega.item_geladeira && (
                                  <span className="px-2 sm:px-4 py-1 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-2" style={{ backgroundColor: '#cffafe', color: '#0c4a6e' }}>
                                    <Snowflake className="w-4 h-4 sm:w-5 sm:h-5" />
                                    <span className="hidden sm:inline">Geladeira</span>
                                  </span>
                                )}
                                {entrega.buscar_receita && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateReceitaMutation.mutate({ entregaId: entrega.id, recebida: !entrega.receita_recebida });
                                    }}
                                    disabled={updateReceitaMutation.isPending}
                                    className="px-2 sm:px-4 py-1 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-2 transition-all hover:opacity-80"
                                    style={{
                                      backgroundColor: entrega.receita_recebida ? '#dcfce7' : '#fef3c7',
                                      color: entrega.receita_recebida ? '#166534' : '#92400e',
                                      border: entrega.receita_recebida ? '2px solid #22c55e' : '2px solid #f59e0b',
                                      cursor: updateReceitaMutation.isPending ? 'not-allowed' : 'pointer'
                                    }}
                                  >
                                    {entrega.receita_recebida ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : <FileText className="w-4 h-4 sm:w-5 sm:h-5" />}
                                    <span className="hidden sm:inline">{entrega.receita_recebida ? 'Receita OK' : 'Reter Receita'}</span>
                                  </button>
                                )}
                                {entrega.coleta && (
                                  <span className="px-2 sm:px-4 py-1 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 sm:gap-2" style={{ backgroundColor: '#e8f5e9', color: '#2e7d32', border: '2px solid #4caf50' }}>
                                    <Package className="w-4 h-4 sm:w-5 sm:h-5" />
                                    <span className="hidden sm:inline">Coleta</span>
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Valor e Região */}
                            <div className="text-right">
                              <div className="text-lg sm:text-2xl font-bold" style={{ color: '#376295' }}>
                                R$ {entrega.valor?.toFixed(2) || '0.00'}
                              </div>
                              <div className="text-xs sm:text-sm font-medium" style={{ color: '#376295' }}>
                                {entrega.regiao}
                              </div>
                              <div className="text-xs sm:text-sm text-slate-500">
                                {entrega.data_entrega ? new Date(entrega.data_entrega + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {entregasTarde.length > limite.tarde && (
                      <button
                        type="button"
                        onClick={() => setLimite(l => ({ ...l, tarde: l.tarde + 50 }))}
                        className="w-full mt-3 py-3 border border-slate-300 rounded-lg hover:bg-slate-50 text-sm font-medium text-slate-700"
                      >
                        Mostrar mais (vendo {limite.tarde} de {entregasTarde.length})
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Detalhes */}
      <Dialog open={detalhesOpen} onOpenChange={setDetalhesOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle style={{ color: '#376295' }}>Detalhes da Entrega</DialogTitle>
          </DialogHeader>
          {entregaSelecionada && (
            <div className="space-y-4">
              {/* Status Atual */}
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-2">
                  Status Atual
                </label>
                <span
                  className="inline-block px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{
                    backgroundColor:
                      entregaSelecionada.status === 'Entregue'
                        ? '#E8F5E8'
                        : entregaSelecionada.status === 'A Caminho'
                        ? '#F5E8F5'
                        : '#FEF9E8',
                    color:
                      entregaSelecionada.status === 'Entregue'
                        ? '#629537'
                        : entregaSelecionada.status === 'A Caminho'
                        ? '#6E0A4A'
                        : '#D8CA15'
                  }}
                >
                  {entregaSelecionada.status}
                </span>
              </div>

              {/* Cliente */}
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">
                  Cliente{getTodosClientes(entregaSelecionada).length > 1 ? 's' : ''}
                </label>
                <div className="text-slate-900">
                  {formatarNomesClientes(entregaSelecionada)}
                </div>
                {entregaSelecionada.cliente?.telefone && (
                  <div className="text-sm text-slate-600">
                    {entregaSelecionada.cliente.telefone}
                  </div>
                )}
                {entregaSelecionada.clientes_adicionais_data && entregaSelecionada.clientes_adicionais_data.length > 0 && (
                  <div className="text-sm text-slate-600 mt-1">
                    {entregaSelecionada.clientes_adicionais_data.map((c, idx) => (
                      <div key={idx}>{c.telefone}</div>
                    ))}
                  </div>
                )}
              </div>

              {/* Endereço */}
              {entregaSelecionada.endereco && (
                <div>
                  <label className="text-sm font-medium text-slate-600 block mb-1">
                    Endereço
                  </label>
                  <div className="text-slate-900">
                    {entregaSelecionada.endereco.logradouro}, {entregaSelecionada.endereco.numero}
                    {entregaSelecionada.endereco.complemento && ` - ${entregaSelecionada.endereco.complemento}`}
                    <br />
                    {entregaSelecionada.endereco.bairro} - {entregaSelecionada.endereco.cidade}
                  </div>
                </div>
              )}

              {/* Botões de Ação no Modal */}
              <div className="flex gap-2 pt-4 border-t border-slate-200">
                {entregaSelecionada.status !== 'Entregue' && (
                  <Button
                    onClick={() => handleMudarStatus(entregaSelecionada, 'Entregue')}
                    style={{ backgroundColor: '#629537' }}
                    className="text-white hover:opacity-90"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Marcar como Entregue
                  </Button>
                )}
                {entregaSelecionada.status !== 'A Caminho' && (
                  <Button
                    onClick={() => handleMudarStatus(entregaSelecionada, 'A Caminho')}
                    style={{ backgroundColor: '#6E0A4A' }}
                    className="text-white hover:opacity-90"
                  >
                    <Truck className="w-4 h-4 mr-2" />
                    Marcar como A Caminho
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>


    </div>
  );
}

import { createContext, useState, useMemo, useEffect, useRef } from 'react';

export const PokemonContext = createContext();

export const PokemonProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('poke_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  
  const [pokemonList, setPokemonList] = useState([]);
  const [pokemonData, setPokemonData] = useState(null); // Pokémon atualmente selecionado na tela
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [wsStatus, setWsStatus] = useState('disconnected'); // 'disconnected' | 'connecting' | 'connected'
  
  const wsRef = useRef(null);

  // Carrega a listagem de Pokémon ao logar
  const fetchPokemonList = async (token = user?.token) => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5002/pokemon', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        const errData = await response.json();
        const errMsg = errData.error || 'Erro ao carregar lista de Pokémon.';
        checkTokenError(response.status, errMsg);
        throw new Error(errMsg);
      }
      const data = await response.json();
      setPokemonList(data);
      // Se não tiver nenhum selecionado, seleciona o primeiro
      if (data.length > 0 && !pokemonData) {
        setPokemonData(data[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Efetua login
  const login = async (username, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5001/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Falha na autenticação.');
      }
      const data = await response.json();
      const userData = { 
        id: data.user.id, 
        username: data.user.username, 
        role: data.user.role, 
        token: data.token 
      };
      setUser(userData);
      localStorage.setItem('poke_user', JSON.stringify(userData));
      
      // Carrega listagem inicial
      await fetchPokemonList(data.token);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Efetua registro de novo usuário
  const register = async (username, password, role = 'user') => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5001/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role })
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Falha ao cadastrar usuário.');
      }
      const data = await response.json();
      const userData = { 
        id: data.user.id, 
        username: data.user.username, 
        role: data.user.role, 
        token: data.token 
      };
      setUser(userData);
      localStorage.setItem('poke_user', JSON.stringify(userData));
      
      // Carrega listagem inicial
      await fetchPokemonList(data.token);
      return userData;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Efetua logout
  const logout = async () => {
    if (user?.token) {
      try {
        await fetch('http://localhost:5001/auth/logout', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${user.token}` }
        });
      } catch (err) {
        console.error('Erro ao chamar logout no servidor', err);
      }
    }
    // Limpa estado local
    setUser(null);
    setPokemonList([]);
    setPokemonData(null);
    setError(null);
    localStorage.removeItem('poke_user');
    
    // Fecha WebSocket
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  // Auxiliar para detectar erro de token/autenticação e forçar logout
  const checkTokenError = (status, errorMsg) => {
    if (status === 401 && errorMsg && (
      errorMsg.toLowerCase().includes('revogado') || 
      errorMsg.toLowerCase().includes('inválido') || 
      errorMsg.toLowerCase().includes('expirado') ||
      errorMsg.toLowerCase().includes('ausente') ||
      errorMsg.toLowerCase().includes('malformatado') ||
      errorMsg.toLowerCase().includes('negado')
    )) {
      logout();
      return true;
    }
    return false;
  };

  // Busca um Pokémon por nome/id
  const searchPokemon = async (query) => {
    if (!query || query.trim() === '') {
      setError("Preenchimento obrigatório: Digite o nome ou ID.");
      setPokemonData(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`http://localhost:5002/pokemon/${query.trim()}`, {
        headers: { 'Authorization': `Bearer ${user.token}` }
      });
      if (!response.ok) {
        const errData = await response.json();
        const errMsg = errData.error || 'Pokémon não encontrado.';
        checkTokenError(response.status, errMsg);
        throw new Error(errMsg);
      }
      const data = await response.json();
      setPokemonData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Insere (Create) Pokémon
  const createPokemon = async (pokemon) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5002/pokemon', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify(pokemon)
      });
      if (!response.ok) {
        const errData = await response.json();
        const errMsg = errData.error || 'Erro ao cadastrar Pokémon.';
        checkTokenError(response.status, errMsg);
        throw new Error(errMsg);
      }
      const newPoke = await response.json();
      // Nota: A atualização do estado list será feita automaticamente via WebSocket,
      // mas podemos definir como selecionado localmente para feedback imediato
      setPokemonData(newPoke);
      return newPoke;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Atualiza (Update) Pokémon
  const updatePokemon = async (id, updatedFields) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`http://localhost:5002/pokemon/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify(updatedFields)
      });
      if (!response.ok) {
        const errData = await response.json();
        const errMsg = errData.error || 'Erro ao atualizar Pokémon.';
        checkTokenError(response.status, errMsg);
        throw new Error(errMsg);
      }
      const updatedPoke = await response.json();
      setPokemonData(updatedPoke);
      return updatedPoke;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Exclui (Delete) Pokémon
  const deletePokemon = async (id) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`http://localhost:5002/pokemon/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.token}` }
      });
      if (!response.ok) {
        const errData = await response.json();
        const errMsg = errData.error || 'Erro ao excluir Pokémon.';
        checkTokenError(response.status, errMsg);
        throw new Error(errMsg);
      }
      // Se o excluído era o atual, selecionamos outro
      const remaining = pokemonList.filter(p => p.id !== id);
      if (pokemonData && pokemonData.id === id) {
        setPokemonData(remaining.length > 0 ? remaining[0] : null);
      }
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Efeito para sincronizar a lista inicial na montagem se o usuário já estiver salvo
  useEffect(() => {
    if (user?.token) {
      fetchPokemonList();
    }
  }, [user?.token]);

  // WebSocket para sincronização em tempo real (RF6)
  useEffect(() => {
    if (!user?.token) {
      if (wsRef.current) {
        wsRef.current.close();
      }
      return;
    }

    const connectWebSocket = () => {
      setWsStatus('connecting');
      const ws = new WebSocket('ws://localhost:5003');
      wsRef.current = ws;

      ws.onopen = () => {
        setWsStatus('connected');
        console.log('[WS] Conectado ao notification-service.');
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { event: eventType, pokemon } = payload;

          console.log('[WS] Mensagem recebida:', payload);

          setPokemonList((prevList) => {
            if (eventType === 'recurso.criado') {
              // Adiciona na lista se não estiver nela
              if (prevList.some(p => p.id === pokemon.id)) return prevList;
              return [...prevList, pokemon].sort((a, b) => a.id - b.id);
            } 
            
            if (eventType === 'recurso.atualizado') {
              // Atualiza na lista
              const updatedList = prevList.map(p => p.id === pokemon.id ? pokemon : p);
              
              // Se o pokemon editado é o que está sendo exibido, atualiza o card
              setPokemonData(current => (current && current.id === pokemon.id) ? pokemon : current);
              
              return updatedList;
            } 
            
            if (eventType === 'recurso.excluido') {
              // Remove da lista
              const updatedList = prevList.filter(p => p.id !== pokemon.id);
              
              // Se o pokemon excluído é o atual, limpa ou escolhe outro
              setPokemonData(current => {
                if (current && current.id === pokemon.id) {
                  return updatedList.length > 0 ? updatedList[0] : null;
                }
                return current;
              });
              
              return updatedList;
            }
            
            return prevList;
          });
        } catch (err) {
          console.error('[WS] Erro ao processar mensagem do servidor:', err);
        }
      };

      ws.onclose = () => {
        setWsStatus('disconnected');
        console.log('[WS] Conexão fechada. Reconectando em 5 segundos...');
        wsRef.current = null;
        setTimeout(() => {
          if (wsRef.current === null && user?.token) {
            connectWebSocket();
          }
        }, 5000);
      };

      ws.onerror = (err) => {
        console.error('[WS] Erro detectado no WebSocket:', err);
        ws.close();
      };
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [user]);

  // Hook específico useMemo para calcular base stats total
  const totalBaseStats = useMemo(() => {
    if (!pokemonData || !pokemonData.stats) return 0;
    return pokemonData.stats.reduce((acc, curr) => acc + curr.base_stat, 0);
  }, [pokemonData]);

  return (
    <PokemonContext.Provider value={{
      user,
      login,
      logout,
      register,
      pokemonList,
      pokemonData,
      setPokemonData,
      loading,
      error,
      setError,
      searchPokemon,
      createPokemon,
      updatePokemon,
      deletePokemon,
      totalBaseStats,
      wsStatus,
      fetchPokemonList
    }}>
      {children}
    </PokemonContext.Provider>
  );
};
import { useContext, useState } from 'react';
import { PokemonContext, PokemonProvider } from './contexts/PokemonContext';
import { SearchBar } from './components/SearchBar';
import { PokemonCard } from './components/PokemonCard';
import { 
  Box, 
  Button, 
  Typography, 
  TextField, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  List, 
  ListItem, 
  ListItemButton, 
  ListItemAvatar, 
  Avatar, 
  ListItemText,
  Paper,
  Stack,
  Divider,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  Chip
} from '@mui/material';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import AddIcon from '@mui/icons-material/Add';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';

function LoginScreen() {
  const { login, register, error, setError, loading } = useContext(PokemonContext);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username.trim() && password.trim()) {
      if (isRegisterMode) {
        register(username, password, role);
      } else {
        login(username, password);
      }
    }
  };

  const toggleMode = () => {
    setIsRegisterMode(!isRegisterMode);
    setUsername('');
    setPassword('');
    setRole('user');
    setError(null);
  };

  return (
    <Box sx={{ 
      width: '100%',
      maxWidth: 360,
      bgcolor: '#fff', 
      borderRadius: 2, 
      border: '4px solid #333',
      p: 4,
      boxShadow: '10px 10px 0px rgba(0,0,0,0.15)',
      textAlign: 'center'
    }}>
      <Box sx={{ display: 'flex', gap: 1, mb: 3, justifyContent: 'center' }}>
        <Box sx={{ width: 45, height: 45, bgcolor: '#00f2ff', border: '4px solid white', borderRadius: '50%', boxShadow: '0 0 10px #00f2ff' }} />
        <Box sx={{ width: 12, height: 12, bgcolor: '#ff0000', borderRadius: '50%', border: '2px solid #333' }} />
        <Box sx={{ width: 12, height: 12, bgcolor: '#ffcc00', borderRadius: '50%', border: '2px solid #333' }} />
        <Box sx={{ width: 12, height: 12, bgcolor: '#00ff00', borderRadius: '50%', border: '2px solid #333' }} />
      </Box>

      <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1, color: '#dc0a2d' }}>
        {isRegisterMode ? 'CADASTRO POKÉDEX' : 'POKÉDEX LOGIN'}
      </Typography>
      <Typography variant="caption" sx={{ color: '#666', mb: 3, display: 'block' }}>
        {isRegisterMode ? 'Crie sua credencial de treinador' : 'Área restrita para treinadores autorizados'}
      </Typography>

      <form onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Usuário"
            variant="outlined"
            size="small"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            fullWidth
            required
          />
          <TextField
            label="Senha"
            type="password"
            variant="outlined"
            size="small"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            fullWidth
            required
          />
          
          {isRegisterMode && (
            <FormControl component="fieldset" sx={{ textAlign: 'left', mt: 1 }}>
              <FormLabel component="legend" sx={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#555' }}>
                Perfil do Treinador:
              </FormLabel>
              <RadioGroup
                row
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <FormControlLabel 
                  value="user" 
                  control={<Radio size="small" sx={{ color: '#dc0a2d', '&.Mui-checked': { color: '#dc0a2d' } }} />} 
                  label={<Typography sx={{ fontSize: '0.8rem' }}>Comum</Typography>} 
                />
                <FormControlLabel 
                  value="admin" 
                  control={<Radio size="small" sx={{ color: '#dc0a2d', '&.Mui-checked': { color: '#dc0a2d' } }} />} 
                  label={<Typography sx={{ fontSize: '0.8rem' }}>Admin</Typography>} 
                />
              </RadioGroup>
            </FormControl>
          )}

          {error && (
            <Typography variant="caption" color="error" sx={{ fontWeight: 'bold' }}>
              {error}
            </Typography>
          )}
          <Button 
            type="submit" 
            variant="contained" 
            disabled={loading}
            sx={{ bgcolor: '#dc0a2d', '&:hover': { bgcolor: '#b80824' }, fontWeight: 'bold' }}
          >
            {loading 
              ? (isRegisterMode ? 'Cadastrando...' : 'Entrando...') 
              : (isRegisterMode ? 'Criar Conta' : 'Entrar na Pokedex')}
          </Button>
        </Stack>
      </form>

      <Box sx={{ mt: 2 }}>
        <Button 
          variant="text" 
          size="small" 
          onClick={toggleMode}
          disabled={loading}
          sx={{ color: '#555', fontSize: '0.75rem', textDecoration: 'underline', '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' } }}
        >
          {isRegisterMode ? 'Já possui conta? Entrar' : 'Não tem conta? Cadastrar-se'}
        </Button>
      </Box>

      <Divider sx={{ my: 3 }} />
      
      <Typography variant="caption" sx={{ color: '#888', display: 'block', textAlign: 'left' }}>
        <strong>Treinadores para Teste:</strong><br />
        • Usuário: <code>trainer1</code> | Senha: <code>trainer123</code><br />
        • Usuário: <code>trainer2</code> | Senha: <code>trainer123</code><br />
        • Usuário: <code>admin</code> | Senha: <code>admin123</code>
      </Typography>
    </Box>
  );
}

function Pokemain() {
  const { 
    user, 
    logout, 
    pokemonList, 
    pokemonData, 
    setPokemonData, 
    loading, 
    wsStatus,
    createPokemon,
    setError
  } = useContext(PokemonContext);

  const [createOpen, setCreateOpen] = useState(false);
  
  // Estados do formulário de criação
  const [newName, setNewName] = useState('');
  const [newSpriteUrl, setNewSpriteUrl] = useState('');
  const [newHp, setNewHp] = useState(50);
  const [newAttack, setNewAttack] = useState(50);
  const [newDefense, setNewDefense] = useState(50);
  const [newSpeed, setNewSpeed] = useState(50);
  const [createError, setCreateError] = useState('');

  // Navegar usando a lista de Pokémon carregados na memória (RF2/RF6)
  const handleNext = () => {
    if (pokemonList.length === 0 || !pokemonData) return;
    setError(null);
    const currentIndex = pokemonList.findIndex(p => p.id === pokemonData.id);
    if (currentIndex < pokemonList.length - 1) {
      setPokemonData(pokemonList[currentIndex + 1]);
    } else {
      setPokemonData(pokemonList[0]); // Volta para o primeiro
    }
  };

  const handlePrev = () => {
    if (pokemonList.length === 0 || !pokemonData) return;
    setError(null);
    const currentIndex = pokemonList.findIndex(p => p.id === pokemonData.id);
    if (currentIndex > 0) {
      setPokemonData(pokemonList[currentIndex - 1]);
    } else {
      setPokemonData(pokemonList[pokemonList.length - 1]); // Vai para o último
    }
  };

  const handleOpenCreate = () => {
    // Sugere uma imagem aleatória se estiver vazio para facilitar testes
    const randomId = Math.floor(Math.random() * 150) + 1;
    setNewName('');
    setNewSpriteUrl(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${randomId}.png`);
    setNewHp(50);
    setNewAttack(50);
    setNewDefense(50);
    setNewSpeed(50);
    setCreateError('');
    setCreateOpen(true);
  };

  const handleCreateSubmit = async () => {
    if (!newName.trim() || !newSpriteUrl.trim()) {
      setCreateError('Nome e URL do Sprite são obrigatórios.');
      return;
    }
    setCreateError('');
    try {
      await createPokemon({
        name: newName,
        spriteUrl: newSpriteUrl,
        hp: newHp,
        attack: newAttack,
        defense: newDefense,
        speed: newSpeed
      });
      setCreateOpen(false);
    } catch (err) {
      setCreateError(err.message);
    }
  };

  const getWsColor = () => {
    if (wsStatus === 'connected') return '#4caf50';
    if (wsStatus === 'connecting') return '#ff9800';
    return '#f44336';
  };

  return (
    <Box sx={{ 
      width: '100%', 
      maxWidth: 820, 
      display: 'flex', 
      flexDirection: { xs: 'column', md: 'row' },
      gap: 4,
      alignItems: 'stretch'
    }}>
      {/* POKEDEX FRAME (Esquerda) */}
      <Box sx={{ 
        width: { xs: '100%', md: 380 }, 
        bgcolor: '#dc0a2d', 
        borderRadius: '20px 20px 20px 40px', 
        border: '4px solid #333',
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '15px 15px 0px rgba(0,0,0,0.2)'
      }}>
        {/* Sensores superiores */}
        <Box sx={{ display: 'flex', mb: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
            <Box sx={{ width: 45, height: 45, bgcolor: '#00f2ff', border: '4px solid white', borderRadius: '50%', boxShadow: '0 0 10px #00f2ff' }} />
            <Box sx={{ width: 12, height: 12, bgcolor: '#ff0000', borderRadius: '50%', border: '2px solid #333' }} />
            <Box sx={{ width: 12, height: 12, bgcolor: '#ffcc00', borderRadius: '50%', border: '2px solid #333' }} />
            <Box sx={{ width: 12, height: 12, bgcolor: '#00ff00', borderRadius: '50%', border: '2px solid #333' }} />
          </Box>
          {/* WebSocket Status Indicator (RF6) */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: '#333', px: 1, py: 0.5, borderRadius: 10 }}>
            <FiberManualRecordIcon sx={{ color: getWsColor(), fontSize: '0.75rem' }} />
            <Typography variant="caption" sx={{ color: '#fff', fontSize: '0.55rem', fontWeight: 'bold' }}>
              {wsStatus === 'connected' ? 'LIVE' : wsStatus === 'connecting' ? 'SYNC' : 'OFF'}
            </Typography>
          </Box>
        </Box>

        {/* Tela Cinza LCD */}
        <Box sx={{ 
          bgcolor: '#eee', 
          borderRadius: '10px 10px 10px 30px', 
          border: '3px solid #333',
          p: 2,
          mb: 2,
          minHeight: 320,
          display: 'flex',
          flexDirection: 'column'
        }}>
          <PokemonCard />
        </Box>

        {/* Campo de Busca (RF2) */}
        <SearchBar />

        {/* Botões de Navegação */}
        <Box sx={{ display: 'flex', gap: 2, mt: 2, px: 2 }}>
          <Button 
            fullWidth 
            onClick={handlePrev} 
            disabled={loading || pokemonList.length <= 1}
            variant="contained" 
            sx={{ bgcolor: '#333', '&:hover': { bgcolor: '#555' }, fontSize: '0.7rem', fontWeight: 'bold' }}
          >
            ANTERIOR &lt;
          </Button>
          <Button 
            fullWidth 
            onClick={handleNext} 
            disabled={loading || pokemonList.length <= 1}
            variant="contained" 
            sx={{ bgcolor: '#333', '&:hover': { bgcolor: '#555' }, fontSize: '0.7rem', fontWeight: 'bold' }}
          >
            PRÓXIMO &gt;
          </Button>
        </Box>
      </Box>

      {/* PAINEL DE DADOS E LISTA (Direita) */}
      <Box sx={{ 
        flexGrow: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'space-between',
        bgcolor: 'rgba(255, 255, 255, 0.9)', 
        borderRadius: 3, 
        border: '4px solid #333', 
        p: 3,
        boxShadow: '10px 10px 0px rgba(0,0,0,0.1)'
      }}>
        {/* Header de Info */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography component="div" variant="body1" sx={{ fontWeight: 'bold', color: '#333', display: 'flex', alignItems: 'center', gap: 1 }}>
              Treinador: {user?.username}
              <Chip 
                label={user?.role === 'admin' ? 'ADMIN' : 'COMUM'} 
                size="small" 
                color={user?.role === 'admin' ? 'secondary' : 'default'} 
                sx={{ 
                  fontSize: '0.65rem', 
                  height: '18px', 
                  fontWeight: 'bold',
                  bgcolor: user?.role === 'admin' ? '#9c27b0' : undefined,
                  color: user?.role === 'admin' ? '#fff' : undefined
                }} 
              />
            </Typography>
            <Typography variant="caption" sx={{ color: '#666' }}>
              ID de Sessão: #{user?.id}
            </Typography>
          </Box>
          <Button 
            variant="outlined" 
            color="error" 
            size="small" 
            startIcon={<ExitToAppIcon />} 
            onClick={logout}
            sx={{ fontWeight: 'bold' }}
          >
            SAIR
          </Button>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Botão de Cadastro (RF3) */}
        <Button 
          variant="contained" 
          color="success" 
          startIcon={<AddIcon />}
          onClick={handleOpenCreate}
          fullWidth
          sx={{ mb: 2, fontWeight: 'bold' }}
        >
          CADASTRAR NOVO POKÉMON
        </Button>

        {/* Listagem de Pokémon no Banco (RF2 / RF6 Reativo) */}
        <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#555', mb: 1 }}>
          Base de Dados Local ({pokemonList.length} registros)
        </Typography>

        <Paper variant="outlined" sx={{ flexGrow: 1, maxHeight: 300, overflow: 'auto', border: '2px solid #333' }}>
          <List dense disablePadding>
            {pokemonList.map((poke) => {
              const isSelected = pokemonData && pokemonData.id === poke.id;
              const isPokeOwner = poke.ownerId === user?.id;
              return (
                <ListItem key={poke.id} disablePadding divider>
                  <ListItemButton 
                    selected={isSelected} 
                    onClick={() => {
                      setPokemonData(poke);
                      setError(null);
                    }}
                    sx={{
                      '&.Mui-selected': {
                        bgcolor: 'rgba(220, 10, 45, 0.15)',
                        '&:hover': { bgcolor: 'rgba(220, 10, 45, 0.25)' }
                      }
                    }}
                  >
                    <ListItemAvatar sx={{ minWidth: 40 }}>
                      <Avatar 
                        src={poke.sprites?.front_default} 
                        sx={{ 
                          width: 30, 
                          height: 30, 
                          bgcolor: '#f5f5f5', 
                          border: isSelected ? '2px solid #dc0a2d' : '1px solid #ccc' 
                        }}
                      />
                    </ListItemAvatar>
                    <ListItemText 
                      primary={poke.name} 
                      primaryTypographyProps={{ 
                        style: { 
                          textTransform: 'capitalize', 
                          fontWeight: isSelected ? 'bold' : 'normal',
                          fontSize: '0.85rem'
                        } 
                      }}
                      secondary={`ID: ${poke.id} | Criador: ${poke.ownerName || poke.ownerId} ${isPokeOwner ? '(Você)' : ''}`}
                      secondaryTypographyProps={{ style: { fontSize: '0.7rem' } }}
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
            {pokemonList.length === 0 && (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="body2" color="textSecondary">
                  Nenhum Pokémon cadastrado no banco.
                </Typography>
              </Box>
            )}
          </List>
        </Paper>

        {/* DIALOG DE CRIAÇÃO (RF3) */}
        <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.1rem' }}>Cadastrar Novo Pokémon</DialogTitle>
          <DialogContent>
            {createError && (
              <Typography variant="caption" color="error" sx={{ mb: 1, display: 'block', fontWeight: 'bold' }}>
                {createError}
              </Typography>
            )}
            <Stack spacing={1.5} sx={{ mt: 1 }}>
              <TextField 
                label="Nome do Pokémon" 
                value={newName} 
                onChange={(e) => setNewName(e.target.value)} 
                fullWidth 
                size="small"
                required
              />
              <TextField 
                label="URL do Sprite (Imagem)" 
                value={newSpriteUrl} 
                onChange={(e) => setNewSpriteUrl(e.target.value)} 
                fullWidth 
                size="small"
                required
              />
              <Stack direction="row" spacing={1}>
                <TextField 
                  label="HP" 
                  type="number" 
                  value={newHp} 
                  onChange={(e) => setNewHp(parseInt(e.target.value) || 0)} 
                  size="small"
                />
                <TextField 
                  label="Ataque" 
                  type="number" 
                  value={newAttack} 
                  onChange={(e) => setNewAttack(parseInt(e.target.value) || 0)} 
                  size="small"
                />
              </Stack>
              <Stack direction="row" spacing={1}>
                <TextField 
                  label="Defesa" 
                  type="number" 
                  value={newDefense} 
                  onChange={(e) => setNewDefense(parseInt(e.target.value) || 0)} 
                  size="small"
                />
                <TextField 
                  label="Velocidade" 
                  type="number" 
                  value={newSpeed} 
                  onChange={(e) => setNewSpeed(parseInt(e.target.value) || 0)} 
                  size="small"
                />
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateSubmit} color="success" variant="contained">Cadastrar</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  );
}

function App() {
  const { user } = useContext(PokemonContext);

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'linear-gradient(to bottom, #1a1c29, #303356)',
      p: 2
    }}>
      {!user ? <LoginScreen /> : <Pokemain />}
    </Box>
  );
}

export default function AppWithProvider() {
  return (
    <PokemonProvider>
      <App />
    </PokemonProvider>
  );
}
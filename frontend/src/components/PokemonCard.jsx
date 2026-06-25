import { useContext, useState, useEffect } from 'react';
import { PokemonContext } from '../contexts/PokemonContext';
import { 
  Typography, 
  Box, 
  Button, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  TextField, 
  Chip,
  Stack
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

export const PokemonCard = () => {
  const { 
    pokemonData, 
    loading, 
    totalBaseStats, 
    user, 
    deletePokemon, 
    updatePokemon 
  } = useContext(PokemonContext);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  
  // Estados do formulário de edição
  const [editName, setEditName] = useState('');
  const [editSpriteUrl, setEditSpriteUrl] = useState('');
  const [editHp, setEditHp] = useState(50);
  const [editAttack, setEditAttack] = useState(50);
  const [editDefense, setEditDefense] = useState(50);
  const [editSpeed, setEditSpeed] = useState(50);
  const [editError, setEditError] = useState('');

  // Sincronizar dados do formulário de edição quando abrir
  useEffect(() => {
    if (pokemonData) {
      setEditName(pokemonData.name);
      setEditSpriteUrl(pokemonData.sprites?.front_default || '');
      setEditHp(pokemonData.stats?.find(s => s.stat.name === 'hp')?.base_stat || 50);
      setEditAttack(pokemonData.stats?.find(s => s.stat.name === 'attack')?.base_stat || 50);
      setEditDefense(pokemonData.stats?.find(s => s.stat.name === 'defense')?.base_stat || 50);
      setEditSpeed(pokemonData.stats?.find(s => s.stat.name === 'speed')?.base_stat || 50);
    }
  }, [pokemonData, editOpen]);

  if (loading) {
    return (
      <Box sx={{ m: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
        <Typography sx={{ color: '#333', fontWeight: 'bold' }}>Buscando...</Typography>
      </Box>
    );
  }

  if (!pokemonData) {
    return (
      <Box sx={{ m: 'auto', textAlign: 'center' }}>
        <Typography sx={{ fontWeight: 'bold', color: '#555' }}>
          Nenhum Pokémon encontrado.
        </Typography>
      </Box>
    );
  }

  // Verifica se o usuário autenticado é o criador do registro ou se é administrador
  const isOwner = pokemonData.ownerId === user?.id;
  const canEdit = isOwner || user?.role === 'admin';

  const handleDeleteConfirm = async () => {
    try {
      await deletePokemon(pokemonData.id);
      setDeleteOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditSubmit = async () => {
    if (!editName.trim() || !editSpriteUrl.trim()) {
      setEditError('Nome e URL do Sprite são obrigatórios.');
      return;
    }
    setEditError('');
    try {
      await updatePokemon(pokemonData.id, {
        name: editName,
        spriteUrl: editSpriteUrl,
        hp: editHp,
        attack: editAttack,
        defense: editDefense,
        speed: editSpeed
      });
      setEditOpen(false);
    } catch (err) {
      setEditError(err.message);
    }
  };

  return (
    <Box sx={{ textAlign: 'center', display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      {/* Tela do GameBoy / Pokedex */}
      <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <Box sx={{ 
          bgcolor: '#77cc55', 
          borderRadius: '5px', 
          border: '2px solid #333',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '140px',
          mb: 1,
          position: 'relative',
          boxShadow: 'inset 2px 2px 5px rgba(0,0,0,0.3)'
        }}>
          {isOwner ? (
            <Chip 
              label="SEU" 
              size="small" 
              color="primary" 
              sx={{ 
                position: 'absolute', 
                top: 5, 
                right: 5, 
                fontWeight: 'bold', 
                fontSize: '0.65rem',
                height: '18px'
              }} 
            />
          ) : user?.role === 'admin' ? (
            <Chip 
              label="ADMIN" 
              size="small" 
              color="secondary" 
              sx={{ 
                position: 'absolute', 
                top: 5, 
                right: 5, 
                fontWeight: 'bold', 
                fontSize: '0.65rem',
                height: '18px',
                bgcolor: '#9c27b0'
              }} 
            />
          ) : null}
          <img 
            src={pokemonData.sprites?.front_default} 
            alt={pokemonData.name}
            style={{ width: '100%', maxWidth: '130px', imageRendering: 'pixelated' }}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png';
            }}
          />
        </Box>

        <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#222', textTransform: 'capitalize', lineHeight: 1.2 }}>
          Nº {pokemonData.id} - {pokemonData.name}
        </Typography>

        <Typography variant="caption" sx={{ color: '#666', display: 'block', mb: 1 }}>
          Criador: {pokemonData.ownerName || pokemonData.ownerId} {isOwner ? '(Você)' : ''}
        </Typography>

        {/* Stats */}
        <Box sx={{ bgcolor: 'rgba(0,0,0,0.05)', p: 1, borderRadius: 1, textAlign: 'left', mb: 1 }}>
          <Stack spacing={0.3}>
            {pokemonData.stats?.map((s) => (
              <Box key={s.stat.name} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="caption" sx={{ textTransform: 'uppercase', color: '#555', fontSize: '0.65rem', fontWeight: 'bold' }}>
                  {s.stat.name}
                </Typography>
                <Typography variant="caption" sx={{ color: '#333', fontSize: '0.65rem', fontWeight: 'bold' }}>
                  {s.base_stat}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>

        <Typography variant="body2" sx={{ color: '#333', fontWeight: 'bold', fontSize: '0.75rem' }}>
          Total Status Base: {totalBaseStats}
        </Typography>
      </Box>

      {/* Botões de Ação do Proprietário ou Admin */}
      {canEdit && (
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, justifyContent: 'center' }}>
          <Button 
            size="small" 
            variant="contained" 
            color="warning"
            onClick={() => setEditOpen(true)}
            sx={{ fontSize: '0.65rem', py: 0.5, fontWeight: 'bold' }}
          >
            EDITAR
          </Button>
          <Button 
            size="small" 
            variant="contained" 
            color="error"
            onClick={() => setDeleteOpen(true)}
            sx={{ fontSize: '0.65rem', py: 0.5, fontWeight: 'bold' }}
          >
            EXCLUIR
          </Button>
        </Box>
      )}

      {/* DIALOG DE CONFIRMAÇÃO DE EXCLUSÃO (RF5) */}
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.1rem' }}>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Tem certeza que deseja excluir o Pokémon <strong>{pokemonData.name}</strong>? Esta ação não pode ser desfeita.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} sx={{ fontWeight: 'bold' }}>Cancelar</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained" sx={{ fontWeight: 'bold' }}>Excluir</Button>
        </DialogActions>
      </Dialog>

      {/* DIALOG DE EDIÇÃO (RF4) */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.1rem' }}>Editar Pokémon</DialogTitle>
        <DialogContent>
          {editError && (
            <Typography variant="caption" color="error" sx={{ mb: 1, display: 'block', fontWeight: 'bold' }}>
              {editError}
            </Typography>
          )}
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <TextField 
              label="Nome do Pokémon" 
              value={editName} 
              onChange={(e) => setEditName(e.target.value)} 
              fullWidth 
              size="small"
            />
            <TextField 
              label="URL do Sprite (Imagem)" 
              value={editSpriteUrl} 
              onChange={(e) => setEditSpriteUrl(e.target.value)} 
              fullWidth 
              size="small"
              helperText="URL de uma imagem do Pokémon"
            />
            <Stack direction="row" spacing={1}>
              <TextField 
                label="HP" 
                type="number" 
                value={editHp} 
                onChange={(e) => setEditHp(parseInt(e.target.value) || 0)} 
                size="small"
              />
              <TextField 
                label="Ataque" 
                type="number" 
                value={editAttack} 
                onChange={(e) => setEditAttack(parseInt(e.target.value) || 0)} 
                size="small"
              />
            </Stack>
            <Stack direction="row" spacing={1}>
              <TextField 
                label="Defesa" 
                type="number" 
                value={editDefense} 
                onChange={(e) => setEditDefense(parseInt(e.target.value) || 0)} 
                size="small"
              />
              <TextField 
                label="Velocidade" 
                type="number" 
                value={editSpeed} 
                onChange={(e) => setEditSpeed(parseInt(e.target.value) || 0)} 
                size="small"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancelar</Button>
          <Button onClick={handleEditSubmit} color="primary" variant="contained">Salvar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
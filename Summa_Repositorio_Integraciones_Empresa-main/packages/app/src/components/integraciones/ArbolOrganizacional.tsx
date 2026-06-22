// packages/app/src/components/integraciones/ArbolOrganizacional.tsx

import React, { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  CircularProgress,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  MenuItem,
  Alert,
  Select,
  FormControl,
  InputLabel,
  Divider,
  Grid,
  Link,
  useTheme,
  useMediaQuery,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  Stack,
  Paper,
} from '@mui/material';
import {
  ExpandLess,
  ExpandMore,
  Business,
  AccountTree,
  Folder,
  Search,
  Add,
  Edit,
  Delete,
  Refresh,
  Api,
  Visibility,
  Person,
  DateRange,
  Link as LinkIcon,
  Close as CloseIcon,
  Menu as MenuIcon,
} from '@mui/icons-material';

interface JerarquiaNode {
  id: number;
  nombre: string;
  tipo: 'empresa' | 'dominio' | 'subdominio';
  padre_id: number | null;
  nivel: number;
  children?: JerarquiaNode[];
}

interface JerarquiaItem {
  id: number;
  nombre: string;
  tipo: string;
  nivel: number;
}

interface Integracion {
  id: number;
  identificador_escenario: string;
  aplicaciones_involucradas: string[];
  componente_emisor: string;
  componente_receptor: string;
  namespace_interfaz: string;
  tipo_interfaz: string;
  protocolo_comunicacion: string;
  criticidad: string;
  responsable: string;
  documentacion_soporte: string;
  descripcion_flujo: string;
  estado: string;
  fecha_registro: string;
  tipo_recurso?: string;
  compania?: string;
  pais?: string;
  dominio?: string;
  subdominio?: string;
  git_repo?: string;
  ejemplo_payload?: string;
}

interface TreeNodeWithIntegrations extends JerarquiaNode {
  integraciones?: Integracion[];
}

export const ArbolOrganizacional = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
  const [jerarquia, setJerarquia] = useState<TreeNodeWithIntegrations[]>([]);
  const [opcionesPadres, setOpcionesPadres] = useState<JerarquiaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openNodes, setOpenNodes] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredNodes, setFilteredNodes] = useState<Set<number>>(new Set());
  const [showSearch, setShowSearch] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Diálogos
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<JerarquiaNode | null>(null);
  const [selectedIntegracion, setSelectedIntegracion] = useState<Integracion | null>(null);
  const [formData, setFormData] = useState({ nombre: '', tipo: 'subdominio', padre_id: null as number | null });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Obtener integraciones
  const fetchIntegraciones = async (): Promise<Integracion[]> => {
    try {
      const response = await fetch('http://localhost:7009/api/integraciones/integraciones');
      const data = await response.json();
      return data;
    } catch (err) {
      console.error('Error al cargar integraciones:', err);
      return [];
    }
  };

  // Enriquecer el árbol con integraciones
  const enrichTreeWithIntegrations = async (tree: JerarquiaNode[]): Promise<TreeNodeWithIntegrations[]> => {
    const integraciones = await fetchIntegraciones();
    
    const enrichNode = (node: JerarquiaNode, parentPath: string[] = []): TreeNodeWithIntegrations => {
      const enrichedNode: TreeNodeWithIntegrations = { ...node, children: [] };
      
      if (node.tipo === 'empresa') {
        enrichedNode.integraciones = integraciones.filter(i => i.compania === node.nombre);
      } else if (node.tipo === 'dominio') {
        const empresaPadre = parentPath[parentPath.length - 1] || '';
        enrichedNode.integraciones = integraciones.filter(
          i => i.dominio === node.nombre && i.compania === empresaPadre
        );
      } else if (node.tipo === 'subdominio') {
        const empresaPadre = parentPath[0] || '';
        const dominioPadre = parentPath[parentPath.length - 1] || '';
        enrichedNode.integraciones = integraciones.filter(
          i => i.subdominio === node.nombre && 
               i.dominio === dominioPadre && 
               i.compania === empresaPadre
        );
      }
      
      if (node.children) {
        enrichedNode.children = node.children.map(child => enrichNode(child, [...parentPath, node.nombre]));
      }
      
      return enrichedNode;
    };
    
    return tree.map(node => enrichNode(node, []));
  };

  const fetchJerarquia = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:7009/api/integraciones/jerarquia');
      const data = await response.json();
      const enrichedData = await enrichTreeWithIntegrations(data);
      setJerarquia(enrichedData);
      
      const allIds = new Set<number>();
      const collectIds = (nodes: TreeNodeWithIntegrations[]) => {
        nodes.forEach(node => {
          allIds.add(node.id);
          if (node.children) collectIds(node.children);
        });
      };
      collectIds(enrichedData);
      setOpenNodes(allIds);
    } catch (err) {
      console.error('Error:', err);
      setError('Error al cargar la jerarquía');
    } finally {
      setLoading(false);
    }
  };

  const fetchOpcionesPadres = async () => {
    try {
      const response = await fetch('http://localhost:7009/api/integraciones/opciones/jerarquia');
      const data = await response.json();
      setOpcionesPadres(data);
    } catch (err) {
      console.error('Error:', err);
    }
  };

  useEffect(() => {
    fetchJerarquia();
    fetchOpcionesPadres();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredNodes(new Set());
      return;
    }
    const searchLower = searchTerm.toLowerCase();
    const matchingIds = new Set<number>();
    
    const searchTree = (nodes: TreeNodeWithIntegrations[]) => {
      nodes.forEach(node => {
        if (node.nombre.toLowerCase().includes(searchLower)) {
          matchingIds.add(node.id);
          let currentId = node.padre_id;
          while (currentId) {
            matchingIds.add(currentId);
            const parent = findNodeById(jerarquia, currentId);
            currentId = parent?.padre_id || null;
          }
        }
        if (node.integraciones) {
          node.integraciones.forEach(integracion => {
            if (integracion.identificador_escenario.toLowerCase().includes(searchLower)) {
              matchingIds.add(node.id);
              let currentId = node.padre_id;
              while (currentId) {
                matchingIds.add(currentId);
                const parent = findNodeById(jerarquia, currentId);
                currentId = parent?.padre_id || null;
              }
            }
          });
        }
        if (node.children) {
          searchTree(node.children);
        }
      });
    };
    
    const findNodeById = (nodes: TreeNodeWithIntegrations[], id: number): TreeNodeWithIntegrations | null => {
      for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
          const found = findNodeById(node.children, id);
          if (found) return found;
        }
      }
      return null;
    };
    
    searchTree(jerarquia);
    setFilteredNodes(matchingIds);
    
    const newOpenNodes = new Set(openNodes);
    matchingIds.forEach(id => newOpenNodes.add(id));
    setOpenNodes(newOpenNodes);
  }, [searchTerm, jerarquia]);

  const handleToggle = (nodeId: number) => {
    const newOpenNodes = new Set(openNodes);
    if (newOpenNodes.has(nodeId)) {
      newOpenNodes.delete(nodeId);
    } else {
      newOpenNodes.add(nodeId);
    }
    setOpenNodes(newOpenNodes);
  };

  const handleViewIntegracion = (integracion: Integracion) => {
    setSelectedIntegracion(integracion);
    setDetailDialogOpen(true);
  };

  const getIconByTipo = (tipo: string) => {
    switch (tipo) {
      case 'empresa': return <Business sx={{ color: '#1976d2' }} />;
      case 'dominio': return <AccountTree sx={{ color: '#2e7d32' }} />;
      default: return <Folder sx={{ color: '#ed6c02' }} />;
    }
  };

  const getColorByTipo = (tipo: string) => {
    switch (tipo) {
      case 'empresa': return '#1976d2';
      case 'dominio': return '#2e7d32';
      default: return '#ed6c02';
    }
  };

  const getCriticidadColor = (criticidad: string) => {
    switch (criticidad) {
      case 'Alta': return '#d32f2f';
      case 'Media': return '#ed6c02';
      default: return '#2e7d32';
    }
  };

  const shouldShowNode = (node: TreeNodeWithIntegrations): boolean => {
    if (!searchTerm.trim()) return true;
    if (filteredNodes.has(node.id)) return true;
    if (node.integraciones?.some(i => i.identificador_escenario.toLowerCase().includes(searchTerm.toLowerCase()))) {
      return true;
    }
    return false;
  };

  const renderIntegraciones = (integraciones: Integracion[], level: number) => {
    return integraciones.map((integracion) => (
      <Paper
        key={`integracion-${integracion.id}`}
        elevation={0}
        sx={{
          mb: 1,
          ml: isMobile ? (level + 1) * 1.5 : (level + 1) * 2,
          borderLeft: `3px solid #9c27b0`,
          '&:hover': { backgroundColor: 'action.hover' },
          cursor: 'pointer',
        }}
        onClick={() => handleViewIntegracion(integracion)}
      >
        <Box sx={{ p: isMobile ? 1 : 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}>
            <Api sx={{ color: '#9c27b0', fontSize: isMobile ? 18 : 20, mt: 0.5 }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#9c27b0', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>
                {integracion.identificador_escenario}
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap', gap: 0.5 }}>
                <Chip label={integracion.tipo_recurso || 'Integracion'} size="small" variant="outlined" />
                <Chip label={integracion.estado} size="small" color={integracion.estado === 'Activo' ? 'success' : 'default'} />
                <Chip label={integracion.criticidad} size="small" sx={{ bgcolor: getCriticidadColor(integracion.criticidad), color: 'white' }} />
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {integracion.componente_emisor} → {integracion.componente_receptor} | {integracion.protocolo_comunicacion}
              </Typography>
            </Box>
            <Visibility fontSize="small" sx={{ color: '#666' }} />
          </Box>
        </Box>
      </Paper>
    ));
  };

  const renderTree = (nodes: TreeNodeWithIntegrations[], level: number = 0) => {
    return nodes.map((node) => {
      if (!shouldShowNode(node)) return null;
      
      const hasChildren = node.children && node.children.length > 0;
      const hasIntegraciones = node.integraciones && node.integraciones.length > 0;
      const isOpen = openNodes.has(node.id);
      const isMatch = searchTerm && node.nombre.toLowerCase().includes(searchTerm.toLowerCase());
      
      return (
        <Box key={node.id} sx={{ mb: 0.5 }}>
          {/* Nodo principal como tarjeta en móvil */}
          {isMobile ? (
            <Paper
              elevation={0}
              sx={{
                borderLeft: `3px solid ${getColorByTipo(node.tipo)}`,
                mb: 1,
                '&:hover': { backgroundColor: 'action.hover' },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  p: 1,
                  cursor: (hasChildren || hasIntegraciones) ? 'pointer' : 'default',
                }}
                onClick={() => (hasChildren || hasIntegraciones) && handleToggle(node.id)}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {getIconByTipo(node.tipo)}
                  <Typography variant="body2" sx={{ fontWeight: node.nivel === 0 ? 'bold' : 'normal' }}>
                    {node.nombre}
                  </Typography>
                  <Chip label={node.tipo} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.6rem' }} />
                  {hasIntegraciones && (
                    <Chip label={`${node.integraciones!.length}`} size="small" color="secondary" sx={{ height: 18, fontSize: '0.6rem' }} />
                  )}
                </Box>
                {(hasChildren || hasIntegraciones) && (isOpen ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />)}
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5, px: 1, pb: 1 }}>
                <IconButton size="small" onClick={() => openCreateDialog(node.id, 'subdominio')}>
                  <Add fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => openEditDialog(node)} color="primary">
                  <Edit fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => openDeleteDialog(node)} color="error">
                  <Delete fontSize="small" />
                </IconButton>
              </Box>
            </Paper>
          ) : (
            // Vista desktop - original
            <ListItem disablePadding sx={{ '&:hover .action-buttons': { opacity: 1 } }}>
              <ListItemButton onClick={() => (hasChildren || hasIntegraciones) && handleToggle(node.id)} sx={{ pl: level * 3 }}>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  {(hasChildren || hasIntegraciones) && (isOpen ? <ExpandLess /> : <ExpandMore />)}
                  {!(hasChildren || hasIntegraciones) && <Box sx={{ width: 24 }} />}
                  {getIconByTipo(node.tipo)}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="body2" sx={{ fontWeight: node.nivel === 0 ? 'bold' : 'normal', color: getColorByTipo(node.tipo) }}>
                        {node.nombre}
                      </Typography>
                      <Chip label={node.tipo} size="small" variant="outlined" sx={{ fontSize: '0.7rem', height: 20 }} />
                      {hasIntegraciones && <Chip label={`${node.integraciones!.length} integración(es)`} size="small" color="secondary" />}
                      {isMatch && <Chip label="Coincidencia" size="small" color="primary" />}
                    </Box>
                  }
                />
              </ListItemButton>
              <Box className="action-buttons" sx={{ opacity: 0, transition: 'opacity 0.2s', display: 'flex', gap: 0.5, pr: 1 }}>
                <IconButton size="small" onClick={() => openCreateDialog(node.id, 'subdominio')} title="Agregar subelemento">
                  <Add fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => openEditDialog(node)} title="Editar" color="primary">
                  <Edit fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => openDeleteDialog(node)} title="Eliminar" color="error">
                  <Delete fontSize="small" />
                </IconButton>
              </Box>
            </ListItem>
          )}
          
          {(hasChildren || hasIntegraciones) && (
            <Collapse in={isOpen} timeout="auto" unmountOnExit>
              <Box sx={isMobile ? { pl: 2 } : {}}>
                {hasChildren && renderTree(node.children!, level + 1)}
                {hasIntegraciones && renderIntegraciones(node.integraciones!, level)}
              </Box>
            </Collapse>
          )}
        </Box>
      );
    });
  };

  // Diálogo de detalle de integración responsive
  const renderDetailDialog = () => (
    <Dialog 
      open={detailDialogOpen} 
      onClose={() => setDetailDialogOpen(false)} 
      maxWidth="md" 
      fullWidth
      fullScreen={isMobile}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Api color="secondary" />
          <Typography variant={isMobile ? 'subtitle1' : 'h6'}>Detalle de integración</Typography>
        </Box>
        <Chip label={selectedIntegracion?.estado} color={selectedIntegracion?.estado === 'Activo' ? 'success' : 'default'} size="small" />
        {isMobile && (
          <IconButton edge="end" onClick={() => setDetailDialogOpen(false)}>
            <CloseIcon />
          </IconButton>
        )}
      </DialogTitle>
      <DialogContent dividers>
        {selectedIntegracion && (
          <Grid container spacing={isMobile ? 1.5 : 2}>
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" color="primary">Identificador</Typography>
              <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2, fontSize: isMobile ? '0.9rem' : '1rem', wordBreak: 'break-word' }}>
                {selectedIntegracion.identificador_escenario}
              </Typography>
            </Grid>
            
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="secondary">Componente Emisor</Typography>
              <Typography variant="body2" sx={{ mb: 2, wordBreak: 'break-word' }}>{selectedIntegracion.componente_emisor}</Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="secondary">Componente Receptor</Typography>
              <Typography variant="body2" sx={{ mb: 2, wordBreak: 'break-word' }}>{selectedIntegracion.componente_receptor}</Typography>
            </Grid>
            
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography variant="subtitle2" color="text.secondary">Namespace</Typography>
              <Typography variant="body2" sx={{ mb: 1, wordBreak: 'break-all' }}>{selectedIntegracion.namespace_interfaz}</Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography variant="subtitle2" color="text.secondary">Tipo de Interfaz</Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>{selectedIntegracion.tipo_interfaz}</Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography variant="subtitle2" color="text.secondary">Protocolo</Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>{selectedIntegracion.protocolo_comunicacion}</Typography>
            </Grid>
            
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" color="text.secondary">Aplicaciones involucradas</Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 2 }}>
                {selectedIntegracion.aplicaciones_involucradas?.map((app, idx) => (
                  <Chip key={idx} label={app} size="small" variant="outlined" />
                ))}
              </Box>
            </Grid>
            
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="text.secondary">Responsable</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                <Person fontSize="small" />
                <Typography variant="body2">{selectedIntegracion.responsable}</Typography>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="text.secondary">Criticidad</Typography>
              <Chip label={selectedIntegracion.criticidad} size="small" sx={{ bgcolor: getCriticidadColor(selectedIntegracion.criticidad), color: 'white' }} />
            </Grid>
            
            <Grid size={{ xs: 12 }}>
              <Divider sx={{ my: 1 }} />
              <Typography variant="subtitle2" color="primary" gutterBottom>Clasificación Organizacional</Typography>
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
                {selectedIntegracion.compania && <Chip icon={<Business />} label={selectedIntegracion.compania} size="small" variant="outlined" />}
                {selectedIntegracion.pais && <Chip icon={<Business />} label={selectedIntegracion.pais} size="small" variant="outlined" />}
                {selectedIntegracion.dominio && <Chip icon={<AccountTree />} label={selectedIntegracion.dominio} size="small" variant="outlined" />}
                {selectedIntegracion.subdominio && <Chip icon={<Folder />} label={selectedIntegracion.subdominio} size="small" variant="outlined" />}
              </Box>
            </Grid>
            
            {selectedIntegracion.descripcion_flujo && (
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle2" color="text.secondary">Descripción</Typography>
                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover', maxHeight: 200, overflow: 'auto' }}>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{selectedIntegracion.descripcion_flujo}</Typography>
                </Paper>
              </Grid>
            )}
            
            {selectedIntegracion.ejemplo_payload && (
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle2" color="text.secondary">Ejemplo de Payload</Typography>
                <Paper sx={{ p: 1.5, bgcolor: '#1e1e1e', overflow: 'auto', maxHeight: 300 }}>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#d4d4d4', fontSize: isMobile ? '0.65rem' : '0.75rem', fontFamily: 'monospace' }}>
                    {selectedIntegracion.ejemplo_payload}
                  </pre>
                </Paper>
              </Grid>
            )}
            
            {selectedIntegracion.git_repo && (
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle2" color="text.secondary">Repositorio Git</Typography>
                <Link href={selectedIntegracion.git_repo} target="_blank" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, wordBreak: 'break-all' }}>
                  <LinkIcon fontSize="small" />
                  <Typography variant="body2">{selectedIntegracion.git_repo}</Typography>
                </Link>
              </Grid>
            )}
            
            {selectedIntegracion.documentacion_soporte && (
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle2" color="text.secondary">Documentación</Typography>
                <Link href={selectedIntegracion.documentacion_soporte} target="_blank" sx={{ wordBreak: 'break-all' }}>
                  {selectedIntegracion.documentacion_soporte}
                </Link>
              </Grid>
            )}
            
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" color="text.secondary">Fecha de registro</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <DateRange fontSize="small" />
                <Typography variant="body2">{new Date(selectedIntegracion.fecha_registro).toLocaleString()}</Typography>
              </Box>
            </Grid>
          </Grid>
        )}
      </DialogContent>
      {!isMobile && (
        <DialogActions>
          <Button onClick={() => setDetailDialogOpen(false)} variant="contained">Cerrar</Button>
        </DialogActions>
      )}
    </Dialog>
  );

  const openCreateDialog = (padre_id: number | null = null, tipo: string = 'subdominio') => {
    setError(null);
    setSuccess(null);
    setFormData({ nombre: '', tipo, padre_id });
    setDialogOpen(true);
  };

  const openEditDialog = (node: JerarquiaNode) => {
    setError(null);
    setSuccess(null);
    setSelectedNode(node);
    setFormData({ nombre: node.nombre, tipo: node.tipo, padre_id: node.padre_id });
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (node: JerarquiaNode) => {
    setSelectedNode(node);
    setDeleteDialogOpen(true);
  };

  const handleCreate = async () => {
    if (!formData.nombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch('http://localhost:7009/api/integraciones/jerarquia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: formData.nombre, tipo: formData.tipo, padre_id: formData.padre_id }),
      });
      if (response.ok) {
        setSuccess('Elemento creado exitosamente');
        setTimeout(() => {
          setDialogOpen(false);
          setFormData({ nombre: '', tipo: 'subdominio', padre_id: null });
          fetchJerarquia();
          fetchOpcionesPadres();
          setSuccess(null);
        }, 1500);
      } else {
        const errorData = await response.json();
        setError(errorData.error);
      }
    } catch (err) {
      setError('Error al crear el nodo');
    }
  };

  const handleUpdate = async () => {
    if (!selectedNode) return;
    if (!formData.nombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`http://localhost:7009/api/integraciones/jerarquia/${selectedNode.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: formData.nombre }),
      });
      if (response.ok) {
        setSuccess('Elemento actualizado exitosamente');
        setTimeout(() => {
          setEditDialogOpen(false);
          setSelectedNode(null);
          fetchJerarquia();
          fetchOpcionesPadres();
          setSuccess(null);
        }, 1500);
      } else {
        const errorData = await response.json();
        setError(errorData.error);
      }
    } catch (err) {
      setError('Error al actualizar el nodo');
    }
  };

  const handleDelete = async () => {
    if (!selectedNode) return;
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`http://localhost:7009/api/integraciones/jerarquia/${selectedNode.id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setSuccess('Elemento eliminado exitosamente');
        setTimeout(() => {
          setDeleteDialogOpen(false);
          setSelectedNode(null);
          fetchJerarquia();
          fetchOpcionesPadres();
          setSuccess(null);
        }, 1500);
      } else {
        const errorData = await response.json();
        setError(errorData.error);
      }
    } catch (err) {
      setError('Error al eliminar el nodo');
    }
  };

  const getPadreNombre = (padreId: number | null) => {
    if (!padreId) return 'Ninguno (Nodo raíz)';
    const padre = opcionesPadres.find(p => p.id === padreId);
    return padre ? `${padre.nombre} (${padre.tipo})` : 'Desconocido';
  };

  // SpeedDial actions para móvil
  const speedDialActions = [
    { icon: <Refresh />, name: 'Actualizar', onClick: () => { fetchJerarquia(); fetchOpcionesPadres(); } },
    { icon: <Add />, name: 'Nueva Empresa', onClick: () => openCreateDialog(null, 'empresa') },
    { icon: <Search />, name: 'Buscar', onClick: () => setShowSearch(!showSearch) },
  ];

  if (loading) {
    return (
      <Card>
        <CardContent sx={{ textAlign: 'center' }}>
          <CircularProgress size={40} />
          <Typography sx={{ mt: 2 }}>Cargando estructura organizacional...</Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardContent sx={{ p: isMobile ? 1 : 2 }}>
          {/* Header responsive */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Business sx={{ color: '#1976d2' }} />
              <Typography variant={isMobile ? 'subtitle1' : 'h6'}>Estructura Organizacional</Typography>
            </Box>
            {!isMobile && (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <IconButton size="small" onClick={() => { fetchJerarquia(); fetchOpcionesPadres(); }} title="Actualizar">
                  <Refresh fontSize="small" />
                </IconButton>
                <Button variant="contained" size="small" startIcon={<Add />} onClick={() => openCreateDialog(null, 'empresa')}>
                  Nueva Empresa
                </Button>
              </Box>
            )}
          </Box>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: isMobile ? '0.7rem' : '0.875rem' }}>
            Empresas → Dominios → Subdominios → Integraciones
          </Typography>
        
          {/* Barra de búsqueda */}
          {(showSearch || !isMobile) && (
            <TextField
              fullWidth
              size="small"
              placeholder={isMobile ? "Buscar..." : "Buscar en el árbol (empresas, dominios, subdominios o IDs de integraciones)..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{ mb: 2 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                  ...(isMobile && searchTerm && {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton size="small" onClick={() => setSearchTerm('')}>
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    )
                  })
                },
              }}
            />
          )}
        
          {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}
        
          {/* Lista del árbol */}
          <Box sx={{ maxHeight: isMobile ? 500 : 600, overflow: 'auto' }}>
            {renderTree(jerarquia)}
          </Box>
        </CardContent>
      </Card>

      {/* SpeedDial para móvil - acciones rápidas */}
      {isMobile && (
        <SpeedDial
          ariaLabel="Acciones rápidas"
          sx={{ position: 'fixed', bottom: 16, right: 16 }}
          icon={<SpeedDialIcon />}
        >
          {speedDialActions.map((action) => (
            <SpeedDialAction key={action.name} icon={action.icon} title={action.name} onClick={action.onClick} />
          ))}
        </SpeedDial>
      )}

      {/* Diálogo para crear nodo */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>
          Agregar nuevo elemento
          {isMobile && (
            <IconButton edge="end" onClick={() => setDialogOpen(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
              <CloseIcon />
            </IconButton>
          )}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Nombre"
            value={formData.nombre}
            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
            sx={{ mt: 2 }}
            autoFocus
            size={isMobile ? "small" : "medium"}
          />
          <FormControl fullWidth sx={{ mt: 2 }} size={isMobile ? "small" : "medium"}>
            <InputLabel>Tipo</InputLabel>
            <Select value={formData.tipo} label="Tipo" onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}>
              <MenuItem value="empresa">Empresa</MenuItem>
              <MenuItem value="dominio">Dominio</MenuItem>
              <MenuItem value="subdominio">Subdominio</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth sx={{ mt: 2 }} size={isMobile ? "small" : "medium"}>
            <InputLabel>Padre (opcional)</InputLabel>
            <Select
              value={formData.padre_id === null ? '' : formData.padre_id.toString()}
              label="Padre (opcional)"
              onChange={(e) => {
                const value = e.target.value;
                setFormData({ ...formData, padre_id: value === '' ? null : Number(value) });
              }}
            >
              <MenuItem value="">Ninguno (Nodo raíz)</MenuItem>
              {opcionesPadres.map((item) => (
                <MenuItem key={item.id} value={item.id.toString()}>
                  {item.nombre} ({item.tipo}) - Nivel {item.nivel}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
            {formData.tipo === 'empresa' && 'Las empresas son nodos raíz.'}
            {formData.tipo === 'dominio' && 'Los dominios deben pertenecer a una empresa.'}
            {formData.tipo === 'subdominio' && 'Los subdominios deben pertenecer a un dominio.'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancelar</Button>
          <Button onClick={handleCreate} variant="contained" color="primary">Crear</Button>
        </DialogActions>
      </Dialog>

      {/* Diálogo para editar nodo */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>
          Editar elemento
          {isMobile && (
            <IconButton edge="end" onClick={() => setEditDialogOpen(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
              <CloseIcon />
            </IconButton>
          )}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Nombre"
            value={formData.nombre}
            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
            sx={{ mt: 2 }}
            autoFocus
            size={isMobile ? "small" : "medium"}
          />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
            Tipo: {selectedNode?.tipo} | Padre: {getPadreNombre(selectedNode?.padre_id || null)}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancelar</Button>
          <Button onClick={handleUpdate} variant="contained" color="primary">Guardar</Button>
        </DialogActions>
      </Dialog>

      {/* Diálogo para eliminar nodo */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} fullScreen={isMobile}>
        <DialogTitle>
          Confirmar eliminación
          {isMobile && (
            <IconButton edge="end" onClick={() => setDeleteDialogOpen(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
              <CloseIcon />
            </IconButton>
          )}
        </DialogTitle>
        <DialogContent>
          <Typography>¿Estás seguro de eliminar <strong>{selectedNode?.nombre}</strong>?</Typography>
          {selectedNode?.children && selectedNode.children.length > 0 && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Este elemento tiene {selectedNode.children.length} hijo(s). No se puede eliminar hasta que elimines sus hijos primero.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
          <Button onClick={handleDelete} variant="contained" color="error" disabled={selectedNode?.children && selectedNode.children.length > 0}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Diálogo de detalle de integración */}
      {renderDetailDialog()}
    </>
  );
};

export default ArbolOrganizacional;
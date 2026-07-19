import React, { useState, useMemo, useEffect } from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import { useLocation, useHistory } from '@docusaurus/router';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  InputAdornment,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Paper,
  Grid,
  Collapse,
  IconButton,
} from '@mui/material';
import {
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
  Public as PublicIcon,
  Person as PersonIcon,
  LocationOn as LocationOnIcon,
  Business as BusinessIcon,
  Train as TrainIcon,
  Description as DescriptionIcon,
} from '@mui/icons-material';

import { useModuleList } from './api/useModuleList';
import type { ModuleListItem } from './api/types';
import XchangeLoading from './XchangeLoading';
import XchangeError from './XchangeError';

interface TreeNode {
  name: string;
  path: string;
  children: Map<string, TreeNode>;
  modules: ModuleListItem[];
  totalModules: number;
}

// Build a tree structure from flat module list
function buildRegionTree(modules: ModuleListItem[]): TreeNode {
  const root: TreeNode = {
    name: 'All Regions',
    path: '',
    children: new Map(),
    modules: [],
    totalModules: modules.length,
  };

  for (const mod of modules) {
    const parts = mod.region.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const path = parts.slice(0, i + 1).join('/');

      if (!current.children.has(part)) {
        current.children.set(part, {
          name: part,
          path,
          children: new Map(),
          modules: [],
          totalModules: 0,
        });
      }

      current = current.children.get(part)!;
    }

    current.modules.push(mod);
  }

  // Calculate total modules for each node
  function calcTotals(node: TreeNode): number {
    let total = node.modules.length;
    for (const child of node.children.values()) {
      total += calcTotals(child);
    }
    node.totalModules = total;
    return total;
  }
  calcTotals(root);

  return root;
}

// Get display name for a region (capitalize, replace hyphens)
function formatRegionName(name: string): string {
  return name
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Tree navigation item component
function TreeNavItem({
  node,
  depth,
  expandedPaths,
  onToggle,
  selectedPath,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  expandedPaths: Set<string>;
  onToggle: (path: string) => void;
  selectedPath: string;
  onSelect: (path: string) => void;
}) {
  const hasChildren = node.children.size > 0;
  const isExpanded = expandedPaths.has(node.path);
  const isSelected = selectedPath === node.path;

  return (
    <>
      <ListItemButton
        selected={isSelected}
        onClick={() => {
          onSelect(node.path);
          if (hasChildren) {
            onToggle(node.path);
          }
        }}
        sx={{ pl: 2 + depth * 2, py: 0.75 }}
      >
        <ListItemIcon sx={{ minWidth: 32 }}>
          {hasChildren ? (
            <IconButton
              size="small"
              sx={{ p: 0 }}
              onClick={(e) => {
                e.stopPropagation();
                onToggle(node.path);
              }}
            >
              {isExpanded ? (
                <ExpandMoreIcon fontSize="small" />
              ) : (
                <ChevronRightIcon fontSize="small" />
              )}
            </IconButton>
          ) : (
            <Box sx={{ width: 24 }} />
          )}
        </ListItemIcon>
        <ListItemIcon sx={{ minWidth: 32 }}>
          {hasChildren ? (
            isExpanded ? (
              <FolderOpenIcon fontSize="small" color="primary" />
            ) : (
              <FolderIcon fontSize="small" color="action" />
            )
          ) : (
            <DescriptionIcon fontSize="small" color="action" />
          )}
        </ListItemIcon>
        <ListItemText
          primary={formatRegionName(node.name)}
          primaryTypographyProps={{ variant: 'body2', noWrap: true }}
        />
        <Chip label={node.totalModules} size="small" variant="outlined" />
      </ListItemButton>
      {hasChildren && (
        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            {Array.from(node.children.values())
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((child) => (
                <TreeNavItem
                  key={child.path}
                  node={child}
                  depth={depth + 1}
                  expandedPaths={expandedPaths}
                  onToggle={onToggle}
                  selectedPath={selectedPath}
                  onSelect={onSelect}
                />
              ))}
          </List>
        </Collapse>
      )}
    </>
  );
}

// Get all parent paths for a given path
function getParentPaths(path: string): string[] {
  if (!path) return [''];
  const parts = path.split('/');
  const paths = [''];
  for (let i = 1; i <= parts.length; i++) {
    paths.push(parts.slice(0, i).join('/'));
  }
  return paths;
}

// Sidebar tree navigation
function TreeNav({
  tree,
  selectedPath,
  onSelect,
}: {
  tree: TreeNode;
  selectedPath: string;
  onSelect: (path: string) => void;
}) {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => {
    // Start with first level expanded plus path to selected region
    const initial = new Set<string>(['']);
    for (const child of tree.children.values()) {
      initial.add(child.path);
    }
    // Also expand path to initially selected region
    if (selectedPath) {
      for (const p of getParentPaths(selectedPath)) {
        initial.add(p);
      }
    }
    return initial;
  });

  // Auto-expand when selectedPath changes (e.g., from URL)
  useEffect(() => {
    if (selectedPath) {
      setExpandedPaths((prev) => {
        const next = new Set(prev);
        for (const p of getParentPaths(selectedPath)) {
          next.add(p);
        }
        return next;
      });
    }
  }, [selectedPath]);

  const handleToggle = (path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        position: 'sticky',
        top: 'calc(var(--ifm-navbar-height) + 16px)',
        maxHeight: 'calc(100vh - var(--ifm-navbar-height) - 48px)',
        overflow: 'auto',
      }}
    >
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ fontWeight: 600 }}
        >
          Browse by Region
        </Typography>
      </Box>
      <List dense>
        <ListItemButton
          selected={selectedPath === ''}
          onClick={() => onSelect('')}
          sx={{ py: 0.75 }}
        >
          <ListItemIcon sx={{ minWidth: 32 }}>
            <Box sx={{ width: 24 }} />
          </ListItemIcon>
          <ListItemIcon sx={{ minWidth: 32 }}>
            <PublicIcon fontSize="small" color="primary" />
          </ListItemIcon>
          <ListItemText
            primary="All Regions"
            primaryTypographyProps={{ variant: 'body2' }}
          />
          <Chip label={tree.totalModules} size="small" variant="outlined" />
        </ListItemButton>
        {Array.from(tree.children.values())
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((child) => (
            <TreeNavItem
              key={child.path}
              node={child}
              depth={0}
              expandedPaths={expandedPaths}
              onToggle={handleToggle}
              selectedPath={selectedPath}
              onSelect={onSelect}
            />
          ))}
      </List>
    </Paper>
  );
}

// Module card component
function ModuleCard({ module }: { module: ModuleListItem }) {
  return (
    <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Typography
          variant="subtitle1"
          component={Link}
          to={`/xchange/module/${module.id}`}
          sx={{
            fontWeight: 600,
            color: 'primary.main',
            textDecoration: 'none',
            display: 'block',
            mb: 1,
            '&:hover': { textDecoration: 'underline' },
          }}
        >
          {module.name}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
          <PersonIcon fontSize="small" color="action" />
          <Typography variant="body2" color="text.secondary">
            {module.owner}
          </Typography>
        </Box>
        {(module.city || module.state) && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
            <LocationOnIcon fontSize="small" color="action" />
            <Typography variant="body2" color="text.secondary">
              {[module.city, module.state].filter(Boolean).join(', ')}
            </Typography>
          </Box>
        )}
      </CardContent>
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          flexWrap: 'wrap',
          p: 2,
          pt: 0,
          borderTop: 1,
          borderColor: 'divider',
          mt: 'auto',
        }}
      >
        <Chip
          icon={<BusinessIcon />}
          label={module.consigneeCount}
          size="small"
          variant="outlined"
        />
        <Chip
          icon={<TrainIcon />}
          label={module.spotCount}
          size="small"
          variant="outlined"
        />
        <Chip
          icon={<DescriptionIcon />}
          label={module.workorderCount}
          size="small"
          variant="outlined"
        />
      </Box>
    </Card>
  );
}

// Region accordion component
function RegionGroup({
  regionPath,
  modules,
  defaultExpanded,
}: {
  regionPath: string;
  modules: ModuleListItem[];
  defaultExpanded: boolean;
}) {
  const regionName = regionPath.split('/').pop() || 'Unknown';
  const parentPath = regionPath.split('/').slice(0, -1).join(' / ');

  return (
    <Accordion defaultExpanded={defaultExpanded} variant="outlined">
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <FolderIcon sx={{ mr: 1.5, color: 'action.active' }} />
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {formatRegionName(regionName)}
          </Typography>
          {parentPath && (
            <Typography variant="caption" color="text.secondary">
              {parentPath.split('/').map(formatRegionName).join(' / ')}
            </Typography>
          )}
        </Box>
        <Chip
          label={`${modules.length} module${modules.length !== 1 ? 's' : ''}`}
          size="small"
          sx={{ ml: 2 }}
        />
      </AccordionSummary>
      <AccordionDetails>
        <Grid container spacing={2}>
          {modules
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((mod) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={mod.id}>
                <ModuleCard module={mod} />
              </Grid>
            ))}
        </Grid>
      </AccordionDetails>
    </Accordion>
  );
}

export default function XchangeHome(): React.ReactElement {
  const { data, loading, error, refetch } = useModuleList();
  const moduleList = useMemo(() => data ?? [], [data]);
  const location = useLocation();
  const history = useHistory();
  const [searchTerm, setSearchTerm] = useState('');

  // Get initial region from URL parameter
  const getRegionFromUrl = () => {
    const params = new URLSearchParams(location.search);
    return params.get('region') || '';
  };

  const [selectedRegion, setSelectedRegion] = useState(getRegionFromUrl);

  // Sync URL when region changes
  const handleRegionSelect = (region: string) => {
    setSelectedRegion(region);
    // Update URL without full page reload
    const newUrl = region ? `/xchange?region=${encodeURIComponent(region)}` : '/xchange';
    history.replace(newUrl);
  };

  // Update selected region if URL changes (e.g., browser back/forward)
  useEffect(() => {
    const regionFromUrl = getRegionFromUrl();
    if (regionFromUrl !== selectedRegion) {
      setSelectedRegion(regionFromUrl);
    }
  }, [location.search]);

  // Build tree for navigation
  const tree = useMemo(() => buildRegionTree(moduleList), [moduleList]);

  // Filter modules based on search and region
  const filteredModules = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();

    return moduleList.filter((mod) => {
      if (selectedRegion && !mod.region.startsWith(selectedRegion)) {
        return false;
      }

      if (searchLower) {
        const searchFields = [mod.name, mod.owner, mod.city, mod.state]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!searchFields.includes(searchLower)) {
          return false;
        }
      }

      return true;
    });
  }, [moduleList, searchTerm, selectedRegion]);

  // Group filtered modules by their leaf region
  const groupedModules = useMemo(() => {
    const groups = new Map<string, ModuleListItem[]>();

    for (const mod of filteredModules) {
      const region = mod.region;
      if (!groups.has(region)) {
        groups.set(region, []);
      }
      groups.get(region)!.push(mod);
    }

    return Array.from(groups.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    );
  }, [filteredModules]);

  return (
    <Layout
      title="ModuOps Xchange"
      description="Browse modules from the ModuOps Xchange repository"
    >
      <Box component="main" sx={{ width: '100%', maxWidth: 1400, mx: 'auto', p: 2 }}>
        {/* Header - ModuOps style with grey background */}
        <Box
          sx={{
            px: 2,
            py: 1.5,
            mb: 2,
            backgroundColor: 'grey.200',
            borderBottom: 1,
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography variant="h5" component="h1" sx={{ fontWeight: 500 }}>
              ModuOps Xchange
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Browse {moduleList.length} modules from model railroaders worldwide
            </Typography>
          </Box>
        </Box>

        {loading ? (
          <XchangeLoading />
        ) : error ? (
          <XchangeError
            message="Something went wrong while loading the module list."
            onRetry={refetch}
          />
        ) : moduleList.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{ p: 4, textAlign: 'center', borderStyle: 'dashed' }}
          >
            <Typography color="text.secondary">
              No modules are available yet. Check back soon.
            </Typography>
          </Paper>
        ) : (
          renderBrowser()
        )}
      </Box>
    </Layout>
  );

  function renderBrowser(): React.ReactElement {
    return (
      <>
        {/* Two-column layout using MUI 12-column Grid */}
        <Grid container spacing={3}>
          {/* Sidebar - 4/12 columns (33.33%) */}
          <Grid
            size={{ xs: 12, md: 4 }}
            sx={{
              flexShrink: 0,
              flexGrow: 0,
            }}
          >
            <TreeNav
              tree={tree}
              selectedPath={selectedRegion}
              onSelect={handleRegionSelect}
            />
          </Grid>

          {/* Content - 8/12 columns (66.67%) */}
          <Grid
            size={{ xs: 12, md: 8 }}
            sx={{
              flexShrink: 0,
              flexGrow: 0,
            }}
          >
            {/* Search bar */}
            <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search by module name, owner, or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
                <Chip
                  label={`${filteredModules.length} module${filteredModules.length !== 1 ? 's' : ''}`}
                  color="primary"
                  variant="outlined"
                />
              </Box>
            </Paper>

            {/* Module groups */}
            {filteredModules.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {groupedModules.map(([region, modules], index) => (
                  <RegionGroup
                    key={region}
                    regionPath={region}
                    modules={modules}
                    defaultExpanded={index === 0 || searchTerm.length > 0}
                  />
                ))}
              </Box>
            ) : (
              <Paper
                variant="outlined"
                sx={{
                  p: 4,
                  textAlign: 'center',
                  borderStyle: 'dashed',
                }}
              >
                <SearchIcon sx={{ fontSize: 48, color: 'action.disabled', mb: 2 }} />
                <Typography color="text.secondary" gutterBottom>
                  No modules found matching your criteria.
                </Typography>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    handleRegionSelect('');
                  }}
                  className="button button--secondary"
                  type="button"
                >
                  Clear filters
                </button>
              </Paper>
            )}
          </Grid>
        </Grid>
      </>
    );
  }
}

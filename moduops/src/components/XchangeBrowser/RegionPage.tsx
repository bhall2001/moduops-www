import React, { useMemo } from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import {
  Box,
  Paper,
  Typography,
  Breadcrumbs,
  Card,
  CardContent,
  CardActionArea,
  Chip,
  Grid,
  Button,
} from '@mui/material';
import {
  Folder as FolderIcon,
  Person as PersonIcon,
  LocationOn as LocationOnIcon,
  Business as BusinessIcon,
  Train as TrainIcon,
  Description as DescriptionIcon,
  NavigateNext as NavigateNextIcon,
  Search as SearchIcon,
} from '@mui/icons-material';

import { useModuleList } from './api';
import type { ModuleListItem } from './api';
import XchangeLoading from './XchangeLoading';
import XchangeError from './XchangeError';

// Get display name for a region (capitalize, replace hyphens)
function formatRegionName(name: string): string {
  return name
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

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

export default function RegionPage(): React.ReactElement {
  const location = useLocation();
  const { data, loading, error, refetch } = useModuleList();

  // Extract region path from URL
  const regionPath = location.pathname.replace('/xchange/region/', '');

  // Normalize the fetched list; null (loading/error) becomes an empty list so
  // the memoized derivations below never operate on a non-array.
  const moduleList = useMemo<ModuleListItem[]>(() => data ?? [], [data]);

  // Get modules directly in this region
  const directModules = useMemo(
    () => moduleList.filter((m) => m.region === regionPath),
    [moduleList, regionPath]
  );

  // Get modules in child regions
  const childModules = useMemo(
    () =>
      moduleList.filter(
        (m) => m.region.startsWith(regionPath + '/') && m.region !== regionPath
      ),
    [moduleList, regionPath]
  );

  // Get unique child region paths (immediate children only)
  const childRegions = useMemo(() => {
    const regionSet = new Set<string>();
    for (const mod of childModules) {
      const remainder = mod.region.slice(regionPath.length + 1);
      const nextPart = remainder.split('/')[0];
      if (nextPart) {
        regionSet.add(`${regionPath}/${nextPart}`);
      }
    }
    return Array.from(regionSet).sort();
  }, [childModules, regionPath]);

  // Count modules per child region
  const childRegionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const region of childRegions) {
      counts.set(
        region,
        moduleList.filter((m) => m.region.startsWith(region)).length
      );
    }
    return counts;
  }, [childRegions, moduleList]);

  // Get region name from path
  const regionParts = regionPath.split('/');
  const regionName = formatRegionName(regionParts[regionParts.length - 1] || 'Region');
  const totalModules = directModules.length + childModules.length;

  if (loading) {
    return (
      <Layout
        title={`${regionName} | ModuOps Xchange`}
        description={`Browse modules in ${regionName}`}
      >
        <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
          <XchangeLoading />
        </Box>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout
        title={`${regionName} | ModuOps Xchange`}
        description={`Browse modules in ${regionName}`}
      >
        <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
          <XchangeError
            message="Failed to load modules for this region."
            onRetry={refetch}
          />
        </Box>
      </Layout>
    );
  }

  return (
    <Layout
      title={`${regionName} | ModuOps Xchange`}
      description={`Browse modules in ${regionName}`}
    >
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        {/* Breadcrumbs */}
        <Breadcrumbs
          separator={<NavigateNextIcon fontSize="small" />}
          sx={{ mb: 3 }}
        >
          <Link
            to="/xchange"
            style={{ color: 'inherit', textDecoration: 'none' }}
          >
            <Typography
              color="primary"
              sx={{ '&:hover': { textDecoration: 'underline' } }}
            >
              Xchange
            </Typography>
          </Link>
          {regionParts.map((part, i) =>
            i === regionParts.length - 1 ? (
              <Typography key={`${part}-${i}`} color="text.primary">
                {formatRegionName(part)}
              </Typography>
            ) : (
              <Link
                key={`${part}-${i}`}
                to={`/xchange/region/${regionParts.slice(0, i + 1).join('/')}`}
                style={{ color: 'inherit', textDecoration: 'none' }}
              >
                <Typography
                  color="primary"
                  sx={{ '&:hover': { textDecoration: 'underline' } }}
                >
                  {formatRegionName(part)}
                </Typography>
              </Link>
            )
          )}
        </Breadcrumbs>

        {/* Header */}
        <Paper
          sx={{
            p: 3,
            mb: 3,
            background: (theme) =>
              theme.palette.mode === 'dark'
                ? 'linear-gradient(135deg, rgba(25, 118, 210, 0.1) 0%, transparent 100%)'
                : 'linear-gradient(135deg, rgba(25, 118, 210, 0.08) 0%, transparent 100%)',
          }}
        >
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 700 }}>
            {regionName}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {totalModules} module{totalModules !== 1 ? 's' : ''} in this region
            {childRegions.length > 0 && ` across ${childRegions.length + 1} sub-regions`}
          </Typography>
        </Paper>

        {/* Child regions navigation */}
        {childRegions.length > 0 && (
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" gutterBottom>
              Sub-regions
            </Typography>
            <Grid container spacing={2}>
              {childRegions.map((childPath) => {
                const childName = childPath.split('/').pop() || '';
                const count = childRegionCounts.get(childPath) || 0;
                return (
                  <Grid size={{ xs: 6, sm: 4, md: 3 }} key={childPath}>
                    <Card variant="outlined">
                      <CardActionArea
                        component={Link}
                        to={`/xchange/region/${childPath}`}
                        sx={{ p: 2, textAlign: 'center' }}
                      >
                        <FolderIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          {formatRegionName(childName)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {count} module{count !== 1 ? 's' : ''}
                        </Typography>
                      </CardActionArea>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        )}

        {/* Direct modules in this region */}
        {directModules.length > 0 && (
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" gutterBottom>
              Modules in {regionName}
            </Typography>
            <Grid container spacing={2}>
              {directModules
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((mod) => (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={mod.id}>
                    <ModuleCard module={mod} />
                  </Grid>
                ))}
            </Grid>
          </Box>
        )}

        {/* Empty state */}
        {totalModules === 0 && (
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
              No modules in this region.
            </Typography>
            <Button
              component={Link}
              to="/xchange"
              variant="outlined"
              sx={{ mt: 2 }}
            >
              Back to Xchange
            </Button>
          </Paper>
        )}
      </Box>
    </Layout>
  );
}

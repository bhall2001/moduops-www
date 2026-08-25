import React, { useState } from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import {
  Box,
  Paper,
  Typography,
  Breadcrumbs,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import {
  Person as PersonIcon,
  LocationOn as LocationOnIcon,
  Straighten as StraightenIcon,
  Train as TrainIcon,
  Business as BusinessIcon,
  Description as DescriptionIcon,
  Download as DownloadIcon,
  NavigateNext as NavigateNextIcon,
} from '@mui/icons-material';

// Import all modules data
import modulesData from '@site/static/xchange-data/modules.json';

interface CarType {
  id: string;
  code: string | null;
  short: string;
  description: string;
  class: string;
  era: string | null;
  length: number;
}

interface Spot {
  id: string;
  moduleId: string;
  track: number;
  spot: string;
  length: number;
  direction: string;
  isYard: boolean | null;
  active: boolean | number;
}

interface Consignee {
  id: string;
  moduleId: string;
  name: string;
  remarks: string | null;
}

interface WorkOrder {
  id: string;
  moduleId: string;
  spotId: string;
  consigneeId: string;
  carId: string;
  direction: string;
  spot: string;
  track: number;
  cpw: number;
  active: boolean | number;
}

interface Module {
  id: string;
  name: string;
  short_name: string | null;
  owner: string;
  city: string | null;
  state: string | null;
  size: string | null;
  description: string | null;
  remarks: string | null;
  isYard: boolean | null;
}

interface ModuleData {
  module: Module;
  workorder: WorkOrder[];
  carType: CarType[];
  consignee: Consignee[];
  spot: Spot[];
  _meta: {
    filePath: string;
    region: string;
    fileName: string;
  };
}

// Get display name for a region (capitalize, replace hyphens)
function formatRegionName(name: string): string {
  return name
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`module-tabpanel-${index}`}
      aria-labelledby={`module-tab-${index}`}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

function ConsigneeTable({ consignees }: { consignees: Consignee[] }) {
  if (consignees.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
        No consignees defined.
      </Typography>
    );
  }

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Remarks</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {consignees.map((c) => (
            <TableRow key={c.id} hover>
              <TableCell>{c.name}</TableCell>
              <TableCell>{c.remarks || '-'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function SpotTable({ spots }: { spots: Spot[] }) {
  if (spots.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
        No spots defined.
      </Typography>
    );
  }

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Spot</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Track</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Length</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Direction</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Active</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {spots.map((s) => (
            <TableRow key={s.id} hover>
              <TableCell>{s.spot}</TableCell>
              <TableCell>{s.track}</TableCell>
              <TableCell>{s.length}</TableCell>
              <TableCell>{s.direction}</TableCell>
              <TableCell>
                <Chip
                  label={s.active ? 'Yes' : 'No'}
                  size="small"
                  color={s.active ? 'success' : 'default'}
                  variant="outlined"
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function CarTypeTable({ carTypes }: { carTypes: CarType[] }) {
  if (carTypes.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
        No car types defined.
      </Typography>
    );
  }

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Code</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Description</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Class</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Length</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {carTypes.map((ct) => (
            <TableRow key={ct.id} hover>
              <TableCell>{ct.short || ct.code || '-'}</TableCell>
              <TableCell>{ct.description}</TableCell>
              <TableCell>{ct.class}</TableCell>
              <TableCell>{ct.length}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function WorkOrderTable({
  workorders,
  carTypes,
  consignees,
  spots,
}: {
  workorders: WorkOrder[];
  carTypes: CarType[];
  consignees: Consignee[];
  spots: Spot[];
}) {
  if (workorders.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
        No work orders configured.
      </Typography>
    );
  }

  const carTypeMap = new Map(carTypes.map((ct) => [ct.id, ct]));
  const consigneeMap = new Map(consignees.map((c) => [c.id, c]));
  const spotMap = new Map(spots.map((s) => [s.id, s]));

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Consignee</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Spot</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Car Type</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Direction</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Demand</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Active</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {workorders.map((wo) => {
            const carType = carTypeMap.get(wo.carId);
            const consignee = consigneeMap.get(wo.consigneeId);
            const spot = spotMap.get(wo.spotId);

            return (
              <TableRow key={wo.id} hover>
                <TableCell>{consignee?.name || '-'}</TableCell>
                <TableCell>{spot?.spot || wo.spot || '-'}</TableCell>
                <TableCell>{carType?.short || carType?.code || '-'}</TableCell>
                <TableCell>{wo.direction}</TableCell>
                <TableCell>{wo.cpw}</TableCell>
                <TableCell>
                  <Chip
                    label={wo.active ? 'Yes' : 'No'}
                    size="small"
                    color={wo.active ? 'success' : 'default'}
                    variant="outlined"
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default function ModulePage(): React.ReactElement {
  const location = useLocation();
  const [tabValue, setTabValue] = useState(0);

  const pathParts = location.pathname.split('/');
  const moduleId = pathParts[pathParts.length - 1];

  const allModules = modulesData as ModuleData[];
  const data = allModules.find((m) => m.module.id === moduleId);

  if (!data) {
    return (
      <Layout title="Module Not Found | ModuOps Xchange">
        <Box
          sx={{
            maxWidth: 600,
            mx: 'auto',
            p: 4,
            textAlign: 'center',
          }}
        >
          <Typography variant="h4" gutterBottom>
            Module Not Found
          </Typography>
          <Typography color="text.secondary" paragraph>
            The requested module could not be found.
          </Typography>
          <Button
            component={Link}
            to="/xchange"
            variant="outlined"
          >
            Back to Xchange
          </Button>
        </Box>
      </Layout>
    );
  }

  const { module, _meta } = data;
  const consignee = data.consignee || [];
  const spot = data.spot || [];
  const carType = data.carType || [];
  const workorder = data.workorder || [];
  const regionParts = _meta.region.split('/');

  const stats = [
    { icon: <BusinessIcon />, label: 'Consignees', value: consignee.length },
    { icon: <TrainIcon />, label: 'Spots', value: spot.length },
    { icon: <DescriptionIcon />, label: 'Car Types', value: carType.length },
    { icon: <DescriptionIcon />, label: 'Work Orders', value: workorder.length },
  ];

  return (
    <Layout
      title={`${module.name} | ModuOps Xchange`}
      description={`${module.name} module by ${module.owner}`}
    >
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 2 }}>
        {/* Header - ModuOps style with grey background and breadcrumbs */}
        <Box
          sx={{
            px: 2,
            py: 1.5,
            mb: 2,
            backgroundColor: 'grey.200',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Breadcrumbs
            separator={<NavigateNextIcon fontSize="small" />}
            sx={{ mb: 1 }}
          >
            <Link
              to="/xchange"
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              <Typography
                variant="body2"
                color="primary"
                sx={{ '&:hover': { textDecoration: 'underline' } }}
              >
                Xchange
              </Typography>
            </Link>
            {regionParts.map((part, i) => {
              const regionPath = regionParts.slice(0, i + 1).join('/');
              return (
                <Link
                  key={`${part}-${i}`}
                  to={`/xchange?region=${encodeURIComponent(regionPath)}`}
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  <Typography
                    variant="body2"
                    color="primary"
                    sx={{ '&:hover': { textDecoration: 'underline' } }}
                  >
                    {formatRegionName(part)}
                  </Typography>
                </Link>
              );
            })}
            <Typography variant="body2" color="text.primary" sx={{ fontWeight: 500 }}>
              {module.name}
            </Typography>
          </Breadcrumbs>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 500 }}>
            {module.name}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              <PersonIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
              {module.owner}
            </Typography>
            {(module.city || module.state) && (
              <Typography variant="body2" color="text.secondary">
                <LocationOnIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                {[module.city, module.state].filter(Boolean).join(', ')}
              </Typography>
            )}
            {module.size && (
              <Typography variant="body2" color="text.secondary">
                <StraightenIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                {module.size}
              </Typography>
            )}
            {module.isYard && (
              <Chip label="Yard" size="small" color="primary" />
            )}
          </Box>
        </Box>

        <Grid container spacing={2}>
          {/* Main content */}
          <Grid size={{ xs: 12, md: 8 }}>
            {/* Description if exists */}
            {(module.description || module.remarks) && (
              <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
                {module.description && (
                  <Typography variant="body2" color="text.secondary" paragraph sx={{ mb: module.remarks ? 1 : 0 }}>
                    {module.description}
                  </Typography>
                )}
                {module.remarks && (
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    {module.remarks}
                  </Typography>
                )}
              </Paper>
            )}

            {/* Stats row - compact inline style */}
            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              {stats.map((stat, index) => (
                <Chip
                  key={index}
                  icon={stat.icon}
                  label={`${stat.value} ${stat.label}`}
                  variant="outlined"
                  size="small"
                />
              ))}
            </Box>

            {/* Tabs */}
            <Paper variant="outlined">
              <Tabs
                value={tabValue}
                onChange={(_, newValue) => setTabValue(newValue)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              >
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <BusinessIcon fontSize="small" />
                      Consignees
                      <Chip label={consignee.length} size="small" />
                    </Box>
                  }
                />
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TrainIcon fontSize="small" />
                      Spots
                      <Chip label={spot.length} size="small" />
                    </Box>
                  }
                />
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DescriptionIcon fontSize="small" />
                      Car Types
                      <Chip label={carType.length} size="small" />
                    </Box>
                  }
                />
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DescriptionIcon fontSize="small" />
                      Work Orders
                      <Chip label={workorder.length} size="small" />
                    </Box>
                  }
                />
              </Tabs>
              <TabPanel value={tabValue} index={0}>
                <ConsigneeTable consignees={consignee} />
              </TabPanel>
              <TabPanel value={tabValue} index={1}>
                <SpotTable spots={spot} />
              </TabPanel>
              <TabPanel value={tabValue} index={2}>
                <CarTypeTable carTypes={carType} />
              </TabPanel>
              <TabPanel value={tabValue} index={3}>
                <WorkOrderTable
                  workorders={workorder}
                  carTypes={carType}
                  consignees={consignee}
                  spots={spot}
                />
              </TabPanel>
            </Paper>
          </Grid>

          {/* Sidebar */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper
              variant="outlined"
              sx={{
                p: 3,
                position: 'sticky',
                top: 'calc(var(--ifm-navbar-height) + 16px)',
              }}
            >
              <Typography variant="h6" gutterBottom>
                Use This Module
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Download the module file and import it into ModuOps to add it to
                your layout.
              </Typography>
              <Button
                variant="contained"
                fullWidth
                startIcon={<DownloadIcon />}
                href={`https://raw.githubusercontent.com/bhall2001/moduops-xchange/main/${_meta.filePath}`}
                download
                sx={{ mb: 3 }}
              >
                Download Module
              </Button>
              <Typography
                variant="overline"
                color="text.secondary"
                sx={{ display: 'block', mb: 0.5 }}
              >
                Region
              </Typography>
              <Typography variant="body2">
                {regionParts.map(formatRegionName).join(' / ')}
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Layout>
  );
}

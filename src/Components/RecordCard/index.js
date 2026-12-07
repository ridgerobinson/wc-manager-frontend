import React from 'react';
import { DataGrid } from '@mui/x-data-grid';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

import EditIcon from '@mui/icons-material/Edit';

const formatValue = (column, row) => {
    let value = row[column.field];
    if (column.valueGetter) value = column.valueGetter({ row, value, field: column.field });
    if (column.valueFormatter) value = column.valueFormatter({ value, field: column.field });
    return value === null || value === undefined || value === '' ? '–' : value;
};

// A grid that only ever shows one record (overall stats, a single match).
// Default minimum width each column needs to stay readable as a table (override with minColumnWidth)
const MIN_COLUMN_WIDTH = 110;

// Watches the width actually available to the component (window size minus sidebar, padding, etc.)
const useContainerWidth = () => {
    const ref = React.useRef(null);
    const [width, setWidth] = React.useState(null);

    React.useLayoutEffect(() => {
        if (!ref.current) return undefined;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, []);

    return [ref, width];
};

// When there is room for every column, it renders the normal DataGrid; otherwise (phones, tablets,
// narrow windows, sidebar expanded) it renders a label/value card so nothing gets truncated.
export default function RecordCard({ rows, columns, loading, onRowClick, editLabel, minColumnWidth = MIN_COLUMN_WIDTH, alwaysCard = false, ...gridProps }) {
    const [ref, width] = useContainerWidth();
    const fitsAsTable = !alwaysCard && width !== null && width >= columns.length * minColumnWidth;

    return (
        <Box ref={ref}>
            {width === null ? null : fitsAsTable ? (
                <DataGrid autoHeight rows={rows} columns={columns} loading={loading} onRowClick={onRowClick} {...gridProps} />
            ) : renderCard({ rows, columns, loading, onRowClick, editLabel })}
        </Box>
    );
}

function renderCard({ rows, columns, loading, onRowClick, editLabel }) {
    const row = rows && rows[0];

    return (
        <Paper variant="outlined" sx={{ p: 2 }}>
            {
                loading && !row ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
                : !row ? <Typography color="text.secondary">No data</Typography>
                : (
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(auto-fill, minmax(96px, 1fr))', sm: 'repeat(auto-fill, minmax(140px, 1fr))' }, gap: 1.5 }}>
                        {columns.map(column => (
                            <Box key={column.field} sx={{ minWidth: 0 }}>
                                <Typography variant="caption" color="text.secondary" display="block" noWrap>{column.headerName}</Typography>
                                <Typography variant="body1" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>{formatValue(column, row)}</Typography>
                            </Box>
                        ))}
                    </Box>
                )
            }

            {
                onRowClick && row &&
                <Button variant="contained" sx={{ mt: 2, width: { xs: '100%', sm: 'auto' } }} startIcon={<EditIcon />} onClick={() => onRowClick({ row })}>
                    {editLabel || 'Edit'}
                </Button>
            }
        </Paper>
    );
}

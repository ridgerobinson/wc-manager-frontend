import React from 'react';
import { DataGrid } from '@mui/x-data-grid';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

// DataGrid that shows a slimmer column set on phones so the important columns fit without sideways scrolling.
// Either pass a separate `mobileColumns` list, or `mobileHiddenFields` to drop some columns (e.g. ids).
export default function ResponsiveDataGrid({ columns, mobileColumns, mobileHiddenFields, ...props }) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    let shownColumns = columns;
    if (isMobile && mobileColumns) shownColumns = mobileColumns;
    else if (isMobile && mobileHiddenFields) shownColumns = columns.filter(({ field }) => mobileHiddenFields.indexOf(field) === -1);

    return <DataGrid columns={shownColumns} {...props} />;
}

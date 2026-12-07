import React from 'react';
import Dialog from '@mui/material/Dialog';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

// Drop-in replacement for MUI Dialog. On phones, form dialogs go full screen so fields get the whole
// screen and the action buttons stay pinned at the bottom; short confirmations stay as compact pop-ups.
export default function ResponsiveDialog(props) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const isForm = props.PaperProps && props.PaperProps.component === 'form';

    return <Dialog fullScreen={isMobile && isForm} scroll="paper" {...props} />;
}

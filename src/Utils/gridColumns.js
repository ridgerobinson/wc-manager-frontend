// Gives every DataGrid column a sensible minimum width so that on narrow screens the grid
// scrolls horizontally instead of squashing every cell into "Ja…". A column's own minWidth wins.
export const withMinWidths = columns => columns.map(column => ({
    minWidth: Math.max(64, (column.headerName || '').length * 9 + 44),
    ...column
}));

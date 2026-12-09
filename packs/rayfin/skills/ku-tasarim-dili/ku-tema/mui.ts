/** MUI bağdaştırıcısı: createTheme(kuMuiThemeOptions) + MUI X Charts için colors dizisi. */
import type { ThemeOptions } from '@mui/material/styles';
import { KU, KU_FONT, KU_SERIES, KU_STATUS } from './palette';

export const kuMuiThemeOptions: ThemeOptions = {
  palette: {
    primary: { main: KU.red, dark: KU.redDeep, contrastText: '#fff' },
    secondary: { main: KU_SERIES[0], contrastText: '#fff' },
    success: { main: KU_STATUS.good },
    warning: { main: KU_STATUS.warn },
    error: { main: KU_STATUS.critical },
    text: { primary: KU.ink, secondary: KU.mute },
    divider: KU.line,
    background: { default: KU.mist, paper: KU.paper },
  },
  typography: { fontFamily: KU_FONT },
  shape: { borderRadius: 4 },
};

/** <BarChart colors={kuMuiChartColors} /> */
export const kuMuiChartColors: string[] = [...KU_SERIES];

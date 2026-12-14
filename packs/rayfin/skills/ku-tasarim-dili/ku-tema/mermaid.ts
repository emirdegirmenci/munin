/** Mermaid bağdaştırıcısı: mermaid.initialize(kuMermaidConfig); akış şemasına kuMermaidClassDefs eklenir. */
import { KU, KU_FONT, KU_SERIES } from './palette';

export const kuMermaidConfig = {
  startOnLoad: false,
  theme: 'base' as const,
  fontFamily: KU_FONT,
  securityLevel: 'strict' as const,
  themeVariables: {
    fontFamily: KU_FONT,
    primaryColor: '#f6e3e6',
    primaryBorderColor: KU.red,
    primaryTextColor: KU.ink,
    secondaryColor: '#e3edf9',
    tertiaryColor: KU.mist,
    lineColor: KU.mute,
    textColor: KU.ink,
    mainBkg: '#f6e3e6',
    nodeBorder: KU.red,
    clusterBkg: KU.mist,
    edgeLabelBackground: KU.paper,
    actorBkg: '#f6e3e6',
    actorBorder: KU.red,
    actorTextColor: KU.ink,
    actorLineColor: KU.mute,
    signalColor: KU.ink,
    signalTextColor: KU.ink,
    labelBoxBkgColor: KU.mist,
    labelBoxBorderColor: KU.line,
    sequenceNumberColor: '#ffffff',
    noteBkgColor: '#fff4d6',
    noteBorderColor: KU_SERIES[2],
  },
};

/** Akış şemasında rol renkleri: kaynak (mavi), platform (turkuaz), çıktı (kırmızı). */
export const kuMermaidClassDefs = [
  `classDef src fill:#e3edf9,stroke:${KU_SERIES[0]},color:${KU.ink}`,
  `classDef fab fill:#dcf6f5,stroke:#139a93,color:${KU.ink}`,
  `classDef out fill:#f6e3e6,stroke:${KU.red},color:${KU.ink}`,
].join('\n');

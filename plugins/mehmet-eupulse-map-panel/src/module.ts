import { PanelPlugin } from '@grafana/data';
import { EuPulseMapPanel } from './components/EuPulseMapPanel';
import { MapPanelOptions } from './types';

export const plugin = new PanelPlugin<MapPanelOptions>(EuPulseMapPanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'developerName',
      name: 'Developer Signature',
      description: 'Displayed inside the plugin UI (Mandatory MIS 233 attribution)',
      defaultValue: 'Developed by Mehmet Durmaz — MIS 233 (Boğaziçi Univ. × Utrecht Univ.)',
    })
    .addRadio({
      path: 'defaultView',
      name: 'Default Map Camera',
      defaultValue: 'europe',
      settings: {
        options: [
          { value: 'europe', label: 'Europe Focus' },
          { value: 'world', label: 'World View' },
        ],
      },
    })
    .addRadio({
      path: 'summarizerMode',
      name: 'Client-Side AI Summarizer',
      description: 'Choose between graph-based TextRank or corpus-aware TF-IDF sentence scoring',
      defaultValue: 'textrank',
      settings: {
        options: [
          { value: 'textrank', label: 'TextRank (Graph PageRank)' },
          { value: 'tfidf', label: 'TF-IDF (Corpus Salience)' },
        ],
      },
    })
    .addBooleanSwitch({
      path: 'showPulseRings',
      name: 'Show Multi-Institution Radar Rings',
      defaultValue: true,
    })
    .addBooleanSwitch({
      path: 'showAiBenchmark',
      name: 'Show TextRank vs TF-IDF Latency Benchmark',
      defaultValue: true,
    })
    .addColorPicker({
      path: 'accentColor',
      name: 'Signature Accent Color',
      defaultValue: '#3B82F6',
    });
});

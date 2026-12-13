import { PanelPlugin } from '@grafana/data';
import { ConvergencePanel, ConvergencePanelOptions } from './ConvergencePanel';

export const plugin = new PanelPlugin<ConvergencePanelOptions>(ConvergencePanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'developerName',
      name: 'Developer Signature',
      defaultValue: 'Developed by Mehmet Durmaz',
    })
    .addNumberInput({
      path: 'similarityThreshold',
      name: 'Convergence Highlight Threshold',
      description: 'Minimum cosine similarity (0.0 - 1.0) to highlight institutional alignment',
      defaultValue: 0.15,
      settings: { min: 0.05, max: 0.8, step: 0.05 },
    })
    .addBooleanSwitch({
      path: 'showMethodComparison',
      name: 'Show TextRank vs TF-IDF Benchmark',
      defaultValue: true,
    });
});

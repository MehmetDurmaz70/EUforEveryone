import { PanelPlugin } from '@grafana/data';
import { TimelinePanel, TimelinePanelOptions } from './TimelinePanel';

export const plugin = new PanelPlugin<TimelinePanelOptions>(TimelinePanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'developerName',
      name: 'Developer Signature',
      defaultValue: 'Developed by Mehmet Durmaz',
    })
    .addBooleanSwitch({
      path: 'showAiSummaries',
      name: 'Enable Inline AI Briefs',
      defaultValue: true,
    });
});

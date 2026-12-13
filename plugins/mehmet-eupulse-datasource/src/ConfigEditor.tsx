import React, { ChangeEvent } from 'react';
import { DataSourcePluginOptionsEditorProps } from '@grafana/data';
import { InlineField, Input, Switch } from '@grafana/ui';
import { EuPulseDataSourceOptions } from './types';

type Props = DataSourcePluginOptionsEditorProps<EuPulseDataSourceOptions>;

export const ConfigEditor: React.FC<Props> = ({ options, onOptionsChange }) => {
  const jsonData = options.jsonData || {};

  const onApiUrlChange = (e: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: { ...jsonData, apiUrl: e.target.value },
    });
  };

  const onWsUrlChange = (e: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: { ...jsonData, wsUrl: e.target.value },
    });
  };

  const onWsToggle = (e: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: { ...jsonData, enableWebSocket: e.currentTarget.checked },
    });
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <h4 style={{ marginBottom: 12 }}>EU Pulse Feed Service Connection (Developed by Mehmet Durmaz)</h4>
      <InlineField label="REST API URL" labelWidth={22} tooltip="HTTP endpoint of eu-feed-service">
        <Input
          width={42}
          value={jsonData.apiUrl ?? 'http://localhost:4000'}
          onChange={onApiUrlChange}
          placeholder="http://localhost:4000"
        />
      </InlineField>
      <InlineField label="WebSocket URL" labelWidth={22} tooltip="Live WebSocket stream endpoint">
        <Input
          width={42}
          value={jsonData.wsUrl ?? 'ws://localhost:4000/ws'}
          onChange={onWsUrlChange}
          placeholder="ws://localhost:4000/ws"
        />
      </InlineField>
      <InlineField label="Enable WebSocket" labelWidth={22} tooltip="Stream real-time EU institutional pulses">
        <Switch value={jsonData.enableWebSocket ?? true} onChange={onWsToggle} />
      </InlineField>
    </div>
  );
};

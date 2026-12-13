import { DataSourcePlugin } from '@grafana/data';
import { ConfigEditor } from './ConfigEditor';
import { EuPulseDataSource } from './datasource';
import { QueryEditor } from './QueryEditor';
import { EuPulseDataSourceOptions, EuPulseQuery } from './types';

export const plugin = new DataSourcePlugin<EuPulseDataSource, EuPulseQuery, EuPulseDataSourceOptions>(
  EuPulseDataSource
)
  .setConfigEditor(ConfigEditor)
  .setQueryEditor(QueryEditor);

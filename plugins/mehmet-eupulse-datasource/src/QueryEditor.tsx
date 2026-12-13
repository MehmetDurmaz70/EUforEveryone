import React, { ChangeEvent } from 'react';
import { QueryEditorProps, SelectableValue } from '@grafana/data';
import { Checkbox, InlineField, InlineFieldRow, Input, Select, Switch } from '@grafana/ui';
import { EuPulseDataSource } from './datasource';
import {
  ALL_INSTITUTIONS,
  DEFAULT_QUERY,
  EuPulseDataSourceOptions,
  EuPulseQuery,
  InstitutionId,
  POLICY_AREAS,
} from './types';

type Props = QueryEditorProps<EuPulseDataSource, EuPulseQuery, EuPulseDataSourceOptions>;

export const QueryEditor: React.FC<Props> = ({ query, onChange, onRunQuery }) => {
  const q = { ...DEFAULT_QUERY, ...query };
  const selectedInsts = new Set<InstitutionId>(q.institutions || ['commission', 'parliament', 'council', 'ecb']);

  const toggleInstitution = (id: InstitutionId) => {
    const next = new Set(selectedInsts);
    if (next.has(id)) {
      if (next.size > 1) next.delete(id);
    } else {
      next.add(id);
    }
    onChange({ ...q, institutions: Array.from(next) });
    onRunQuery();
  };

  const onPolicyChange = (val: SelectableValue<string>) => {
    onChange({ ...q, policyArea: val.value || 'All' });
    onRunQuery();
  };

  const onCountryChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange({ ...q, country: e.target.value.toUpperCase() || 'ALL' });
  };

  const onLimitChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange({ ...q, limit: Math.max(5, Math.min(100, Number(e.target.value) || 50)) });
  };

  const onWsChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange({ ...q, useWebSocket: e.currentTarget.checked });
    onRunQuery();
  };

  const policyOptions: Array<SelectableValue<string>> = POLICY_AREAS.map((area) => ({
    label: area,
    value: area,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <InlineFieldRow>
        <InlineField label="EU Institutions" labelWidth={18}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', height: 32, padding: '0 6px' }}>
            {ALL_INSTITUTIONS.map((inst) => (
              <Checkbox
                key={inst.id}
                label={inst.label}
                value={selectedInsts.has(inst.id)}
                onChange={() => toggleInstitution(inst.id)}
              />
            ))}
          </div>
        </InlineField>
      </InlineFieldRow>

      <InlineFieldRow>
        <InlineField label="Policy Area" labelWidth={18}>
          <Select
            width={28}
            options={policyOptions}
            value={q.policyArea || 'All'}
            onChange={onPolicyChange}
          />
        </InlineField>

        <InlineField label="Country ISO3" labelWidth={14} tooltip="e.g. ALL, TUR, UKR, DEU, NLD, USA">
          <Input
            width={12}
            value={q.country || 'ALL'}
            onChange={onCountryChange}
            onBlur={onRunQuery}
            placeholder="ALL"
          />
        </InlineField>

        <InlineField label="Max Items" labelWidth={12}>
          <Input
            width={10}
            type="number"
            value={q.limit ?? 50}
            onChange={onLimitChange}
            onBlur={onRunQuery}
          />
        </InlineField>

        <InlineField label="Live WebSocket" labelWidth={16}>
          <Switch value={q.useWebSocket ?? true} onChange={onWsChange} />
        </InlineField>
      </InlineFieldRow>
    </div>
  );
};
